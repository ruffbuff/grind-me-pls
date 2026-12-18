use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use tauri::Manager;

fn roots(app: &tauri::AppHandle) -> Vec<PathBuf> {
    let mut roots = vec![];
    let path = app.path();
    for dir in [path.document_dir(), path.data_dir()].into_iter().flatten() {
        for folder in [
            "Path of Building (PoE2)",
            "Path of Building Community (PoE2)",
        ] {
            roots.push(dir.join(folder).join("Builds"));
        }
    }
    roots
}

fn regular(meta: &std::fs::Metadata) -> bool {
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if meta.file_attributes() & 0x400 != 0 {
            return false;
        }
    }
    !meta.is_symlink()
}

fn scan(root: &Path, dir: &Path, depth: u8, out: &mut Vec<(String, PathBuf, u64)>) {
    if depth > 6 || !dir.symlink_metadata().is_ok_and(|m| regular(&m)) {
        return;
    }
    let Ok(entries) = dir.read_dir() else { return };
    for entry in entries.flatten() {
        if out.len() >= 1000 {
            break;
        }
        let p = entry.path();
        let Ok(m) = p.symlink_metadata() else {
            continue;
        };
        if !regular(&m) {
            continue;
        }
        if m.is_dir() {
            scan(root, &p, depth + 1, out);
            continue;
        }
        if !m.is_file()
            || m.len() > 16_000_000
            || !p.extension().is_some_and(|e| e.eq_ignore_ascii_case("xml"))
        {
            continue;
        }
        let Ok(rel) = p.strip_prefix(root) else {
            continue;
        };
        let time = m
            .modified()
            .ok()
            .and_then(|v| v.duration_since(std::time::UNIX_EPOCH).ok())
            .map_or(0, |v| v.as_secs());
        out.push((rel.to_string_lossy().to_string(), p, time));
    }
}

fn list(dirs: &[PathBuf]) -> Vec<(String, PathBuf, u64)> {
    let mut out = vec![];
    for (i, dir) in dirs.iter().enumerate() {
        let mut files = vec![];
        scan(dir, dir, 0, &mut files);
        out.extend(
            files
                .into_iter()
                .map(|(name, p, t)| (format!("{i}/{name}"), p, t)),
        );
    }
    out.sort_by_key(|x| std::cmp::Reverse(x.2));
    out
}

fn read(dirs: &[PathBuf], id: &str) -> Result<String, String> {
    let (_, path, _) = list(dirs)
        .into_iter()
        .find(|x| x.0 == id)
        .ok_or("Сохранение не найдено. Обновите список.")?;
    let text = std::fs::read_to_string(path).map_err(|_| "Не удалось прочитать XML")?;
    if text.len() > 16_000_000 || !text.contains("<PathOfBuilding2") || text.contains("<!DOCTYPE") {
        return Err("Ожидается сохранение PoB 2".into());
    }
    Ok(text)
}

#[tauri::command]
pub async fn local_pob_list(app: tauri::AppHandle) -> Vec<Value> {
    list(&roots(&app))
        .into_iter()
        .map(|(id, _, time)| json!({"id":id,"modified":time}))
        .collect()
}

#[tauri::command]
pub async fn local_pob_read(app: tauri::AppHandle, id: String) -> Result<String, String> {
    read(&roots(&app), &id)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn scoped_xml() {
        let root = std::env::temp_dir().join(format!(
            "poe-helper-qa-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let folder = root.join("Witch");
        std::fs::create_dir_all(&folder).unwrap();
        let good = folder.join("one.XML");
        let bad = root.join("two.xml");
        std::fs::write(&good, "<PathOfBuilding2><Build/></PathOfBuilding2>").unwrap();
        std::fs::write(&bad, "<PathOfBuilding/>").unwrap();
        let dirs = [root.clone()];
        let files = list(&dirs);
        assert_eq!(files.len(), 2);
        let id = &files.iter().find(|x| x.1 == good).unwrap().0;
        assert!(read(&dirs, id).is_ok());
        assert!(read(&dirs, "0/../test.xml").is_err());
        assert!(read(&dirs, "0/two.xml").is_err());
        std::fs::remove_file(good).unwrap();
        std::fs::remove_file(bad).unwrap();
        std::fs::remove_dir(folder).unwrap();
        std::fs::remove_dir(root).unwrap();
    }
}
