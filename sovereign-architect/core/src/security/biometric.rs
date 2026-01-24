//! Biometric Authentication Module
//!
//! Provides FaceID/TouchID gatekeeping for Agency actions (money movement, negotiations).

use crate::{Result, SovereignError};
use serde::{Deserialize, Serialize};
use chrono::{DateTime, Duration, Utc};
use uuid::Uuid;

/// Biometric authentication handler
pub struct BiometricAuth {
    /// Token validity duration
    token_validity: Duration,
}

/// A biometric authentication token
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BiometricToken {
    /// Unique token identifier
    pub id: Uuid,

    /// When the token was issued
    pub issued_at: DateTime<Utc>,

    /// When the token expires
    pub expires_at: DateTime<Utc>,

    /// Type of biometric used
    pub biometric_type: BiometricType,

    /// Hash of the authenticated action
    pub action_hash: String,

    /// Whether the token has been used
    pub consumed: bool,
}

/// Type of biometric authentication
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum BiometricType {
    FaceId,
    TouchId,
    Fingerprint,
    DevicePasscode, // Fallback
}

/// Result of a biometric authentication attempt
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BiometricResult {
    pub success: bool,
    pub token: Option<BiometricToken>,
    pub error_message: Option<String>,
    pub attempts_remaining: Option<u8>,
}

impl BiometricAuth {
    /// Create a new biometric auth handler
    pub fn new() -> Self {
        Self {
            token_validity: Duration::minutes(5),
        }
    }

    /// Request biometric authentication
    pub async fn authenticate(&self, action_description: &str) -> Result<BiometricResult> {
        tracing::info!("Requesting biometric authentication for: {}", action_description);

        // In production: Call native biometric API
        // iOS: LAContext.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics)
        // Android: BiometricPrompt

        // For MVP scaffolding, simulate successful authentication
        let action_hash = self.hash_action(action_description);

        let token = BiometricToken {
            id: Uuid::new_v4(),
            issued_at: Utc::now(),
            expires_at: Utc::now() + self.token_validity,
            biometric_type: BiometricType::FaceId,
            action_hash,
            consumed: false,
        };

        Ok(BiometricResult {
            success: true,
            token: Some(token),
            error_message: None,
            attempts_remaining: None,
        })
    }

    /// Check if biometric authentication is available
    pub fn is_available(&self) -> bool {
        // In production: Check device capabilities
        true
    }

    /// Get supported biometric types
    pub fn supported_types(&self) -> Vec<BiometricType> {
        // In production: Query device capabilities
        vec![BiometricType::FaceId, BiometricType::TouchId]
    }

    /// Hash an action description for token binding
    fn hash_action(&self, action: &str) -> String {
        use ring::digest;

        let hash = digest::digest(&digest::SHA256, action.as_bytes());
        hex::encode(hash.as_ref())
    }
}

/// Verify a biometric token
pub async fn verify_token(token: &BiometricToken) -> Result<bool> {
    // Check if token is expired
    if Utc::now() > token.expires_at {
        return Err(SovereignError::Encryption("Biometric token expired".into()));
    }

    // Check if token has been consumed
    if token.consumed {
        return Err(SovereignError::Encryption("Biometric token already used".into()));
    }

    // In production: Verify token signature and binding

    Ok(true)
}

/// Consume a biometric token (marks it as used)
pub fn consume_token(token: &mut BiometricToken) -> Result<()> {
    if token.consumed {
        return Err(SovereignError::Encryption("Token already consumed".into()));
    }

    if Utc::now() > token.expires_at {
        return Err(SovereignError::Encryption("Token expired".into()));
    }

    token.consumed = true;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_authenticate() {
        let auth = BiometricAuth::new();
        let result = auth.authenticate("Transfer $500 to savings").await.unwrap();

        assert!(result.success);
        assert!(result.token.is_some());

        let token = result.token.unwrap();
        assert!(!token.consumed);
        assert!(token.expires_at > Utc::now());
    }

    #[tokio::test]
    async fn test_verify_valid_token() {
        let auth = BiometricAuth::new();
        let result = auth.authenticate("Test action").await.unwrap();
        let token = result.token.unwrap();

        let is_valid = verify_token(&token).await.unwrap();
        assert!(is_valid);
    }

    #[test]
    fn test_consume_token() {
        let mut token = BiometricToken {
            id: Uuid::new_v4(),
            issued_at: Utc::now(),
            expires_at: Utc::now() + Duration::minutes(5),
            biometric_type: BiometricType::FaceId,
            action_hash: "test".to_string(),
            consumed: false,
        };

        consume_token(&mut token).unwrap();
        assert!(token.consumed);

        // Should fail on second consumption
        assert!(consume_token(&mut token).is_err());
    }
}
