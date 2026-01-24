//! Immutable Audit Trail
//!
//! Logs every action the agent takes for compliance and transparency.
//! - Who it called
//! - What it said
//! - What it moved

use crate::{Result, SovereignError};
use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use uuid::Uuid;
use std::path::PathBuf;
use tokio::sync::RwLock;

/// Audit log manager
pub struct AuditLog {
    /// Path to audit log storage
    log_path: PathBuf,

    /// In-memory buffer for recent entries
    buffer: RwLock<Vec<AuditEntry>>,

    /// Maximum buffer size before flush
    buffer_max: usize,
}

/// A single audit log entry
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditEntry {
    /// Unique entry identifier
    pub id: Uuid,

    /// Timestamp of the action
    pub timestamp: DateTime<Utc>,

    /// Type of action performed
    pub action: AuditAction,

    /// Actor (system component) that performed the action
    pub actor: String,

    /// Target of the action (if applicable)
    pub target: Option<String>,

    /// Additional metadata
    pub metadata: serde_json::Value,

    /// Hash of previous entry (for chain integrity)
    pub previous_hash: String,

    /// Hash of this entry
    pub entry_hash: String,
}

/// Types of auditable actions
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AuditAction {
    // Voice Actions
    VoiceCallInitiated {
        provider: String,
        phone_number_hash: String,
    },
    VoiceCallCompleted {
        duration_seconds: u32,
        outcome: String,
    },
    VoiceTranscript {
        call_id: Uuid,
        speaker: String,
        text: String,
    },

    // Financial Actions
    TransferInitiated {
        from_account_hash: String,
        to_account_hash: String,
        amount: f64,
        currency: String,
    },
    TransferCompleted {
        transfer_id: Uuid,
        confirmation: String,
    },
    TransferFailed {
        transfer_id: Uuid,
        reason: String,
    },

    // Account Actions
    AccountLinked {
        institution_hash: String,
        account_count: u32,
    },
    AccountUnlinked {
        institution_hash: String,
    },
    AccountSynced {
        account_hash: String,
        transaction_count: u32,
    },

    // AI Actions
    OracleQuery {
        query_hash: String,
        response_summary: String,
    },
    SimulationRun {
        iterations: u32,
        probability_of_ruin: f64,
        alert_status: String,
    },
    RecommendationGenerated {
        recommendation_type: String,
        priority: u8,
    },

    // Security Actions
    BiometricAuthentication {
        biometric_type: String,
        success: bool,
    },
    DataAccess {
        data_type: String,
        classification: String,
    },
    DataExport {
        export_type: String,
        record_count: u32,
    },

    // Compliance Actions
    ResidencyCheck {
        days_in_jurisdiction: u32,
        threshold_percentage: f64,
    },
    PresenceLogGenerated {
        jurisdiction: String,
        date_range: String,
    },

    // System Actions
    SystemStartup,
    SystemShutdown,
    ConfigurationChange {
        setting: String,
        old_value_hash: String,
        new_value_hash: String,
    },
}

impl AuditLog {
    /// Create a new audit log
    pub fn new() -> Result<Self> {
        let log_path = PathBuf::from(
            shellexpand::tilde("~/.sovereign-architect/audit").to_string()
        );

        // Ensure directory exists
        std::fs::create_dir_all(&log_path)?;

        Ok(Self {
            log_path,
            buffer: RwLock::new(Vec::new()),
            buffer_max: 100,
        })
    }

    /// Log an action
    pub async fn log(&self, action: AuditAction) -> Result<Uuid> {
        let mut buffer = self.buffer.write().await;

        // Get previous hash for chain integrity
        let previous_hash = buffer
            .last()
            .map(|e| e.entry_hash.clone())
            .unwrap_or_else(|| "genesis".to_string());

        // Create entry
        let id = Uuid::new_v4();
        let timestamp = Utc::now();

        let entry = AuditEntry {
            id,
            timestamp,
            action: action.clone(),
            actor: self.get_actor(&action),
            target: self.get_target(&action),
            metadata: serde_json::json!({}),
            previous_hash: previous_hash.clone(),
            entry_hash: String::new(), // Will be set below
        };

        // Calculate entry hash
        let entry_hash = self.calculate_hash(&entry);
        let mut entry = entry;
        entry.entry_hash = entry_hash;

        tracing::debug!("Audit log: {:?} -> {}", entry.action, entry.id);

        buffer.push(entry);

        // Flush if buffer is full
        if buffer.len() >= self.buffer_max {
            self.flush_buffer(&mut buffer).await?;
        }

        Ok(id)
    }

    /// Get audit entries for a time range
    pub async fn get_entries(
        &self,
        start: DateTime<Utc>,
        end: DateTime<Utc>,
    ) -> Result<Vec<AuditEntry>> {
        let buffer = self.buffer.read().await;

        let entries: Vec<AuditEntry> = buffer
            .iter()
            .filter(|e| e.timestamp >= start && e.timestamp <= end)
            .cloned()
            .collect();

        // In production: Also load from persistent storage

        Ok(entries)
    }

    /// Verify chain integrity
    pub async fn verify_integrity(&self) -> Result<bool> {
        let buffer = self.buffer.read().await;

        for (i, entry) in buffer.iter().enumerate() {
            // Skip genesis entry
            if i == 0 {
                continue;
            }

            // Verify previous hash matches
            if entry.previous_hash != buffer[i - 1].entry_hash {
                tracing::error!(
                    "Audit log integrity violation at entry {}",
                    entry.id
                );
                return Ok(false);
            }

            // Verify entry hash
            let calculated_hash = self.calculate_hash(entry);
            if calculated_hash != entry.entry_hash {
                tracing::error!(
                    "Audit log hash mismatch at entry {}",
                    entry.id
                );
                return Ok(false);
            }
        }

        Ok(true)
    }

    /// Export audit log (for compliance/reporting)
    pub async fn export(&self, format: ExportFormat) -> Result<Vec<u8>> {
        let buffer = self.buffer.read().await;

        match format {
            ExportFormat::Json => {
                let json = serde_json::to_vec_pretty(&*buffer)
                    .map_err(|e| SovereignError::Io(std::io::Error::other(e)))?;
                Ok(json)
            }
            ExportFormat::Csv => {
                // Simplified CSV export
                let mut csv = String::from("id,timestamp,actor,action_type,target\n");
                for entry in buffer.iter() {
                    csv.push_str(&format!(
                        "{},{},{},{:?},{}\n",
                        entry.id,
                        entry.timestamp,
                        entry.actor,
                        std::mem::discriminant(&entry.action),
                        entry.target.as_deref().unwrap_or("")
                    ));
                }
                Ok(csv.into_bytes())
            }
        }
    }

    /// Flush buffer to persistent storage
    async fn flush_buffer(&self, buffer: &mut Vec<AuditEntry>) -> Result<()> {
        if buffer.is_empty() {
            return Ok(());
        }

        // Generate filename based on timestamp
        let filename = format!(
            "audit_{}.json",
            Utc::now().format("%Y%m%d_%H%M%S")
        );
        let path = self.log_path.join(filename);

        // Serialize and write
        let json = serde_json::to_vec_pretty(&*buffer)
            .map_err(|e| SovereignError::Io(std::io::Error::other(e)))?;

        tokio::fs::write(&path, json).await?;

        tracing::info!("Flushed {} audit entries to {:?}", buffer.len(), path);

        // Keep last entry for chain continuity
        let last = buffer.pop();
        buffer.clear();
        if let Some(entry) = last {
            buffer.push(entry);
        }

        Ok(())
    }

    /// Calculate hash for an entry
    fn calculate_hash(&self, entry: &AuditEntry) -> String {
        use ring::digest;

        let data = format!(
            "{}:{}:{}:{:?}:{}",
            entry.id,
            entry.timestamp,
            entry.actor,
            entry.action,
            entry.previous_hash
        );

        let hash = digest::digest(&digest::SHA256, data.as_bytes());
        hex::encode(hash.as_ref())
    }

    /// Get actor name from action
    fn get_actor(&self, action: &AuditAction) -> String {
        match action {
            AuditAction::VoiceCallInitiated { .. } |
            AuditAction::VoiceCallCompleted { .. } |
            AuditAction::VoiceTranscript { .. } => "voice_agent".into(),

            AuditAction::TransferInitiated { .. } |
            AuditAction::TransferCompleted { .. } |
            AuditAction::TransferFailed { .. } => "banking_agent".into(),

            AuditAction::OracleQuery { .. } |
            AuditAction::SimulationRun { .. } |
            AuditAction::RecommendationGenerated { .. } => "ai_engine".into(),

            AuditAction::BiometricAuthentication { .. } |
            AuditAction::DataAccess { .. } |
            AuditAction::DataExport { .. } => "security".into(),

            AuditAction::ResidencyCheck { .. } |
            AuditAction::PresenceLogGenerated { .. } => "compliance".into(),

            _ => "system".into(),
        }
    }

    /// Get target from action
    fn get_target(&self, action: &AuditAction) -> Option<String> {
        match action {
            AuditAction::VoiceCallInitiated { provider, .. } => Some(provider.clone()),
            AuditAction::TransferInitiated { to_account_hash, .. } => Some(to_account_hash.clone()),
            AuditAction::AccountLinked { institution_hash, .. } => Some(institution_hash.clone()),
            AuditAction::PresenceLogGenerated { jurisdiction, .. } => Some(jurisdiction.clone()),
            _ => None,
        }
    }
}

/// Export format for audit log
#[derive(Debug, Clone)]
pub enum ExportFormat {
    Json,
    Csv,
}
