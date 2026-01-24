//! Headless Execution (Ghost Mode)
//!
//! Allows the agent to operate via Signal/WhatsApp for quick approvals
//! and status updates without opening the main UI.
//!
//! Uses the Signal Protocol for end-to-end encrypted communication.

use crate::{Result, SovereignError};
use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use uuid::Uuid;

/// Headless agent for Ghost Mode operations
pub struct HeadlessAgent {
    channel: String,
    // In production: Signal/WhatsApp client
    // signal_client: SignalClient,
}

/// A message in the headless channel
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HeadlessMessage {
    pub id: Uuid,
    pub direction: MessageDirection,
    pub content: MessageContent,
    pub timestamp: DateTime<Utc>,
    pub delivered: bool,
    pub read: bool,
}

/// Direction of the message
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum MessageDirection {
    Outgoing, // From agent to user
    Incoming, // From user to agent
}

/// Content of a headless message
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum MessageContent {
    Text { body: String },
    ApprovalRequest {
        action_id: Uuid,
        description: String,
        amount: Option<f64>,
        requires_response: bool,
    },
    ApprovalResponse {
        action_id: Uuid,
        approved: bool,
        response_text: Option<String>,
    },
    StatusUpdate {
        category: String,
        title: String,
        body: String,
    },
    Alert {
        severity: AlertSeverity,
        title: String,
        body: String,
        action_required: bool,
    },
    QuickAction {
        action_type: String,
        options: Vec<String>,
    },
}

/// Severity of an alert
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum AlertSeverity {
    Info,
    Warning,
    Amber,
    Critical,
}

/// Parsed user response from headless channel
#[derive(Debug, Clone)]
pub struct ParsedResponse {
    pub intent: ResponseIntent,
    pub original_text: String,
    pub confidence: f64,
}

/// Interpreted intent from user response
#[derive(Debug, Clone, PartialEq)]
pub enum ResponseIntent {
    Approve,
    Deny,
    AskForDetails,
    Snooze,
    Cancel,
    Unclear,
}

impl HeadlessAgent {
    /// Create a new headless agent
    pub fn new(channel: &str) -> Result<Self> {
        tracing::info!("Initializing Headless Agent with channel: {}", channel);

        // In production: Initialize Signal client with stored credentials
        // let signal_client = SignalClient::new(device_id, identity_key)?;

        Ok(Self {
            channel: channel.to_string(),
        })
    }

    /// Send an approval request to the user
    pub async fn send_approval_request(
        &self,
        action_id: Uuid,
        description: &str,
    ) -> Result<bool> {
        tracing::info!("Sending approval request for action {}", action_id);

        let message = HeadlessMessage {
            id: Uuid::new_v4(),
            direction: MessageDirection::Outgoing,
            content: MessageContent::ApprovalRequest {
                action_id,
                description: description.to_string(),
                amount: None,
                requires_response: true,
            },
            timestamp: Utc::now(),
            delivered: false,
            read: false,
        };

        self.send_message(&message).await?;

        // In production: Wait for response with timeout
        // let response = self.wait_for_response(action_id, timeout).await?;

        Ok(false) // Placeholder
    }

    /// Send a status update to the user
    pub async fn send_status_update(
        &self,
        category: &str,
        title: &str,
        body: &str,
    ) -> Result<()> {
        let message = HeadlessMessage {
            id: Uuid::new_v4(),
            direction: MessageDirection::Outgoing,
            content: MessageContent::StatusUpdate {
                category: category.to_string(),
                title: title.to_string(),
                body: body.to_string(),
            },
            timestamp: Utc::now(),
            delivered: false,
            read: false,
        };

        self.send_message(&message).await
    }

    /// Send an alert to the user
    pub async fn send_alert(
        &self,
        severity: AlertSeverity,
        title: &str,
        body: &str,
        action_required: bool,
    ) -> Result<()> {
        let message = HeadlessMessage {
            id: Uuid::new_v4(),
            direction: MessageDirection::Outgoing,
            content: MessageContent::Alert {
                severity,
                title: title.to_string(),
                body: body.to_string(),
                action_required,
            },
            timestamp: Utc::now(),
            delivered: false,
            read: false,
        };

        self.send_message(&message).await
    }

    /// Send a message through the headless channel
    async fn send_message(&self, message: &HeadlessMessage) -> Result<()> {
        tracing::debug!("Sending headless message: {:?}", message.id);

        // In production:
        // 1. Serialize message
        // 2. Encrypt with Signal Protocol
        // 3. Send via Signal/WhatsApp API

        Ok(())
    }

    /// Parse an incoming user response
    pub fn parse_response(&self, text: &str) -> ParsedResponse {
        let lower = text.to_lowercase().trim().to_string();

        let (intent, confidence) = if lower == "yes" || lower == "approve" || lower == "ok" || lower == "y" {
            (ResponseIntent::Approve, 0.95)
        } else if lower == "no" || lower == "deny" || lower == "reject" || lower == "n" {
            (ResponseIntent::Deny, 0.95)
        } else if lower.contains("more info") || lower.contains("details") || lower == "?" {
            (ResponseIntent::AskForDetails, 0.85)
        } else if lower.contains("later") || lower.contains("snooze") || lower.contains("remind") {
            (ResponseIntent::Snooze, 0.80)
        } else if lower == "cancel" || lower == "stop" {
            (ResponseIntent::Cancel, 0.90)
        } else {
            (ResponseIntent::Unclear, 0.50)
        };

        ParsedResponse {
            intent,
            original_text: text.to_string(),
            confidence,
        }
    }

    /// Format a message for display
    pub fn format_approval_message(
        &self,
        action_type: &str,
        description: &str,
        amount: Option<f64>,
    ) -> String {
        let amount_str = amount
            .map(|a| format!("\nAmount: ${:.2}", a))
            .unwrap_or_default();

        format!(
            "Sovereign Architect Request\n\
             Action: {}\n\
             {}{}\n\n\
             Reply YES to approve or NO to deny.",
            action_type, description, amount_str
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_response() {
        let agent = HeadlessAgent::new("signal").unwrap();

        assert_eq!(agent.parse_response("yes").intent, ResponseIntent::Approve);
        assert_eq!(agent.parse_response("NO").intent, ResponseIntent::Deny);
        assert_eq!(agent.parse_response("more info please").intent, ResponseIntent::AskForDetails);
        assert_eq!(agent.parse_response("remind me later").intent, ResponseIntent::Snooze);
    }
}
