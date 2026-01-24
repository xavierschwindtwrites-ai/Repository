//! # Sovereign Architect Core
//!
//! The Rust-based core engine for the Sovereign Architect financial command center.
//! Provides high-performance local processing, LLM orchestration, and agentic capabilities.
//!
//! ## Architecture
//!
//! - **AI Engine**: Local LLM inference and RAG pipeline
//! - **Agency**: Autonomous financial operations (voice negotiation, banking)
//! - **Moat Simulator**: Monte Carlo stress testing
//! - **Compliance**: GPS-based tax residency and audit trail
//! - **Security**: AES-256-GCM encryption and biometric gating

pub mod ai_engine;
pub mod agency;
pub mod moat_simulator;
pub mod compliance;
pub mod security;
pub mod database;

use thiserror::Error;

/// Core error types for Sovereign Architect
#[derive(Error, Debug)]
pub enum SovereignError {
    #[error("AI Engine error: {0}")]
    AiEngine(String),

    #[error("Agency error: {0}")]
    Agency(String),

    #[error("Database error: {0}")]
    Database(#[from] sqlx::Error),

    #[error("Encryption error: {0}")]
    Encryption(String),

    #[error("Configuration error: {0}")]
    Config(String),

    #[error("Simulation error: {0}")]
    Simulation(String),

    #[error("Compliance error: {0}")]
    Compliance(String),

    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
}

pub type Result<T> = std::result::Result<T, SovereignError>;

/// Core configuration for Sovereign Architect
#[derive(Debug, Clone, serde::Deserialize, serde::Serialize)]
pub struct SovereignConfig {
    /// Path to local database
    pub db_path: String,

    /// Path to vector database for RAG
    pub vector_db_path: String,

    /// Path to primary LLM model (70B+ quantized)
    pub primary_model_path: String,

    /// Path to secondary LLM model (8B fast inference)
    pub secondary_model_path: String,

    /// Monte Carlo simulation interval (hours)
    pub simulation_interval_hours: u32,

    /// Probability of ruin threshold (0.0 - 1.0)
    pub ruin_threshold: f64,

    /// Minimum runway months before amber alert
    pub min_runway_months: u32,
}

impl Default for SovereignConfig {
    fn default() -> Self {
        Self {
            db_path: "~/.sovereign-architect/data/sovereign.db".into(),
            vector_db_path: "~/.sovereign-architect/data/vectors".into(),
            primary_model_path: "~/.sovereign-architect/models/llama-4-70b-q4.gguf".into(),
            secondary_model_path: "~/.sovereign-architect/models/llama-4-8b-q8.gguf".into(),
            simulation_interval_hours: 24,
            ruin_threshold: 0.05,
            min_runway_months: 12,
        }
    }
}

/// Initialize the Sovereign Architect runtime
pub async fn initialize(config: SovereignConfig) -> Result<SovereignRuntime> {
    tracing::info!("Initializing Sovereign Architect runtime");

    // Initialize database
    let db = database::Database::new(&config.db_path).await?;

    // Initialize AI engine
    let ai = ai_engine::AiEngine::new(
        &config.primary_model_path,
        &config.secondary_model_path,
        &config.vector_db_path,
    )?;

    // Initialize security context
    let security = security::SecurityContext::new()?;

    Ok(SovereignRuntime {
        config,
        db,
        ai,
        security,
    })
}

/// The main runtime container for Sovereign Architect
pub struct SovereignRuntime {
    pub config: SovereignConfig,
    pub db: database::Database,
    pub ai: ai_engine::AiEngine,
    pub security: security::SecurityContext,
}

impl SovereignRuntime {
    /// Run the Moat Simulator
    pub async fn run_simulation(&self) -> Result<moat_simulator::SimulationResult> {
        moat_simulator::run_monte_carlo(&self.db, &self.config).await
    }

    /// Process a natural language query through the What-If Oracle
    pub async fn query_oracle(&self, query: &str) -> Result<ai_engine::OracleResponse> {
        self.ai.process_whatif_query(query, &self.db).await
    }

    /// Check compliance status
    pub async fn check_compliance(&self) -> Result<compliance::ComplianceStatus> {
        compliance::check_residency_status(&self.db).await
    }
}
