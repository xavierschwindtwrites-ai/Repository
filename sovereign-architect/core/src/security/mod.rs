//! # Security Module
//!
//! Comprehensive security infrastructure for Sovereign Architect.
//!
//! ## Features
//! - AES-256-GCM encryption for all local data at rest
//! - Biometric (FaceID/TouchID) gatekeeping for Agency actions
//! - Immutable audit trail of all agent actions
//!
//! ## Compliance
//! - EU AI Act transparency requirements
//! - GDPR Right to be Forgotten / Local-only processing

mod encryption;
mod biometric;
mod audit;

pub use encryption::{Encryption, EncryptedData};
pub use biometric::{BiometricAuth, BiometricToken};
pub use audit::{AuditLog, AuditEntry, AuditAction};

use crate::{Result, SovereignError};
use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use uuid::Uuid;

/// Security context for the application
pub struct SecurityContext {
    encryption: Encryption,
    audit_log: AuditLog,
}

impl SecurityContext {
    /// Create a new security context
    pub fn new() -> Result<Self> {
        tracing::info!("Initializing security context");

        let encryption = Encryption::new()?;
        let audit_log = AuditLog::new()?;

        Ok(Self {
            encryption,
            audit_log,
        })
    }

    /// Get encryption interface
    pub fn encryption(&self) -> &Encryption {
        &self.encryption
    }

    /// Get audit log interface
    pub fn audit_log(&self) -> &AuditLog {
        &self.audit_log
    }

    /// Log an action to the immutable audit trail
    pub async fn log_action(&self, action: AuditAction) -> Result<Uuid> {
        self.audit_log.log(action).await
    }

    /// Verify biometric approval for sensitive actions
    pub async fn verify_biometric(&self, token: &BiometricToken) -> Result<bool> {
        biometric::verify_token(token).await
    }
}

/// Security configuration
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityConfig {
    /// Require biometric for all fund movements
    pub require_biometric_transfers: bool,

    /// Require biometric for voice negotiations
    pub require_biometric_negotiations: bool,

    /// Auto-lock timeout in seconds
    pub auto_lock_timeout_secs: u32,

    /// Enable audit log encryption
    pub encrypt_audit_log: bool,

    /// Audit log retention days (0 = forever)
    pub audit_retention_days: u32,
}

impl Default for SecurityConfig {
    fn default() -> Self {
        Self {
            require_biometric_transfers: true,
            require_biometric_negotiations: true,
            auto_lock_timeout_secs: 300,
            encrypt_audit_log: true,
            audit_retention_days: 0, // Keep forever by default
        }
    }
}

/// Data classification levels
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum DataClassification {
    /// Public data - no encryption needed
    Public,

    /// Internal data - encrypted at rest
    Internal,

    /// Sensitive data - encrypted + biometric access
    Sensitive,

    /// Critical data - encrypted + biometric + audit
    Critical,
}

/// Security event for monitoring
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityEvent {
    pub id: Uuid,
    pub timestamp: DateTime<Utc>,
    pub event_type: SecurityEventType,
    pub details: String,
    pub severity: EventSeverity,
}

/// Types of security events
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SecurityEventType {
    BiometricSuccess,
    BiometricFailure,
    EncryptionKeyRotation,
    AuditLogAccess,
    SuspiciousActivity,
    DataExport,
    DataDeletion,
}

/// Severity of security events
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum EventSeverity {
    Info,
    Warning,
    Critical,
}
