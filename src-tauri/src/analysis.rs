use crate::http;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::process::{Command, Stdio};
use std::sync::Mutex;
use std::time::{Duration, Instant};

static RUNNING: Mutex<bool> = Mutex::new(false);
#[tauri::command]
pub async fn calculate_pob(xml: String) -> Result<Value, String> {
    if xml.len() > 8 * 1024 * 1024 || !xml.contains("<PathOfBuilding2") || xml.contains("<!DOCTYPE")
    {
        return Err("Нужен корректный билд PoB 2 до 8 МБ".into());
    }
    {
        let mut r = RUNNING.lock().unwrap();
        if *r {
            return Err("Расчёт уже запущен".into());
        }
        *r = true;
    }
    let result = tauri::async_runtime::spawn_blocking(move || run_pob(xml)).await;
    *RUNNING.lock().unwrap() = false;
    result.map_err(|e| e.to_string())?
}
fn run_pob(xml: String) -> Result<Value, String> {
    let dir = std::env::current_exe()
        .map_err(|e| e.to_string())?
        .parent()
        .unwrap()
        .join("engine");
    let mut cmd = Command::new(dir.join("calc.exe"));
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    let mut child = cmd
        .current_dir(dir)
        .env_remove("CI")
        .env_remove("LUA_INIT")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|_| {
            "Рядом с приложением нужна папка engine из комплекта PoE2 Helper".to_string()
        })?;
    let mut stdin = child.stdin.take().unwrap();
    std::thread::spawn(move || {
        let _ = stdin.write_all(xml.as_bytes());
    });
    // Batch results exceed the Windows pipe buffer. Drain while the child runs.
    let mut pipe = child.stdout.take().unwrap();
    let reader = std::thread::spawn(move || {
        let mut bytes = Vec::new();
        pipe.read_to_end(&mut bytes).map(|_| bytes)
    });
    let start = Instant::now();
    while child.try_wait().map_err(|e| e.to_string())?.is_none() {
        if start.elapsed() > Duration::from_secs(45) {
            let _ = child.kill();
            let _ = child.wait();
            return Err("PoB не завершил расчёт за 45 секунд".into());
        }
        std::thread::sleep(Duration::from_millis(60));
    }
    let out = child.wait_with_output().map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(format!(
            "PoB: {}",
            String::from_utf8_lossy(&out.stderr)
                .chars()
                .take(240)
                .collect::<String>()
        ));
    }
    let bytes = reader
        .join()
        .map_err(|_| "Ошибка чтения PoB")?
        .map_err(|e| e.to_string())?;
    serde_json::from_slice(&bytes).map_err(|_| "Движок не вернул характеристики".into())
}

static NEXT: Mutex<Option<Instant>> = Mutex::new(None);
static CACHE: std::sync::LazyLock<Mutex<HashMap<String, (Instant, Value)>>> =
    std::sync::LazyLock::new(Default::default);
fn wait_seconds(h: &reqwest::header::HeaderMap) -> u64 {
    let get = |k: &str| h.get(k).and_then(|v| v.to_str().ok()).unwrap_or("");
    let mut wait = get("retry-after").parse::<u64>().unwrap_or(0);
    for rule in get("x-rate-limit-rules").split(',') {
        let key = format!("x-rate-limit-{}", rule.trim().to_ascii_lowercase());
        for (limit, state) in get(&key)
            .split(',')
            .zip(get(&format!("{key}-state")).split(','))
        {
            let parse = |s: &str| {
                s.split(':')
                    .filter_map(|x| x.parse::<u64>().ok())
                    .collect::<Vec<_>>()
            };
            let (l, s) = (parse(limit), parse(state));
            if l.len() != 3 || s.len() != 3 {
                continue;
            }
            wait = wait.max(s[2]);
            if s[0] >= l[0].saturating_sub(1) {
                wait = wait.max(l[1] + 1)
            }
        }
    }
    wait
}
fn cache(key: String, data: Value) -> Value {
    let mut c = CACHE.lock().unwrap();
    if c.len() > 64 {
        c.clear()
    }
    c.insert(key, (Instant::now(), data.clone()));
    data
}
async fn checked(req: reqwest::RequestBuilder) -> Result<Value, String> {
    let r = req.send().await.map_err(|e| e.to_string())?;
    let status = r.status();
    let wait = wait_seconds(r.headers()).max(if status.as_u16() == 429 { 60 } else { 0 });
    if wait > 0 {
        let mut n = NEXT.lock().unwrap();
        let at = Instant::now() + Duration::from_secs(wait.min(86400));
        *n = Some(n.unwrap_or(at).max(at));
    }
    if !status.is_success() {
        return Err(format!("Торговля: HTTP {status}"));
    }
    r.json().await.map_err(|e| e.to_string())
}
#[tauri::command]
pub async fn estimate_trade(league: String, query: Value) -> Result<Value, String> {
    if league.is_empty()
        || league.len() > 120
        || query.to_string().len() > 6500
        || !(query["type"].is_string() || query["name"].is_string())
    {
        return Err("Не указана база".into());
    }
    let key = format!("{}:{}", league, query);
    if let Some((at, d)) = CACHE.lock().unwrap().get(&key) {
        if at.elapsed().as_secs() < 180 {
            return Ok(d.clone());
        }
    }
    {
        let mut next = NEXT.lock().unwrap();
        if let Some(at) = *next {
            if at > Instant::now() {
                return Err(format!(
                    "Лимит GGG. Повторите через {} с",
                    at.saturating_duration_since(Instant::now()).as_secs() + 1
                ));
            }
        }
        *next = Some(Instant::now() + Duration::from_secs(12));
    }
    let mut url =
        reqwest::Url::parse("https://www.pathofexile.com/api/trade2/search/poe2/").unwrap();
    url.path_segments_mut()
        .unwrap()
        .pop_if_empty()
        .push(&league);
    let d = checked(
        http()?
            .post(url)
            .json(&json!({"query":query,"sort":{"price":"asc"}})),
    )
    .await?;
    let ids = d["result"]
        .as_array()
        .ok_or("Не получен список предложений")?
        .iter()
        .take(10)
        .filter_map(Value::as_str)
        .collect::<Vec<_>>()
        .join(",");
    let mut prices = Vec::new();
    if !ids.is_empty() {
        let mut fetch =
            reqwest::Url::parse("https://www.pathofexile.com/api/trade2/fetch/").unwrap();
        fetch.path_segments_mut().unwrap().pop_if_empty().push(&ids);
        let rows = checked(http()?.get(fetch).query(&[
            ("query", d["id"].as_str().ok_or("Нет ID запроса")?),
            ("realm", "poe2"),
        ]))
        .await?;
        for row in rows["result"].as_array().ok_or("Нет цен")? {
            let price = &row["listing"]["price"];
            if price["amount"].as_f64().unwrap_or(0.) > 0. && price["currency"].is_string() {
                prices.push(price.clone())
            }
        }
    }
    Ok(cache(
        key,
        json!({"prices":prices,"total":d["total"],"id":d["id"]}),
    ))
}
#[tauri::command]
pub async fn trade_stats() -> Result<Value, String> {
    let key = "stats".to_string();
    if let Some((at, d)) = CACHE.lock().unwrap().get(&key) {
        if at.elapsed().as_secs() < 86400 {
            return Ok(d.clone());
        }
    }
    let d = checked(http()?.get("https://www.pathofexile.com/api/trade2/data/stats")).await?;
    Ok(cache(key, d))
}
#[cfg(test)]
mod tests {
    #[test]
    fn headers() {
        let mut h = reqwest::header::HeaderMap::new();
        for (k, v) in [
            ("x-rate-limit-rules", "Ip"),
            ("x-rate-limit-ip", "5:10:60,30:300:1800"),
            ("x-rate-limit-ip-state", "4:10:0,11:300:0"),
        ] {
            h.insert(k, v.parse().unwrap());
        }
        assert_eq!(super::wait_seconds(&h), 11);
        h.insert("retry-after", "45".parse().unwrap());
        assert_eq!(super::wait_seconds(&h), 45);
    }
}

#[tauri::command]
pub fn save_comparison(app: tauri::AppHandle, png: String) -> Result<String, String> {
    use base64::Engine;
    use tauri::Manager;
    if png.len() > 8 * 1024 * 1024 {
        return Err("Слишком большой PNG".into());
    }
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(png)
        .map_err(|e| e.to_string())?;
    if !bytes.starts_with(&[137, 80, 78, 71, 13, 10, 26, 10]) {
        return Err("Неверный формат PNG".into());
    }
    let dir = app.path().download_dir().map_err(|e| e.to_string())?;
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_millis();
    let file = dir.join(format!("PoE2-Helper-{stamp}.png"));
    let mut out = std::fs::OpenOptions::new()
        .create_new(true)
        .write(true)
        .open(&file)
        .map_err(|e| e.to_string())?;
    out.write_all(&bytes).map_err(|e| e.to_string())?;
    Ok(file.display().to_string())
}
