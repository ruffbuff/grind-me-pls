// PoE2 Helper: десктопная оболочка. Интерфейс в frontend/index.html.
// Rust делает то, что браузер не может: запрос к poe.ninja без CORS, ключи в системном хранилище,
// файловое хранилище данных (билды, дерево, база, манифест версий).
use serde_json::Value;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::Manager;

const KEYRING_SERVICE: &str = "poe2-helper";
const PRICE_TTL: Duration = Duration::from_secs(3600);
const PRICE_MIN_GAP: Duration = Duration::from_secs(3);

struct PriceCache {
    league: String,
    at: Option<Instant>,
    data: Option<Value>,
    last_request: Option<Instant>,
}

static PRICES: Mutex<PriceCache> = Mutex::new(PriceCache {
    league: String::new(),
    at: None,
    data: None,
    last_request: None,
});

// Цены валют с poe.ninja: кэш на час, не чаще раза в 3 секунды
#[tauri::command]
async fn fetch_prices(league: String, force: bool) -> Result<Value, String> {
    {
        let c = PRICES.lock().map_err(|e| e.to_string())?;
        if !force && c.league == league {
            if let (Some(at), Some(data)) = (c.at, &c.data) {
                if at.elapsed() < PRICE_TTL {
                    return Ok(data.clone());
                }
            }
        }
        if let Some(last) = c.last_request {
            if last.elapsed() < PRICE_MIN_GAP {
                return Err("слишком часто, подождите несколько секунд".into());
            }
        }
    }
    PRICES.lock().map_err(|e| e.to_string())?.last_request = Some(Instant::now());

    let client = reqwest::Client::builder()
        .user_agent("PoE2Helper/0.1 (personal desktop app)")
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client
        .get("https://poe.ninja/poe2/api/economy/exchange/current/overview")
        .query(&[("league", league.as_str()), ("type", "Currency")])
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("poe.ninja HTTP {}", resp.status()));
    }
    let data: Value = resp.json().await.map_err(|e| e.to_string())?;
    let mut c = PRICES.lock().map_err(|e| e.to_string())?;
    c.league = league;
    c.at = Some(Instant::now());
    c.data = Some(data.clone());
    Ok(data)
}

// API-ключи: Windows Credential Manager, не файл
#[tauri::command]
fn save_key(provider: String, key: String) -> Result<(), String> {
    keyring::Entry::new(KEYRING_SERVICE, &provider)
        .map_err(|e| e.to_string())?
        .set_password(&key)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn load_key(provider: String) -> Result<String, String> {
    match keyring::Entry::new(KEYRING_SERVICE, &provider)
        .map_err(|e| e.to_string())?
        .get_password()
    {
        Ok(k) => Ok(k),
        Err(keyring::Error::NoEntry) => Ok(String::new()),
        Err(e) => Err(e.to_string()),
    }
}

// Файловое хранилище: JSON-файлы в папке данных приложения. Имя только из латиницы, цифр и _
fn store_path(app: &tauri::AppHandle, name: &str) -> Result<PathBuf, String> {
    let ok = !name.is_empty() && name.len() <= 40 && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_');
    if !ok {
        return Err(format!("недопустимое имя хранилища: {name}"));
    }
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("store");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join(format!("{name}.json")))
}

#[tauri::command]
fn store_write(app: tauri::AppHandle, name: String, data: String) -> Result<(), String> {
    let path = store_path(&app, &name)?;
    let tmp = path.with_extension("json.tmp");
    std::fs::write(&tmp, data).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

#[tauri::command]
fn store_read(app: tauri::AppHandle, name: String) -> Result<String, String> {
    let path = store_path(&app, &name)?;
    match std::fs::read_to_string(&path) {
        Ok(s) => Ok(s),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(String::new()),
        Err(e) => Err(e.to_string()),
    }
}
// Build Planner: файлы *.build в папке игры Documents\My Games\Path of Exile 2\BuildPlanner
fn bp_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let docs = app.path().document_dir().map_err(|e| e.to_string())?;
    Ok(docs.join("My Games").join("Path of Exile 2").join("BuildPlanner"))
}

#[tauri::command]
fn bp_list(app: tauri::AppHandle) -> Result<Vec<serde_json::Value>, String> {
    let dir = bp_dir(&app)?;
    if !dir.exists() {
        return Ok(vec![]);
    }
    let mut out = vec![];
    for entry in std::fs::read_dir(&dir).map_err(|e| e.to_string())? {
        let path = entry.map_err(|e| e.to_string())?.path();
        if path.extension().map(|x| x == "build").unwrap_or(false) {
            let name = path.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
            let data = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
            let modified = std::fs::metadata(&path).and_then(|m| m.modified()).ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()).map(|d| d.as_secs()).unwrap_or(0);
            out.push(serde_json::json!({ "name": name, "data": data, "modified": modified }));
        }
    }
    Ok(out)
}

#[tauri::command]
fn bp_write(app: tauri::AppHandle, name: String, data: String) -> Result<String, String> {
    let dir = bp_dir(&app)?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let safe: String = name.chars().filter(|c| c.is_alphanumeric() || *c == ' ' || *c == '-' || *c == '_').collect();
    let safe = if safe.trim().is_empty() { "build".to_string() } else { safe.trim().to_string() };
    let path = dir.join(format!("{safe}.build"));
    std::fs::write(&path, data).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

// Кэш картинок на диске: первая загрузка из сети, дальше из папки кэша приложения
fn fnv1a(bytes: &[u8]) -> u64 {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in bytes {
        h ^= *b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

#[tauri::command]
async fn img_cache(app: tauri::AppHandle, url: String) -> Result<String, String> {
    use base64::Engine;
    let allowed = url.starts_with("https://image.ggpk.exposed/") || url.starts_with("https://assets.poe.ninja/") || url.starts_with("https://poe.ninja/gen/image/");
    if !allowed {
        return Err("адрес картинки не разрешён".into());
    }
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("images");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file = dir.join(format!("{:016x}.img", fnv1a(url.as_bytes())));
    let bytes: Vec<u8> = if file.exists() {
        std::fs::read(&file).map_err(|e| e.to_string())?
    } else {
        let resp = img_client()?.get(&url).send().await.map_err(|e| e.to_string())?;
        if !resp.status().is_success() {
            return Err(format!("HTTP {}", resp.status()));
        }
        let b = resp.bytes().await.map_err(|e| e.to_string())?.to_vec();
        std::fs::write(&file, &b).map_err(|e| e.to_string())?;
        b
    };
    let mime = if bytes.starts_with(b"RIFF") { "image/webp" } else { "image/png" };
    Ok(format!("data:{};base64,{}", mime, base64::engine::general_purpose::STANDARD.encode(&bytes)))
}

// Один HTTP-клиент на все картинки: соединения переиспользуются, рукопожатие не повторяется на каждую картинку
fn img_client() -> Result<&'static reqwest::Client, String> {
    static CLIENT: std::sync::OnceLock<reqwest::Client> = std::sync::OnceLock::new();
    if let Some(c) = CLIENT.get() {
        return Ok(c);
    }
    let c = reqwest::Client::builder()
        .user_agent("PoE2Helper/0.1 (personal desktop app)")
        .build()
        .map_err(|e| e.to_string())?;
    Ok(CLIENT.get_or_init(|| c))
}

// Скачивает картинку в кэш на диск, если её там ещё нет. Возвращает путь к файлу.
async fn img_fetch(app: tauri::AppHandle, url: String) -> Result<std::path::PathBuf, String> {
    let allowed = url.starts_with("https://image.ggpk.exposed/") || url.starts_with("https://assets.poe.ninja/") || url.starts_with("https://poe.ninja/gen/image/");
    if !allowed {
        return Err("адрес картинки не разрешён".into());
    }
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("images");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file = dir.join(format!("{:016x}.img", fnv1a(url.as_bytes())));
    if !file.exists() {
        let resp = img_client()?.get(&url).send().await.map_err(|e| e.to_string())?;
        if !resp.status().is_success() {
            return Err(format!("HTTP {}", resp.status()));
        }
        let b = resp.bytes().await.map_err(|e| e.to_string())?;
        std::fs::write(&file, &b).map_err(|e| e.to_string())?;
    }
    Ok(file)
}

// Предзагрузка списка картинок в кэш: по 8 параллельно. Возвращает, сколько стало доступно.
#[tauri::command]
async fn img_prefetch(app: tauri::AppHandle, urls: Vec<String>) -> Result<usize, String> {
    let mut ok = 0;
    for chunk in urls.chunks(8) {
        let handles: Vec<_> = chunk
            .iter()
            .map(|u| tauri::async_runtime::spawn(img_fetch(app.clone(), u.clone())))
            .collect();
        for h in handles {
            if let Ok(Ok(_)) = h.await {
                ok += 1;
            }
        }
    }
    Ok(ok)
}

fn main() {    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            fetch_prices,
            img_prefetch,
            save_key,
            load_key,
            store_write,
            store_read,
            bp_list,
            bp_write,
            img_cache
        ])
        .run(tauri::generate_context!())
        .expect("error while running PoE2 Helper");
}