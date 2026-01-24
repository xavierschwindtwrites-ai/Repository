//! Prompt templates for AI inference
//!
//! Contains carefully crafted prompts for various AI tasks including
//! What-If analysis, transaction categorization, and intent parsing.

use crate::ai_engine::RetrievedContext;
use crate::database::FinancialSnapshot;

/// Build prompt for What-If Oracle queries
pub fn build_whatif_prompt(
    query: &str,
    context: &[RetrievedContext],
    financial_state: &FinancialSnapshot,
) -> String {
    let context_str = if context.is_empty() {
        "No additional context available.".to_string()
    } else {
        context
            .iter()
            .map(|c| format!("- {} (score: {:.2})", c.content, c.score))
            .collect::<Vec<_>>()
            .join("\n")
    };

    format!(
        r#"<system>
You are the What-If Oracle, an advanced financial decision support AI embedded in the Sovereign Architect system. Your role is to analyze financial decisions and project their long-term impact.

You have access to the user's complete financial picture and must provide:
1. A clear recommendation based on the analysis
2. Two distinct projection paths showing 10-year impact
3. A "Heatmap of Regret" highlighting years with potential cash flow issues
4. Key decision factors with weighted importance

Always respond in valid JSON format matching the OracleResponse schema.
</system>

<financial_state>
Net Worth: ${net_worth}
Liquid Assets: ${liquid}
Monthly Income: ${income}
Monthly Expenses: ${expenses}
EBITDA (if business): ${ebitda}
Tax Liability (YTD): ${tax}
</financial_state>

<context>
{context_str}
</context>

<query>
{query}
</query>

<response>
Analyze this financial decision and provide a structured JSON response with:
- recommendation: Your primary advice
- confidence: 0.0-1.0 confidence score
- path_a and path_b: Two projection scenarios with year-by-year projections
- factors: Key decision factors
- regret_heatmap: Years where cash flow may become tight
</response>"#,
        net_worth = financial_state.net_worth,
        liquid = financial_state.liquid_assets,
        income = financial_state.monthly_income,
        expenses = financial_state.monthly_expenses,
        ebitda = financial_state.ebitda.unwrap_or(0.0),
        tax = financial_state.tax_liability_ytd,
        context_str = context_str,
        query = query,
    )
}

/// Build prompt for transaction categorization
pub fn build_categorization_prompt(description: &str, amount: f64) -> String {
    format!(
        r#"<system>
You are a transaction categorization AI. Analyze the transaction and respond with a JSON object.
</system>

<transaction>
Description: {description}
Amount: ${amount:.2}
</transaction>

<response>
Respond with JSON:
{{
  "category": "string (e.g., Food & Dining, Transportation, Utilities, Income, etc.)",
  "subcategory": "string or null",
  "confidence": 0.0-1.0,
  "is_recurring": true/false,
  "tax_relevant": true/false
}}
</response>"#,
        description = description,
        amount = amount,
    )
}

/// Build prompt for user intent parsing
pub fn build_intent_prompt(input: &str) -> String {
    format!(
        r#"<system>
You are an intent parser for the Sovereign Architect financial system. Parse the user's input and extract their intent.

Available actions:
- QueryBalance: Check account balances
- TransferFunds: Move money between accounts
- ViewProjection: See financial projections
- RunSimulation: Run Monte Carlo stress test
- SetBudget: Set or modify budget limits
- QueryOracle: Ask a what-if question
- NegotiateBill: Start bill negotiation
- ViewCompliance: Check tax residency compliance
- Unknown: Cannot determine intent
</system>

<input>
{input}
</input>

<response>
Respond with JSON:
{{
  "action": "ActionName",
  "entities": [["entity_type", "value"], ...],
  "confidence": 0.0-1.0
}}
</response>"#,
        input = input,
    )
}

/// Build prompt for Moat Reinforcement Plan generation
pub fn build_moat_reinforcement_prompt(
    probability_of_ruin: f64,
    runway_months: f64,
    monthly_burn: f64,
    expense_breakdown: &[(String, f64)],
) -> String {
    let expenses_str = expense_breakdown
        .iter()
        .map(|(cat, amt)| format!("- {}: ${:.2}", cat, amt))
        .collect::<Vec<_>>()
        .join("\n");

    format!(
        r#"<system>
You are the Moat Reinforcement AI. The user's financial position has entered an AMBER state requiring intervention.

Generate an actionable overhead trimming plan to extend runway and reduce probability of ruin.
</system>

<alert_state>
Probability of Ruin: {prob:.2}%
Current Runway: {runway:.1} months
Monthly Burn Rate: ${burn:.2}
</alert_state>

<expense_breakdown>
{expenses}
</expense_breakdown>

<response>
Provide a JSON response with:
{{
  "urgency": "low/medium/high/critical",
  "target_runway_months": number,
  "recommendations": [
    {{
      "action": "description",
      "category": "expense category",
      "potential_savings": number,
      "effort": "low/medium/high",
      "impact": "description"
    }}
  ],
  "automated_actions": [
    {{
      "action": "auto-executable action",
      "requires_approval": true/false
    }}
  ]
}}
</response>"#,
        prob = probability_of_ruin * 100.0,
        runway = runway_months,
        burn = monthly_burn,
        expenses = expenses_str,
    )
}

/// Build prompt for voice negotiation script generation
pub fn build_negotiation_prompt(
    provider: &str,
    service_type: &str,
    current_cost: f64,
    target_reduction: f64,
    account_tenure_months: u32,
) -> String {
    format!(
        r#"<system>
You are a negotiation script generator for automated bill negotiation. Generate a conversation script that the voice agent will use when calling the service provider.

The script should be:
- Polite but firm
- Reference customer loyalty and tenure
- Have fallback positions
- Include IVR navigation hints
</system>

<negotiation_params>
Provider: {provider}
Service Type: {service_type}
Current Monthly Cost: ${current:.2}
Target Reduction: {target:.1}%
Account Tenure: {tenure} months
</negotiation_params>

<response>
Provide a JSON response with:
{{
  "opening_script": "Initial greeting and purpose",
  "key_points": ["point1", "point2", ...],
  "fallback_positions": [
    {{"threshold": percentage, "offer": "description"}}
  ],
  "ivr_navigation": ["press 1", "say billing", ...],
  "closing_script": "Thank you and confirmation",
  "escalation_trigger": "When to ask for supervisor"
}}
</response>"#,
        provider = provider,
        service_type = service_type,
        current = current_cost,
        target = target_reduction,
        tenure = account_tenure_months,
    )
}
