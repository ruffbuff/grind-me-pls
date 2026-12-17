use std::sync::Mutex;
use tauri::{Emitter, Manager};

#[derive(Default)]
pub struct TradeState(Mutex<(String, String)>);

fn item_text(text: String) -> String {
    if text.len() <= 32768
        && text
            .lines()
            .take(4)
            .any(|s| s.starts_with("Rarity:") || s.starts_with("Редкость:"))
        && text.contains("--------")
    {
        text
    } else {
        String::new()
    }
}

#[tauri::command]
pub fn trade_payload(
    window: tauri::WebviewWindow,
    state: tauri::State<TradeState>,
) -> Result<(String, String), String> {
    if window.label() != "trade" {
        return Err("wrong window".into());
    }
    let mut entry = state.0.lock().map_err(|e| e.to_string())?;
    Ok((entry.0.clone(), std::mem::take(&mut entry.1)))
}

#[tauri::command]
pub async fn show_trade(app: tauri::AppHandle, league: String, text: String) -> Result<(), String> {
    use tauri::{WebviewUrl, WebviewWindowBuilder};
    *app.state::<TradeState>()
        .0
        .lock()
        .map_err(|e| e.to_string())? = (league, item_text(text));
    if let Some(w) = app.get_webview_window("trade") {
        w.show().map_err(|e| e.to_string())?;
        let _ = w.set_focus();
        return w.emit("refresh-trade", ()).map_err(|e| e.to_string());
    }
    // WebView2 windows sharing a profile must use the same browser arguments.
    let mut popup = WebviewWindowBuilder::new(&app, "trade", WebviewUrl::App("trade.html".into()));
    if let Some(args) = app
        .config()
        .app
        .windows
        .first()
        .and_then(|w| w.additional_browser_args.as_deref())
    {
        popup = popup.additional_browser_args(args);
    }
    popup
        .title("PoE2 Helper · Поиск предмета")
        .inner_size(430., 510.)
        .min_inner_size(340., 350.)
        .always_on_top(true)
        .center()
        .build()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn trade_hotkey(app: tauri::AppHandle, enabled: bool) -> Result<(), String> {
    #[cfg(windows)]
    {
        use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
        let key = "Alt+Shift+D";
        let manager = app.global_shortcut();
        if manager.is_registered(key) == enabled {
            return Ok(());
        }
        if !enabled {
            return manager.unregister(key).map_err(|e| e.to_string());
        }
        manager
            .on_shortcut(key, |app, _, event| {
                if event.state != ShortcutState::Pressed {
                    return;
                }
                let text = arboard::Clipboard::new()
                    .and_then(|mut c| c.get_text())
                    .unwrap_or_default();
                if let Some(main) = app.get_webview_window("main") {
                    let _ = main.emit("trade-item", item_text(text));
                }
            })
            .map_err(|e| e.to_string())
    }
    #[cfg(not(windows))]
    {
        let _ = (app, enabled);
        Err("Только Windows".into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_item_clipboard_text() {
        assert!(item_text("private text".into()).is_empty());
        assert!(item_text("Rarity: Rare".into()).is_empty());
        assert!(!item_text("Редкость: Редкий\nЛук\n--------\n".into()).is_empty());
        assert!(item_text(format!("Rarity: Rare\n--------{}", "x".repeat(33000))).is_empty());
    }
}
