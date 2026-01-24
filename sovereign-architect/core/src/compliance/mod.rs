//! # Compliance Module (The Nomad Module)
//!
//! GPS-Based Tax Residency Compliance
//!
//! ## Features
//! - Background location tracking
//! - Global database of tax residency laws (183-day rules, physical presence tests)
//! - Proactive alerts when approaching residency thresholds
//! - Automated generation of 'Presence Logs' for audit defense

use crate::{Result, SovereignError};
use crate::database::Database;
use serde::{Deserialize, Serialize};
use chrono::{NaiveDate, Duration, Utc};
use std::collections::HashMap;

/// Tax residency rules by jurisdiction
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResidencyRule {
    /// Jurisdiction code (ISO 3166-1)
    pub jurisdiction_code: String,

    /// Jurisdiction name
    pub jurisdiction_name: String,

    /// Number of days threshold
    pub day_threshold: u32,

    /// Time period for the threshold (in days, typically 365)
    pub period_days: u32,

    /// Type of presence test
    pub test_type: PresenceTestType,

    /// Additional rules/notes
    pub notes: Option<String>,
}

/// Types of physical presence tests
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum PresenceTestType {
    /// Simple day count (e.g., 183 days)
    SimpleDayCount,

    /// Rolling period (e.g., 183 days in any 12-month period)
    RollingPeriod,

    /// Substantial Presence Test (weighted days like US)
    SubstantialPresence,

    /// Tie-breaker rules apply
    TieBreaker,
}

/// Current compliance status
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComplianceStatus {
    /// Current jurisdiction (based on most recent location)
    pub current_jurisdiction: String,

    /// Days spent in each jurisdiction (current period)
    pub days_by_jurisdiction: HashMap<String, DaysInJurisdiction>,

    /// Active alerts
    pub alerts: Vec<ComplianceAlert>,

    /// Overall status
    pub status: OverallStatus,

    /// Last location update
    pub last_update: chrono::DateTime<Utc>,
}

/// Days spent in a jurisdiction
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DaysInJurisdiction {
    pub jurisdiction_code: String,
    pub jurisdiction_name: String,
    pub days_count: u32,
    pub threshold: u32,
    pub percentage_of_threshold: f64,
    pub days_remaining: i32,
}

/// Compliance alert
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComplianceAlert {
    pub id: uuid::Uuid,
    pub jurisdiction: String,
    pub alert_type: AlertType,
    pub severity: AlertSeverity,
    pub message: String,
    pub days_until_threshold: Option<i32>,
    pub created_at: chrono::DateTime<Utc>,
}

/// Types of compliance alerts
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum AlertType {
    ApproachingThreshold,
    ThresholdReached,
    MultiJurisdictionConflict,
    MissingLocationData,
}

/// Alert severity
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum AlertSeverity {
    Info,
    Warning,
    Critical,
}

/// Overall compliance status
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum OverallStatus {
    Compliant,
    NeedsAttention,
    Critical,
    Unknown,
}

/// A recorded location entry
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocationEntry {
    pub date: NaiveDate,
    pub jurisdiction_code: String,
    pub latitude: f64,
    pub longitude: f64,
    pub accuracy_meters: f32,
    pub source: LocationSource,
}

/// Source of location data
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum LocationSource {
    Gps,
    Network,
    Manual,
    Inferred, // From transactions, etc.
}

/// A presence log for audit defense
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PresenceLog {
    pub jurisdiction: String,
    pub period_start: NaiveDate,
    pub period_end: NaiveDate,
    pub total_days: u32,
    pub entries: Vec<PresenceLogEntry>,
    pub generated_at: chrono::DateTime<Utc>,
    pub verification_hash: String,
}

/// Single entry in a presence log
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PresenceLogEntry {
    pub date: NaiveDate,
    pub jurisdiction_code: String,
    pub evidence_type: EvidenceType,
    pub notes: Option<String>,
}

/// Type of evidence for presence
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum EvidenceType {
    GpsLocation,
    Transaction,
    FlightRecord,
    HotelBooking,
    Manual,
}

/// Check current residency status
pub async fn check_residency_status(db: &Database) -> Result<ComplianceStatus> {
    tracing::info!("Checking residency compliance status");

    // Get location history
    let locations = db.get_location_history(365).await?;

    // Get residency rules
    let rules = get_residency_rules();

    // Calculate days by jurisdiction
    let days_by_jurisdiction = calculate_days_by_jurisdiction(&locations, &rules);

    // Generate alerts
    let alerts = generate_alerts(&days_by_jurisdiction, &rules);

    // Determine overall status
    let status = determine_overall_status(&alerts);

    // Get current jurisdiction
    let current_jurisdiction = locations
        .first()
        .map(|l| l.jurisdiction_code.clone())
        .unwrap_or_else(|| "UNKNOWN".into());

    Ok(ComplianceStatus {
        current_jurisdiction,
        days_by_jurisdiction,
        alerts,
        status,
        last_update: Utc::now(),
    })
}

/// Generate a presence log for audit defense
pub async fn generate_presence_log(
    db: &Database,
    jurisdiction: &str,
    start_date: NaiveDate,
    end_date: NaiveDate,
) -> Result<PresenceLog> {
    tracing::info!(
        "Generating presence log for {} from {} to {}",
        jurisdiction, start_date, end_date
    );

    let locations = db.get_location_history_range(start_date, end_date).await?;

    let entries: Vec<PresenceLogEntry> = locations
        .iter()
        .filter(|l| l.jurisdiction_code == jurisdiction)
        .map(|l| PresenceLogEntry {
            date: l.date,
            jurisdiction_code: l.jurisdiction_code.clone(),
            evidence_type: match l.source {
                LocationSource::Gps => EvidenceType::GpsLocation,
                LocationSource::Manual => EvidenceType::Manual,
                _ => EvidenceType::GpsLocation,
            },
            notes: None,
        })
        .collect();

    let total_days = entries.len() as u32;

    // Calculate verification hash
    let verification_hash = calculate_log_hash(&entries);

    Ok(PresenceLog {
        jurisdiction: jurisdiction.to_string(),
        period_start: start_date,
        period_end: end_date,
        total_days,
        entries,
        generated_at: Utc::now(),
        verification_hash,
    })
}

/// Get global residency rules database
fn get_residency_rules() -> HashMap<String, ResidencyRule> {
    let mut rules = HashMap::new();

    // United States - Substantial Presence Test
    rules.insert("US".into(), ResidencyRule {
        jurisdiction_code: "US".into(),
        jurisdiction_name: "United States".into(),
        day_threshold: 183,
        period_days: 365,
        test_type: PresenceTestType::SubstantialPresence,
        notes: Some("Uses weighted day calculation: current year + 1/3 prior year + 1/6 second prior year".into()),
    });

    // United Kingdom
    rules.insert("GB".into(), ResidencyRule {
        jurisdiction_code: "GB".into(),
        jurisdiction_name: "United Kingdom".into(),
        day_threshold: 183,
        period_days: 365,
        test_type: PresenceTestType::SimpleDayCount,
        notes: Some("Statutory Residence Test applies".into()),
    });

    // European Union common (simplified)
    for (code, name) in [
        ("DE", "Germany"), ("FR", "France"), ("ES", "Spain"),
        ("IT", "Italy"), ("PT", "Portugal"), ("NL", "Netherlands"),
    ] {
        rules.insert(code.into(), ResidencyRule {
            jurisdiction_code: code.into(),
            jurisdiction_name: name.into(),
            day_threshold: 183,
            period_days: 365,
            test_type: PresenceTestType::SimpleDayCount,
            notes: None,
        });
    }

    // United Arab Emirates
    rules.insert("AE".into(), ResidencyRule {
        jurisdiction_code: "AE".into(),
        jurisdiction_name: "United Arab Emirates".into(),
        day_threshold: 183,
        period_days: 365,
        test_type: PresenceTestType::SimpleDayCount,
        notes: Some("No personal income tax".into()),
    });

    // Singapore
    rules.insert("SG".into(), ResidencyRule {
        jurisdiction_code: "SG".into(),
        jurisdiction_name: "Singapore".into(),
        day_threshold: 183,
        period_days: 365,
        test_type: PresenceTestType::SimpleDayCount,
        notes: None,
    });

    rules
}

/// Calculate days spent in each jurisdiction
fn calculate_days_by_jurisdiction(
    locations: &[LocationEntry],
    rules: &HashMap<String, ResidencyRule>,
) -> HashMap<String, DaysInJurisdiction> {
    let mut days_map: HashMap<String, u32> = HashMap::new();

    // Count days by jurisdiction
    for location in locations {
        *days_map.entry(location.jurisdiction_code.clone()).or_insert(0) += 1;
    }

    // Convert to DaysInJurisdiction
    days_map
        .into_iter()
        .map(|(code, days)| {
            let rule = rules.get(&code);
            let threshold = rule.map(|r| r.day_threshold).unwrap_or(183);
            let name = rule.map(|r| r.jurisdiction_name.clone()).unwrap_or(code.clone());

            let percentage = (days as f64 / threshold as f64) * 100.0;
            let remaining = threshold as i32 - days as i32;

            (code.clone(), DaysInJurisdiction {
                jurisdiction_code: code,
                jurisdiction_name: name,
                days_count: days,
                threshold,
                percentage_of_threshold: percentage,
                days_remaining: remaining,
            })
        })
        .collect()
}

/// Generate compliance alerts
fn generate_alerts(
    days: &HashMap<String, DaysInJurisdiction>,
    _rules: &HashMap<String, ResidencyRule>,
) -> Vec<ComplianceAlert> {
    let mut alerts = Vec::new();

    for (_, jurisdiction_days) in days {
        let percentage = jurisdiction_days.percentage_of_threshold;

        if percentage >= 100.0 {
            alerts.push(ComplianceAlert {
                id: uuid::Uuid::new_v4(),
                jurisdiction: jurisdiction_days.jurisdiction_name.clone(),
                alert_type: AlertType::ThresholdReached,
                severity: AlertSeverity::Critical,
                message: format!(
                    "Tax residency threshold REACHED in {}. {} days of {} threshold.",
                    jurisdiction_days.jurisdiction_name,
                    jurisdiction_days.days_count,
                    jurisdiction_days.threshold
                ),
                days_until_threshold: Some(0),
                created_at: Utc::now(),
            });
        } else if percentage >= 80.0 {
            alerts.push(ComplianceAlert {
                id: uuid::Uuid::new_v4(),
                jurisdiction: jurisdiction_days.jurisdiction_name.clone(),
                alert_type: AlertType::ApproachingThreshold,
                severity: AlertSeverity::Warning,
                message: format!(
                    "Approaching tax residency threshold in {}. {} days remaining.",
                    jurisdiction_days.jurisdiction_name,
                    jurisdiction_days.days_remaining
                ),
                days_until_threshold: Some(jurisdiction_days.days_remaining),
                created_at: Utc::now(),
            });
        } else if percentage >= 60.0 {
            alerts.push(ComplianceAlert {
                id: uuid::Uuid::new_v4(),
                jurisdiction: jurisdiction_days.jurisdiction_name.clone(),
                alert_type: AlertType::ApproachingThreshold,
                severity: AlertSeverity::Info,
                message: format!(
                    "Monitor time in {}. {:.0}% of threshold reached ({} days remaining).",
                    jurisdiction_days.jurisdiction_name,
                    percentage,
                    jurisdiction_days.days_remaining
                ),
                days_until_threshold: Some(jurisdiction_days.days_remaining),
                created_at: Utc::now(),
            });
        }
    }

    // Sort by severity
    alerts.sort_by(|a, b| {
        let severity_order = |s: &AlertSeverity| match s {
            AlertSeverity::Critical => 0,
            AlertSeverity::Warning => 1,
            AlertSeverity::Info => 2,
        };
        severity_order(&a.severity).cmp(&severity_order(&b.severity))
    });

    alerts
}

/// Determine overall compliance status
fn determine_overall_status(alerts: &[ComplianceAlert]) -> OverallStatus {
    if alerts.iter().any(|a| a.severity == AlertSeverity::Critical) {
        OverallStatus::Critical
    } else if alerts.iter().any(|a| a.severity == AlertSeverity::Warning) {
        OverallStatus::NeedsAttention
    } else if alerts.is_empty() {
        OverallStatus::Compliant
    } else {
        OverallStatus::Compliant
    }
}

/// Calculate hash for presence log verification
fn calculate_log_hash(entries: &[PresenceLogEntry]) -> String {
    use ring::digest;

    let data: String = entries
        .iter()
        .map(|e| format!("{}:{}", e.date, e.jurisdiction_code))
        .collect::<Vec<_>>()
        .join("|");

    let hash = digest::digest(&digest::SHA256, data.as_bytes());
    hex::encode(hash.as_ref())
}
