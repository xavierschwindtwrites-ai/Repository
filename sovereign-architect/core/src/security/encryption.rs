//! AES-256-GCM Encryption Module
//!
//! Provides encryption for all local data at rest.

use crate::{Result, SovereignError};
use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use rand::RngCore;
use serde::{Deserialize, Serialize};

/// Nonce size for AES-256-GCM (96 bits)
const NONCE_SIZE: usize = 12;

/// Encryption handler
pub struct Encryption {
    cipher: Aes256Gcm,
}

/// Encrypted data container
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EncryptedData {
    /// Encrypted ciphertext
    pub ciphertext: Vec<u8>,

    /// Nonce used for encryption
    pub nonce: [u8; NONCE_SIZE],

    /// Associated data tag (for integrity verification)
    pub tag: Vec<u8>,
}

impl Encryption {
    /// Create a new encryption handler
    pub fn new() -> Result<Self> {
        // In production: Derive key from secure keychain (Keychain/Keystore)
        // For MVP: Generate random key (would be stored securely)
        let mut key = [0u8; 32];
        rand::thread_rng().fill_bytes(&mut key);

        let cipher = Aes256Gcm::new_from_slice(&key)
            .map_err(|e| SovereignError::Encryption(e.to_string()))?;

        Ok(Self { cipher })
    }

    /// Create from existing key bytes
    pub fn from_key(key: &[u8; 32]) -> Result<Self> {
        let cipher = Aes256Gcm::new_from_slice(key)
            .map_err(|e| SovereignError::Encryption(e.to_string()))?;

        Ok(Self { cipher })
    }

    /// Encrypt data
    pub fn encrypt(&self, plaintext: &[u8]) -> Result<EncryptedData> {
        // Generate random nonce
        let mut nonce_bytes = [0u8; NONCE_SIZE];
        rand::thread_rng().fill_bytes(&mut nonce_bytes);
        let nonce = Nonce::from_slice(&nonce_bytes);

        // Encrypt
        let ciphertext = self.cipher
            .encrypt(nonce, plaintext)
            .map_err(|e| SovereignError::Encryption(format!("Encryption failed: {}", e)))?;

        Ok(EncryptedData {
            ciphertext,
            nonce: nonce_bytes,
            tag: vec![], // Tag is included in ciphertext for AES-GCM
        })
    }

    /// Decrypt data
    pub fn decrypt(&self, encrypted: &EncryptedData) -> Result<Vec<u8>> {
        let nonce = Nonce::from_slice(&encrypted.nonce);

        let plaintext = self.cipher
            .decrypt(nonce, encrypted.ciphertext.as_ref())
            .map_err(|e| SovereignError::Encryption(format!("Decryption failed: {}", e)))?;

        Ok(plaintext)
    }

    /// Encrypt a string value
    pub fn encrypt_string(&self, value: &str) -> Result<EncryptedData> {
        self.encrypt(value.as_bytes())
    }

    /// Decrypt to string
    pub fn decrypt_string(&self, encrypted: &EncryptedData) -> Result<String> {
        let bytes = self.decrypt(encrypted)?;
        String::from_utf8(bytes)
            .map_err(|e| SovereignError::Encryption(format!("Invalid UTF-8: {}", e)))
    }

    /// Encrypt a serializable value
    pub fn encrypt_value<T: Serialize>(&self, value: &T) -> Result<EncryptedData> {
        let json = serde_json::to_vec(value)
            .map_err(|e| SovereignError::Encryption(format!("Serialization failed: {}", e)))?;
        self.encrypt(&json)
    }

    /// Decrypt to a deserializable value
    pub fn decrypt_value<T: for<'de> Deserialize<'de>>(&self, encrypted: &EncryptedData) -> Result<T> {
        let bytes = self.decrypt(encrypted)?;
        serde_json::from_slice(&bytes)
            .map_err(|e| SovereignError::Encryption(format!("Deserialization failed: {}", e)))
    }
}

/// Secure key derivation from password
pub fn derive_key_from_password(password: &str, salt: &[u8; 16]) -> [u8; 32] {
    use ring::pbkdf2;

    const ITERATIONS: u32 = 100_000;

    let mut key = [0u8; 32];
    pbkdf2::derive(
        pbkdf2::PBKDF2_HMAC_SHA256,
        std::num::NonZeroU32::new(ITERATIONS).unwrap(),
        salt,
        password.as_bytes(),
        &mut key,
    );

    key
}

/// Generate a random salt for key derivation
pub fn generate_salt() -> [u8; 16] {
    let mut salt = [0u8; 16];
    rand::thread_rng().fill_bytes(&mut salt);
    salt
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_encrypt_decrypt_roundtrip() {
        let encryption = Encryption::new().unwrap();

        let original = "sensitive financial data";
        let encrypted = encryption.encrypt_string(original).unwrap();
        let decrypted = encryption.decrypt_string(&encrypted).unwrap();

        assert_eq!(original, decrypted);
    }

    #[test]
    fn test_encrypt_value_roundtrip() {
        let encryption = Encryption::new().unwrap();

        #[derive(Debug, Serialize, Deserialize, PartialEq)]
        struct TestData {
            amount: f64,
            account: String,
        }

        let original = TestData {
            amount: 1234.56,
            account: "checking".to_string(),
        };

        let encrypted = encryption.encrypt_value(&original).unwrap();
        let decrypted: TestData = encryption.decrypt_value(&encrypted).unwrap();

        assert_eq!(original, decrypted);
    }

    #[test]
    fn test_key_derivation() {
        let password = "my_secure_password";
        let salt = generate_salt();

        let key1 = derive_key_from_password(password, &salt);
        let key2 = derive_key_from_password(password, &salt);

        // Same password + salt should produce same key
        assert_eq!(key1, key2);

        // Different password should produce different key
        let key3 = derive_key_from_password("different_password", &salt);
        assert_ne!(key1, key3);
    }
}
