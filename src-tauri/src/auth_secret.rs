//! The sign-in's refresh token, kept in the OS key store (macOS Keychain, Windows Credential Manager)
//! instead of the web view's storage. The page code asks for it only to renew its sign-in.

const SERVICE: &str = "SellX POS";
const ACCOUNT: &str = "refresh-token";

fn entry() -> Result<keyring::Entry, String> {
    keyring::Entry::new(SERVICE, ACCOUNT).map_err(|e| e.to_string())
}

/// the saved refresh token, or None (never signed in here, signed out, or no key store on this system)
#[tauri::command]
pub fn auth_secret_get() -> Option<String> {
    entry().ok()?.get_password().ok()
}

/// false when this system has no key store: the page then keeps the token for this window only
#[tauri::command]
pub fn auth_secret_set(value: String) -> bool {
    match entry() {
        Ok(e) => e.set_password(&value).is_ok(),
        Err(_) => false,
    }
}

#[tauri::command]
pub fn auth_secret_clear() {
    if let Ok(e) = entry() {
        let _ = e.delete_credential();
    }
}
