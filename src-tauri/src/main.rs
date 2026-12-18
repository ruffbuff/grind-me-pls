// PoE2 Helper: desktop shell. The UI lives in frontend/ (index.html, css/, js/).
// Rust does what the webview cannot: requests without CORS (poe.ninja, build sites), keys in the OS
// credential store, file storage (builds, settings, data cache), the game's Build Planner folder, image cache.
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::Manager;

const KEYRING_SERVICE: &str = "poe2-helper";
const USER_AGENT: &str = concat!("PoE2Helper/", env!("CARGO_PKG_VERSION"), " (personal desktop app)");
const PRICE_TTL: Duration = Duration::from_secs(3600);
const PRICE_MIN_GAP: Duration = Duration::from_secs(3);
const IMAGE_HOSTS: [&str; 3] = ["https://image.ggpk.exposed/", "https://assets.poe.ninja/", "https://poe.ninja/gen/image/"];
// A PoB code is a few hundred KB at most; anything larger is not a build
const MAX_POB_BYTES: usize = 4 * 1024 * 1024;

// One HTTP client for the whole app: connections are reused, every request has a timeout
fn http() -> Result<&'static reqwest::Client, String> {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    if let Some(c) = CLIENT.get() {
        return Ok(c);
    }
    let c = reqwest::Client::builder()
        .user_agent(USER_AGENT)
        .connect_timeout(Duration::from_secs(10))
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|e| e.to_string())?;
    Ok(CLIENT.get_or_init(|| c))
}

async fn get_json(url: &str, query: &[(&str, &str)]) -> Result<Value, String> {
    let resp = http()?.get(url).query(query).send().await.map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("HTTP {}", resp.status()));
    }
    resp.json().await.map_err(|e| e.to_string())
}

// ---------- Prices (poe.ninja) ----------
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

// Currency prices: cached for an hour, at most one request every 3 seconds
#[tauri::command]
async fn fetch_prices(league: String, force: bool) -> Result<Value, String> {
    {
        let mut c = PRICES.lock().map_err(|e| e.to_string())?;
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
        c.last_request = Some(Instant::now());
    }
    let data = get_json(
        "https://poe.ninja/poe2/api/economy/exchange/current/overview",
        &[("league", league.as_str()), ("type", "Currency")],
    )
    .await
    .map_err(|e| format!("poe.ninja: {e}"))?;
    let mut c = PRICES.lock().map_err(|e| e.to_string())?;
    c.league = league;
    c.at = Some(Instant::now());
    c.data = Some(data.clone());
    Ok(data)
}

// Leagues poe.ninja tracks for PoE2 (name, hardcore, indexed)
#[tauri::command]
async fn fetch_leagues() -> Result<Value, String> {
    let d = get_json("https://poe.ninja/poe2/api/data/index-state", &[])
        .await
        .map_err(|e| format!("poe.ninja: {e}"))?;
    Ok(d.get("economyLeagues").cloned().unwrap_or(Value::Array(vec![])))
}

// ---------- Official GGG data on web.poecdn.com (public, no OAuth) ----------
// Documented in pathofexile.com/developer/docs/reference: currency exchange history (hourly buckets)
// and the Conquerors of Wraeclast castles (news 13210). The CDN has no CORS headers, so the webview can't call it.
const POECDN: &str = "https://web.poecdn.com/api/";

fn poecdn_url(path: &[&str]) -> Result<reqwest::Url, String> {
    let mut u = reqwest::Url::parse(POECDN).map_err(|e| e.to_string())?;
    u.path_segments_mut().map_err(|_| "bad base url".to_string())?.pop_if_empty().extend(path);
    Ok(u)
}

struct ExchangeCache {
    hour: u64,
    markets: Option<Value>,
    last_request: Option<Instant>,
}
static EXCHANGE: Mutex<ExchangeCache> = Mutex::new(ExchangeCache { hour: 0, markets: None, last_request: None });

// The last complete hour of the official currency exchange: all markets (every league) of that hour.
// An hour's bucket is fixed once published, so it is cached until the next one.
#[tauri::command]
async fn fetch_exchange(league: String) -> Result<Value, String> {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_secs();
    let newest = now / 3600 * 3600 - 3600;
    let cached = {
        let mut c = EXCHANGE.lock().map_err(|e| e.to_string())?;
        if c.hour == newest && c.markets.is_some() {
            c.markets.clone().map(|m| (c.hour, m))
        } else {
            if let Some(last) = c.last_request {
                if last.elapsed() < PRICE_MIN_GAP {
                    return Err("слишком часто, подождите несколько секунд".into());
                }
            }
            c.last_request = Some(Instant::now());
            None
        }
    };
    let (hour, all) = match cached {
        Some(x) => x,
        None => {
            // The newest bucket can lag behind; step back up to three hours
            let mut found = None;
            for back in 0..3u64 {
                let h = newest - back * 3600;
                let d = get_json(poecdn_url(&["currency-exchange", "poe2", &h.to_string()])?.as_str(), &[])
                    .await
                    .map_err(|e| format!("биржа GGG: {e}"))?;
                if let Some(m) = d.get("markets").filter(|m| m.as_array().is_some_and(|a| !a.is_empty())) {
                    found = Some((h, m.clone()));
                    break;
                }
            }
            let (h, m) = found.ok_or("биржа GGG: за последние часы нет данных")?;
            let mut c = EXCHANGE.lock().map_err(|e| e.to_string())?;
            c.hour = h;
            c.markets = Some(m.clone());
            (h, m)
        }
    };
    let markets: Vec<Value> = all
        .as_array()
        .map(|a| a.iter().filter(|m| m.get("league").and_then(Value::as_str) == Some(league.as_str())).cloned().collect())
        .unwrap_or_default();
    Ok(serde_json::json!({ "hour": hour, "markets": markets }))
}

// Conquerors of Wraeclast: castles of the league (owner faction, strength, adjacency, flags); the CDN caches ~1 min
#[tauri::command]
async fn fetch_castles(league: String) -> Result<Value, String> {
    get_json(poecdn_url(&["endgame-castles", &league])?.as_str(), &[])
        .await
        .map_err(|e| format!("замки GGG: {e}"))
}

// ---------- Build links (as Path of Building's BuildSiteTools.lua) ----------
// A share link -> the URL of the raw PoB code. Only these hosts, only a plain id: no free-form URL is fetched.
fn pob_download_url(link: &str) -> Option<String> {
    let s = link.trim();
    let rest = s.strip_prefix("https://").or_else(|| s.strip_prefix("http://")).unwrap_or(s);
    let rest = rest.strip_prefix("www.").unwrap_or(rest);
    let rest = rest.split(['?', '#']).next().unwrap_or("").trim_end_matches('/');
    let (host, path) = rest.split_once('/')?;
    let id_ok = |id: &str| !id.is_empty() && id.len() <= 64 && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    let pick = |prefix: &str| path.strip_prefix(prefix).filter(|id| id_ok(id)).map(str::to_string);
    match host {
        "maxroll.gg" => pick("poe2/pob/").map(|id| format!("https://maxroll.gg/poe2/api/pob/{id}"))
            .or_else(|| pick("poe2/planner/").map(|id| format!("https://maxroll.gg/poe2/planner/{id}"))),
        "pob.codes" => pick("b/").map(|id| format!("https://api.pob.codes/{id}/raw")),
        "pobb.in" => pick("").map(|id| format!("https://pobb.in/pob/{id}")),
        "poe.ninja" => pick("poe2/pob/").map(|id| format!("https://poe.ninja/poe2/pob/raw/{id}")),
        "poe2.ninja" => pick("pob/").map(|id| format!("https://poe.ninja/poe2/pob/raw/{id}")),
        "poe2db.tw" => pick("pob/").map(|id| format!("https://poe2db.tw/pob/{id}/raw")),
        "pastebin.com" => pick("").map(|id| format!("https://pastebin.com/raw/{id}")),
        "rentry.co" => pick("").map(|id| format!("https://rentry.co/paste/{id}/raw")),
        _ => None,
    }
}

#[tauri::command]
async fn fetch_pob(link: String) -> Result<String, String> {
    let url = pob_download_url(&link).ok_or("ссылка не поддерживается: maxroll, pobb.in, poe.ninja, pob.codes, poe2db, pastebin, rentry")?;
    let resp = http()?.get(&url).send().await.map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("HTTP {}", resp.status()));
    }
    let bytes = resp.bytes().await.map_err(|e| e.to_string())?;
    if bytes.len() > MAX_POB_BYTES {
        return Err("ответ слишком большой для кода PoB".into());
    }
    Ok(String::from_utf8_lossy(&bytes).trim().to_string())
}

// ---------- API keys: OS credential store, never a file ----------
#[tauri::command]
fn save_key(provider: String, key: String) -> Result<(), String> {
    let entry = keyring::Entry::new(KEYRING_SERVICE, &provider).map_err(|e| e.to_string())?;
    if key.is_empty() {
        return match entry.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(e) => Err(e.to_string()),
        };
    }
    entry.set_password(&key).map_err(|e| e.to_string())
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

// ---------- File storage: JSON files in the app data folder ----------
// Name: latin letters, digits and _ only (no path tricks)
fn store_path(app: &tauri::AppHandle, name: &str) -> Result<PathBuf, String> {
    let ok = !name.is_empty() && name.len() <= 40 && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_');
    if !ok {
        return Err(format!("недопустимое имя хранилища: {name}"));
    }
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("store");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join(format!("{name}.json")))
}

// Write to a temp file, then rename over the target: a crash mid-write never leaves half a file
fn write_atomic(path: &Path, data: &[u8]) -> Result<(), String> {
    let tmp = path.with_extension("tmp");
    std::fs::write(&tmp, data).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, path).map_err(|e| e.to_string())
}

#[tauri::command]
fn store_write(app: tauri::AppHandle, name: String, data: String) -> Result<(), String> {
    let path = store_path(&app, &name)?;
    // The previous version stays as <name>.json.bak: one step back if the new state turns out broken
    if path.exists() {
        let _ = std::fs::copy(&path, path.with_extension("json.bak"));
    }
    write_atomic(&path, data.as_bytes())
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

// ---------- Build Planner: *.build files in Documents\My Games\Path of Exile 2\BuildPlanner ----------
fn bp_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let docs = app.path().document_dir().map_err(|e| e.to_string())?;
    Ok(docs.join("My Games").join("Path of Exile 2").join("BuildPlanner"))
}

#[tauri::command]
fn bp_list(app: tauri::AppHandle) -> Result<Vec<Value>, String> {
    let dir = bp_dir(&app)?;
    if !dir.exists() {
        return Ok(vec![]);
    }
    let mut out = vec![];
    for entry in std::fs::read_dir(&dir).map_err(|e| e.to_string())?.flatten() {
        let path = entry.path();
        if !path.extension().map(|x| x == "build").unwrap_or(false) {
            continue;
        }
        // One unreadable file must not hide the others
        let Ok(data) = std::fs::read_to_string(&path) else { continue };
        let name = path.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
        let modified = std::fs::metadata(&path)
            .and_then(|m| m.modified())
            .ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map(|d| d.as_secs())
            .unwrap_or(0);
        out.push(serde_json::json!({ "name": name, "data": data, "modified": modified }));
    }
    Ok(out)
}

#[tauri::command]
fn bp_write(app: tauri::AppHandle, name: String, data: String) -> Result<String, String> {
    let dir = bp_dir(&app)?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let safe: String = name.chars().filter(|c| c.is_alphanumeric() || matches!(c, ' ' | '-' | '_')).take(80).collect();
    let safe = if safe.trim().is_empty() { "build".to_string() } else { safe.trim().to_string() };
    let path = dir.join(format!("{safe}.build"));
    write_atomic(&path, data.as_bytes())?;
    Ok(path.to_string_lossy().to_string())
}

// ---------- Image cache: first load from the network, then from the app cache folder ----------
fn fnv1a(bytes: &[u8]) -> u64 {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in bytes {
        h ^= *b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

// Downloads an image into the disk cache unless it is already there. Returns the file path.
async fn img_fetch(app: &tauri::AppHandle, url: &str) -> Result<PathBuf, String> {
    if !IMAGE_HOSTS.iter().any(|h| url.starts_with(h)) {
        return Err("адрес картинки не разрешён".into());
    }
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("images");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file = dir.join(format!("{:016x}.img", fnv1a(url.as_bytes())));
    if !file.exists() {
        let resp = http()?.get(url).send().await.map_err(|e| e.to_string())?;
        if !resp.status().is_success() {
            return Err(format!("HTTP {}", resp.status()));
        }
        let b = resp.bytes().await.map_err(|e| e.to_string())?;
        // Atomic: two parallel requests for one image never read a half-written file
        write_atomic(&file, &b)?;
    }
    Ok(file)
}

#[tauri::command]
async fn img_cache(app: tauri::AppHandle, url: String) -> Result<String, String> {
    use base64::Engine;
    let file = img_fetch(&app, &url).await?;
    let bytes = std::fs::read(&file).map_err(|e| e.to_string())?;
    let mime = if bytes.starts_with(b"RIFF") { "image/webp" } else { "image/png" };
    Ok(format!("data:{};base64,{}", mime, base64::engine::general_purpose::STANDARD.encode(&bytes)))
}

// Prefetches a list of images into the cache, 8 at a time. Returns how many are available.
#[tauri::command]
async fn img_prefetch(app: tauri::AppHandle, urls: Vec<String>) -> Result<usize, String> {
    let mut ok = 0;
    for chunk in urls.chunks(8) {
        let handles: Vec<_> = chunk
            .iter()
            .map(|u| {
                let (app, u) = (app.clone(), u.clone());
                tauri::async_runtime::spawn(async move { img_fetch(&app, &u).await })
            })
            .collect();
        for h in handles {
            if let Ok(Ok(_)) = h.await {
                ok += 1;
            }
        }
    }
    Ok(ok)
}

mod analysis;
mod local_pob;
mod trade;
fn main() {
    let builder = tauri::Builder::default().manage(trade::TradeState::default());
    #[cfg(windows)]
    let builder = builder.plugin(tauri_plugin_global_shortcut::Builder::new().build());
    builder
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            analysis::save_comparison, analysis::calculate_pob, analysis::estimate_trade, analysis::trade_stats,
            trade::trade_payload, trade::show_trade, trade::trade_hotkey,
            fetch_prices,
            fetch_leagues,
            fetch_exchange,
            fetch_castles,
            fetch_pob,
            local_pob::local_pob_list, local_pob::local_pob_read,
            img_prefetch,
            img_cache,
            save_key,
            load_key,
            store_write,
            store_read,
            bp_list,
            bp_write
        ])
        .run(tauri::generate_context!())
        .expect("error while running PoE2 Helper");
}

#[cfg(test)]
mod tests {
    use super::{pob_download_url, poecdn_url};

    #[test]
    fn poecdn_paths_are_encoded() {
        let u = poecdn_url(&["endgame-castles", "Conquerors of Wraeclast"]).unwrap();
        assert_eq!(u.as_str(), "https://web.poecdn.com/api/endgame-castles/Conquerors%20of%20Wraeclast");
        let u = poecdn_url(&["endgame-castles", "../x?y"]).unwrap();
        assert_eq!(u.as_str(), "https://web.poecdn.com/api/endgame-castles/..%2Fx%3Fy");
    }

    #[test]
    fn build_links_map_to_raw_urls() {
        let cases = [
            ("https://pobb.in/AbC_12-x", Some("https://pobb.in/pob/AbC_12-x")),
            ("https://maxroll.gg/poe2/planner/56dw80q4?x=1", Some("https://maxroll.gg/poe2/planner/56dw80q4")),
            ("https://maxroll.gg/poe2/planner/../foo", None),
            ("https://maxroll.gg/poe2/pob/abc123", Some("https://maxroll.gg/poe2/api/pob/abc123")),
            ("https://poe.ninja/poe2/pob/1a2b", Some("https://poe.ninja/poe2/pob/raw/1a2b")),
            ("https://pob.codes/b/xyz?ref=1", Some("https://api.pob.codes/xyz/raw")),
            ("https://poe2db.tw/pob/q1/", Some("https://poe2db.tw/pob/q1/raw")),
            ("https://pastebin.com/Zz9", Some("https://pastebin.com/raw/Zz9")),
            ("https://rentry.co/abc", Some("https://rentry.co/paste/abc/raw")),
            ("https://evil.com/pobb.in/x", None),
            ("https://pobb.in/../etc", None),
            ("https://pobb.in/a/b", None),
            ("javascript:alert(1)", None),
        ];
        for (link, want) in cases {
            assert_eq!(pob_download_url(link).as_deref(), want, "{link}");
        }
    }
}
