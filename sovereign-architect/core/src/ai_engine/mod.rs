//! # AI Engine Module
//!
//! Local-first AI processing with zero-cloud inference for financial data.
//!
//! ## Components
//!
//! - **Primary Model**: 70B+ parameter model for complex reasoning and What-If simulations
//! - **Secondary Model**: 8B model for real-time categorization and intent parsing
//! - **RAG Pipeline**: Local vector database for context retrieval

mod llm;
mod rag;
mod embeddings;
mod prompts;

pub use llm::{LlmEngine, ModelConfig, InferenceOptions};
pub use rag::{RagPipeline, RetrievedContext};
pub use embeddings::EmbeddingModel;

use crate::{Result, SovereignError};
use crate::database::Database;
use serde::{Deserialize, Serialize};

/// The primary AI engine orchestrator
pub struct AiEngine {
    /// Primary model for complex reasoning (70B+)
    primary: LlmEngine,

    /// Secondary model for fast inference (8B)
    secondary: LlmEngine,

    /// RAG pipeline for context retrieval
    rag: RagPipeline,
}

impl AiEngine {
    /// Create a new AI engine with the specified model paths
    pub fn new(
        primary_model_path: &str,
        secondary_model_path: &str,
        vector_db_path: &str,
    ) -> Result<Self> {
        tracing::info!("Initializing AI Engine...");

        let primary = LlmEngine::load(primary_model_path, ModelConfig::primary())?;
        let secondary = LlmEngine::load(secondary_model_path, ModelConfig::secondary())?;
        let rag = RagPipeline::new(vector_db_path)?;

        tracing::info!("AI Engine initialized successfully");
        Ok(Self { primary, secondary, rag })
    }

    /// Process a What-If Oracle query
    pub async fn process_whatif_query(
        &self,
        query: &str,
        db: &Database,
    ) -> Result<OracleResponse> {
        tracing::debug!("Processing What-If query: {}", query);

        // Retrieve relevant financial context via RAG
        let context = self.rag.retrieve(query, 10).await?;

        // Get current financial snapshot from database
        let financial_state = db.get_financial_snapshot().await?;

        // Build the prompt with context
        let prompt = prompts::build_whatif_prompt(query, &context, &financial_state);

        // Run inference with the primary model
        let options = InferenceOptions {
            max_tokens: 4096,
            temperature: 0.7,
            top_p: 0.95,
            ..Default::default()
        };

        let response_text = self.primary.generate(&prompt, options).await?;

        // Parse structured response
        let response = parse_oracle_response(&response_text)?;

        Ok(response)
    }

    /// Categorize a transaction using the fast secondary model
    pub async fn categorize_transaction(
        &self,
        description: &str,
        amount: f64,
    ) -> Result<TransactionCategory> {
        let prompt = prompts::build_categorization_prompt(description, amount);

        let options = InferenceOptions {
            max_tokens: 64,
            temperature: 0.1,
            ..Default::default()
        };

        let response = self.secondary.generate(&prompt, options).await?;
        parse_category(&response)
    }

    /// Parse user intent for UI interactions
    pub async fn parse_intent(&self, input: &str) -> Result<UserIntent> {
        let prompt = prompts::build_intent_prompt(input);

        let options = InferenceOptions {
            max_tokens: 128,
            temperature: 0.1,
            ..Default::default()
        };

        let response = self.secondary.generate(&prompt, options).await?;
        parse_intent(&response)
    }

    /// Add document to RAG knowledge base
    pub async fn ingest_document(&self, content: &str, metadata: DocumentMetadata) -> Result<()> {
        self.rag.ingest(content, metadata).await
    }
}

/// Response from the What-If Oracle
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OracleResponse {
    /// The query that was asked
    pub query: String,

    /// Primary recommendation
    pub recommendation: String,

    /// Confidence score (0.0 - 1.0)
    pub confidence: f64,

    /// Path A projection (e.g., "Buy the Porsche")
    pub path_a: ProjectionPath,

    /// Path B projection (e.g., "Invest in S&P 500")
    pub path_b: ProjectionPath,

    /// Key decision factors
    pub factors: Vec<DecisionFactor>,

    /// Heatmap of regret (years where cash flow becomes tight)
    pub regret_heatmap: Vec<RegretYear>,
}

/// A projected financial path over time
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectionPath {
    /// Description of this path
    pub description: String,

    /// Year-by-year projections
    pub projections: Vec<YearProjection>,

    /// Final net worth at end of projection
    pub final_net_worth: f64,

    /// Risk score (0.0 - 1.0)
    pub risk_score: f64,
}

/// Financial projection for a single year
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct YearProjection {
    pub year: i32,
    pub net_worth: f64,
    pub liquidity: f64,
    pub tax_liability: f64,
    pub cash_flow: f64,
}

/// A factor influencing the decision
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DecisionFactor {
    pub name: String,
    pub impact: String,
    pub weight: f64,
}

/// A year in the regret heatmap
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RegretYear {
    pub year: i32,
    pub regret_score: f64, // 0.0 = no regret, 1.0 = maximum regret
    pub reason: String,
}

/// Transaction categorization result
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransactionCategory {
    pub category: String,
    pub subcategory: Option<String>,
    pub confidence: f64,
    pub is_recurring: bool,
    pub tax_relevant: bool,
}

/// Parsed user intent
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserIntent {
    pub action: IntentAction,
    pub entities: Vec<(String, String)>,
    pub confidence: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum IntentAction {
    QueryBalance,
    TransferFunds,
    ViewProjection,
    RunSimulation,
    SetBudget,
    QueryOracle,
    NegotiateBill,
    ViewCompliance,
    Unknown,
}

/// Metadata for ingested documents
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DocumentMetadata {
    pub source: String,
    pub doc_type: String,
    pub date: chrono::NaiveDate,
}

// Helper functions for parsing model outputs

fn parse_oracle_response(text: &str) -> Result<OracleResponse> {
    // Attempt to parse as JSON first
    if let Ok(response) = serde_json::from_str(text) {
        return Ok(response);
    }

    // Fallback: construct from unstructured text
    Err(SovereignError::AiEngine(
        "Failed to parse oracle response. Model output was not valid JSON.".into()
    ))
}

fn parse_category(text: &str) -> Result<TransactionCategory> {
    serde_json::from_str(text)
        .map_err(|e| SovereignError::AiEngine(format!("Failed to parse category: {}", e)))
}

fn parse_intent(text: &str) -> Result<UserIntent> {
    serde_json::from_str(text)
        .map_err(|e| SovereignError::AiEngine(format!("Failed to parse intent: {}", e)))
}
