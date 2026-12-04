use std::path::PathBuf;
use std::process::Command;

fn main() {
    let manifest_dir = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").unwrap());
    let icon_script = manifest_dir.join("generate-icon.ps1");

    let status = Command::new("powershell.exe")
        .args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File"])
        .arg(&icon_script)
        .status()
        .expect("Failed to start PowerShell to generate the Windows application icon");

    if !status.success() {
        panic!("Failed to generate the VVN Studio Windows application icon");
    }

    tauri_build::build()
}
