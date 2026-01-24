//! # Agency Layer
//!
//! The "Hands" of Sovereign Architect - autonomous execution capabilities.
//!
//! ## Components
//!
//! - **Voice Negotiation**: Automated bill negotiation via TTS/STT
//! - **Banking**: Open Banking 2.0 API integration for real-time account access
//! - **Headless**: Ghost Mode via Signal/WhatsApp for approvals

pub mod voice;
pub mod banking;
pub mod headless;

use crate::{Result, SovereignError};
use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use uuid::Uuid;

/// Status of an agency action
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum ActionStatus {
    Pending,
    AwaitingApproval,
    InProgress,
    Completed,
    Failed,
    Cancelled,
}

/// A logged agency action for audit trail
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgencyAction {
    /// Unique action identifier
    pub id: Uuid,

    /// Type of action
    pub action_type: ActionType,

    /// Current status
    pub status: ActionStatus,

    /// When the action was initiated
    pub initiated_at: DateTime<Utc>,

    /// When the action completed (if applicable)
    pub completed_at: Option<DateTime<Utc>>,

    /// Action-specific details
    pub details: ActionDetails,

    /// Outcome description
    pub outcome: Option<String>,

    /// Whether biometric approval was obtained
    pub biometric_approved: bool,
}

/// Types of agency actions
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ActionType {
    VoiceNegotiation,
    FundTransfer,
    BillPayment,
    AccountSync,
    HeadlessApproval,
}

/// Details specific to each action type
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum ActionDetails {
    VoiceNegotiation {
        provider: String,
        account_id: String,
        goal: String,
        call_duration_seconds: Option<u32>,
        transcript: Option<String>,
    },
    FundTransfer {
        from_account: String,
        to_account: String,
        amount: f64,
        currency: String,
        reference: Option<String>,
    },
    BillPayment {
        payee: String,
        amount: f64,
        due_date: chrono::NaiveDate,
    },
    AccountSync {
        institution: String,
        accounts_synced: Vec<String>,
    },
    HeadlessApproval {
        action_ref: Uuid,
        channel: String,
        response: Option<String>,
    },
}

/// Configuration for the Agency layer
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgencyConfig {
    /// Enable voice negotiation capabilities
    pub voice_enabled: bool,

    /// Voice provider (e.g., "elevenlabs", "whisper")
    pub voice_provider: String,

    /// Banking API provider
    pub banking_provider: String,

    /// Headless messaging channel
    pub headless_channel: String,

    /// Require biometric for all money movement
    pub require_biometric_for_transfers: bool,

    /// Maximum auto-transfer amount without explicit approval
    pub auto_transfer_limit: f64,
}

impl Default for AgencyConfig {
    fn default() -> Self {
        Self {
            voice_enabled: true,
            voice_provider: "whisper_elevenlabs".into(),
            banking_provider: "plaid".into(),
            headless_channel: "signal".into(),
            require_biometric_for_transfers: true,
            auto_transfer_limit: 500.0,
        }
    }
}

/// The main Agency controller
pub struct Agency {
    config: AgencyConfig,
    voice: voice::VoiceAgent,
    banking: banking::BankingAgent,
    headless: headless::HeadlessAgent,
}

impl Agency {
    /// Create a new Agency instance
    pub fn new(config: AgencyConfig) -> Result<Self> {
        tracing::info!("Initializing Agency layer");

        let voice = voice::VoiceAgent::new(&config.voice_provider)?;
        let banking = banking::BankingAgent::new(&config.banking_provider)?;
        let headless = headless::HeadlessAgent::new(&config.headless_channel)?;

        Ok(Self {
            config,
            voice,
            banking,
            headless,
        })
    }

    /// Start a voice negotiation
    pub async fn start_negotiation(
        &self,
        provider: &str,
        account_id: &str,
        goal: &str,
    ) -> Result<AgencyAction> {
        if !self.config.voice_enabled {
            return Err(SovereignError::Agency("Voice negotiation is disabled".into()));
        }

        let action = AgencyAction {
            id: Uuid::new_v4(),
            action_type: ActionType::VoiceNegotiation,
            status: ActionStatus::Pending,
            initiated_at: Utc::now(),
            completed_at: None,
            details: ActionDetails::VoiceNegotiation {
                provider: provider.to_string(),
                account_id: account_id.to_string(),
                goal: goal.to_string(),
                call_duration_seconds: None,
                transcript: None,
            },
            outcome: None,
            biometric_approved: false,
        };

        // Initiate the negotiation
        self.voice.initiate_call(provider, account_id, goal).await?;

        Ok(action)
    }

    /// Initiate a fund transfer
    pub async fn transfer_funds(
        &self,
        from_account: &str,
        to_account: &str,
        amount: f64,
        biometric_token: Option<&str>,
    ) -> Result<AgencyAction> {
        // Check if biometric approval is required
        let needs_biometric = self.config.require_biometric_for_transfers
            || amount > self.config.auto_transfer_limit;

        if needs_biometric && biometric_token.is_none() {
            return Err(SovereignError::Agency(
                "Biometric approval required for this transfer".into()
            ));
        }

        let action = AgencyAction {
            id: Uuid::new_v4(),
            action_type: ActionType::FundTransfer,
            status: ActionStatus::InProgress,
            initiated_at: Utc::now(),
            completed_at: None,
            details: ActionDetails::FundTransfer {
                from_account: from_account.to_string(),
                to_account: to_account.to_string(),
                amount,
                currency: "USD".into(),
                reference: None,
            },
            outcome: None,
            biometric_approved: biometric_token.is_some(),
        };

        // Execute the transfer
        self.banking.initiate_transfer(from_account, to_account, amount).await?;

        Ok(action)
    }

    /// Request approval via headless channel
    pub async fn request_approval(
        &self,
        action_id: Uuid,
        message: &str,
    ) -> Result<bool> {
        self.headless.send_approval_request(action_id, message).await
    }

    /// Sync all connected bank accounts
    pub async fn sync_accounts(&self) -> Result<Vec<banking::AccountInfo>> {
        self.banking.sync_all_accounts().await
    }
}
