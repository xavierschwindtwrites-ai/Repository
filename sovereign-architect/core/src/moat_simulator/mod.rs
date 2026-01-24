//! # Moat Simulator
//!
//! Monte Carlo stress testing engine that runs every 24 hours.
//!
//! ## Parameters
//! - Market volatility (+/- 30%)
//! - Client churn (Top 3 clients)
//! - Interest rate shifts
//! - Inflation spikes
//!
//! ## Trigger
//! If Probability of Ruin (Runway < 12 months) exceeds 5%, trigger Amber UI State
//! and generate a 'Moat Reinforcement Plan' (automated overhead trimming).

use crate::{Result, SovereignConfig, SovereignError};
use crate::database::Database;
use serde::{Deserialize, Serialize};
use rand::prelude::*;
use rand_distr::{Normal, Distribution};

/// Number of Monte Carlo iterations
const DEFAULT_ITERATIONS: usize = 10_000;

/// Result of a Monte Carlo simulation
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SimulationResult {
    /// Probability of ruin (runway < min_months)
    pub probability_of_ruin: f64,

    /// Average runway in months
    pub average_runway_months: f64,

    /// Median runway in months
    pub median_runway_months: f64,

    /// 5th percentile runway (worst case)
    pub p5_runway_months: f64,

    /// 95th percentile runway (best case)
    pub p95_runway_months: f64,

    /// Number of iterations run
    pub iterations: usize,

    /// Alert status
    pub alert_status: AlertStatus,

    /// Risk breakdown by category
    pub risk_breakdown: RiskBreakdown,

    /// Recommended actions if in amber/red state
    pub recommendations: Vec<Recommendation>,
}

/// Alert status based on simulation results
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum AlertStatus {
    Green,   // Healthy - P(ruin) < 2%
    Amber,   // Warning - P(ruin) 2-10%
    Red,     // Critical - P(ruin) > 10%
}

/// Breakdown of risk by category
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RiskBreakdown {
    pub market_volatility_impact: f64,
    pub client_churn_impact: f64,
    pub interest_rate_impact: f64,
    pub inflation_impact: f64,
}

/// A recommended action from the simulation
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Recommendation {
    pub priority: u8, // 1 = highest
    pub action: String,
    pub estimated_runway_impact_months: f64,
    pub effort: EffortLevel,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum EffortLevel {
    Low,
    Medium,
    High,
}

/// Parameters for a single simulation scenario
#[derive(Debug, Clone)]
struct SimulationScenario {
    market_return: f64,
    client_churn_rate: f64,
    interest_rate_change: f64,
    inflation_rate: f64,
}

/// Financial state for simulation
#[derive(Debug, Clone)]
struct FinancialState {
    liquid_assets: f64,
    monthly_income: f64,
    monthly_expenses: f64,
    investment_portfolio: f64,
    top_client_revenue: Vec<f64>,
    debt_interest_rate: f64,
    total_debt: f64,
}

/// Run Monte Carlo simulation
pub async fn run_monte_carlo(
    db: &Database,
    config: &SovereignConfig,
) -> Result<SimulationResult> {
    tracing::info!("Starting Monte Carlo simulation with {} iterations", DEFAULT_ITERATIONS);

    // Get current financial state from database
    let financial_state = fetch_financial_state(db).await?;

    // Run simulations
    let mut runway_results = Vec::with_capacity(DEFAULT_ITERATIONS);
    let mut rng = rand::thread_rng();

    for _ in 0..DEFAULT_ITERATIONS {
        let scenario = generate_scenario(&mut rng);
        let runway = simulate_runway(&financial_state, &scenario, config.min_runway_months);
        runway_results.push(runway);
    }

    // Sort for percentile calculations
    runway_results.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));

    // Calculate statistics
    let ruin_count = runway_results
        .iter()
        .filter(|&&r| r < config.min_runway_months as f64)
        .count();

    let probability_of_ruin = ruin_count as f64 / DEFAULT_ITERATIONS as f64;
    let average_runway = runway_results.iter().sum::<f64>() / DEFAULT_ITERATIONS as f64;
    let median_runway = runway_results[DEFAULT_ITERATIONS / 2];
    let p5_runway = runway_results[DEFAULT_ITERATIONS / 20];
    let p95_runway = runway_results[DEFAULT_ITERATIONS * 19 / 20];

    // Determine alert status
    let alert_status = if probability_of_ruin > 0.10 {
        AlertStatus::Red
    } else if probability_of_ruin > config.ruin_threshold {
        AlertStatus::Amber
    } else {
        AlertStatus::Green
    };

    // Calculate risk breakdown
    let risk_breakdown = calculate_risk_breakdown(&financial_state, config);

    // Generate recommendations if needed
    let recommendations = if alert_status != AlertStatus::Green {
        generate_recommendations(&financial_state, &risk_breakdown)
    } else {
        vec![]
    };

    tracing::info!(
        "Simulation complete: P(ruin)={:.2}%, Avg runway={:.1} months, Status={:?}",
        probability_of_ruin * 100.0,
        average_runway,
        alert_status
    );

    Ok(SimulationResult {
        probability_of_ruin,
        average_runway_months: average_runway,
        median_runway_months: median_runway,
        p5_runway_months: p5_runway,
        p95_runway_months: p95_runway,
        iterations: DEFAULT_ITERATIONS,
        alert_status,
        risk_breakdown,
        recommendations,
    })
}

/// Generate a random simulation scenario
fn generate_scenario(rng: &mut impl Rng) -> SimulationScenario {
    // Market volatility: Normal distribution centered on 0, with 30% standard deviation
    let market_normal = Normal::new(0.0, 0.30).unwrap();

    // Client churn: 0-20% chance of losing a top client
    let churn_normal = Normal::new(0.05, 0.05).unwrap();

    // Interest rate: +/- 2% change
    let interest_normal = Normal::new(0.0, 0.02).unwrap();

    // Inflation: 2-8% range
    let inflation_normal = Normal::new(0.04, 0.02).unwrap();

    SimulationScenario {
        market_return: market_normal.sample(rng),
        client_churn_rate: churn_normal.sample(rng).max(0.0).min(0.30),
        interest_rate_change: interest_normal.sample(rng),
        inflation_rate: inflation_normal.sample(rng).max(0.01).min(0.15),
    }
}

/// Simulate runway under a given scenario
fn simulate_runway(
    state: &FinancialState,
    scenario: &SimulationScenario,
    max_months: u32,
) -> f64 {
    let mut liquid = state.liquid_assets;
    let mut portfolio = state.investment_portfolio;
    let mut monthly_income = state.monthly_income;

    // Apply client churn
    let churned_revenue: f64 = state.top_client_revenue
        .iter()
        .take(3)
        .filter(|_| rand::random::<f64>() < scenario.client_churn_rate)
        .sum();
    monthly_income -= churned_revenue;

    // Apply inflation to expenses
    let adjusted_expenses = state.monthly_expenses * (1.0 + scenario.inflation_rate);

    // Apply interest rate change to debt
    let new_interest_rate = (state.debt_interest_rate + scenario.interest_rate_change).max(0.01);
    let monthly_debt_payment = state.total_debt * new_interest_rate / 12.0;

    // Calculate monthly burn
    let monthly_burn = adjusted_expenses + monthly_debt_payment - monthly_income.max(0.0);

    if monthly_burn <= 0.0 {
        // Cash flow positive - infinite runway (capped at max)
        return max_months as f64 * 2.0;
    }

    // Apply market return to portfolio
    portfolio *= 1.0 + scenario.market_return;

    // Total available funds
    let total_funds = liquid + portfolio.max(0.0);

    // Runway in months
    let runway = total_funds / monthly_burn;

    runway.max(0.0)
}

/// Fetch current financial state from database
async fn fetch_financial_state(db: &Database) -> Result<FinancialState> {
    let snapshot = db.get_financial_snapshot().await?;

    Ok(FinancialState {
        liquid_assets: snapshot.liquid_assets,
        monthly_income: snapshot.monthly_income,
        monthly_expenses: snapshot.monthly_expenses,
        investment_portfolio: snapshot.investment_portfolio,
        top_client_revenue: snapshot.top_client_revenue,
        debt_interest_rate: snapshot.debt_interest_rate,
        total_debt: snapshot.total_debt,
    })
}

/// Calculate impact breakdown by risk category
fn calculate_risk_breakdown(state: &FinancialState, _config: &SovereignConfig) -> RiskBreakdown {
    // Calculate relative impact of each risk factor
    let portfolio_ratio = state.investment_portfolio / (state.liquid_assets + state.investment_portfolio + 1.0);
    let client_concentration = state.top_client_revenue.iter().take(3).sum::<f64>() / (state.monthly_income + 1.0);
    let debt_burden = state.total_debt * state.debt_interest_rate / (state.monthly_income + 1.0);
    let expense_ratio = state.monthly_expenses / (state.monthly_income + 1.0);

    RiskBreakdown {
        market_volatility_impact: portfolio_ratio * 0.3,
        client_churn_impact: client_concentration * 0.4,
        interest_rate_impact: debt_burden * 0.2,
        inflation_impact: expense_ratio * 0.1,
    }
}

/// Generate recommendations for improving financial resilience
fn generate_recommendations(
    state: &FinancialState,
    risk_breakdown: &RiskBreakdown,
) -> Vec<Recommendation> {
    let mut recommendations = Vec::new();

    // High client concentration risk
    if risk_breakdown.client_churn_impact > 0.2 {
        recommendations.push(Recommendation {
            priority: 1,
            action: "Diversify revenue streams - reduce top 3 client dependency below 40%".into(),
            estimated_runway_impact_months: 6.0,
            effort: EffortLevel::High,
        });
    }

    // High market exposure
    if risk_breakdown.market_volatility_impact > 0.15 {
        recommendations.push(Recommendation {
            priority: 2,
            action: "Increase liquid reserves by moving 20% of portfolio to cash/bonds".into(),
            estimated_runway_impact_months: 3.0,
            effort: EffortLevel::Low,
        });
    }

    // High expense ratio
    if state.monthly_expenses > state.monthly_income * 0.8 {
        recommendations.push(Recommendation {
            priority: 1,
            action: "Reduce monthly expenses by 15% through subscription audit and renegotiation".into(),
            estimated_runway_impact_months: 4.0,
            effort: EffortLevel::Medium,
        });
    }

    // High debt burden
    if risk_breakdown.interest_rate_impact > 0.1 {
        recommendations.push(Recommendation {
            priority: 2,
            action: "Refinance high-interest debt or accelerate payoff".into(),
            estimated_runway_impact_months: 2.0,
            effort: EffortLevel::Medium,
        });
    }

    // Sort by priority
    recommendations.sort_by_key(|r| r.priority);

    recommendations
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_generate_scenario() {
        let mut rng = rand::thread_rng();
        let scenario = generate_scenario(&mut rng);

        // Verify bounds
        assert!(scenario.market_return >= -1.0 && scenario.market_return <= 1.0);
        assert!(scenario.client_churn_rate >= 0.0 && scenario.client_churn_rate <= 0.30);
        assert!(scenario.inflation_rate >= 0.01 && scenario.inflation_rate <= 0.15);
    }

    #[test]
    fn test_simulate_runway_cash_positive() {
        let state = FinancialState {
            liquid_assets: 100_000.0,
            monthly_income: 20_000.0,
            monthly_expenses: 10_000.0,
            investment_portfolio: 50_000.0,
            top_client_revenue: vec![5_000.0, 3_000.0, 2_000.0],
            debt_interest_rate: 0.05,
            total_debt: 0.0,
        };

        let scenario = SimulationScenario {
            market_return: 0.0,
            client_churn_rate: 0.0,
            interest_rate_change: 0.0,
            inflation_rate: 0.03,
        };

        let runway = simulate_runway(&state, &scenario, 12);

        // Should have extended runway due to positive cash flow
        assert!(runway > 12.0);
    }

    #[test]
    fn test_simulate_runway_cash_negative() {
        let state = FinancialState {
            liquid_assets: 50_000.0,
            monthly_income: 5_000.0,
            monthly_expenses: 10_000.0,
            investment_portfolio: 20_000.0,
            top_client_revenue: vec![2_000.0, 1_500.0, 1_000.0],
            debt_interest_rate: 0.05,
            total_debt: 10_000.0,
        };

        let scenario = SimulationScenario {
            market_return: -0.1,
            client_churn_rate: 0.0,
            interest_rate_change: 0.0,
            inflation_rate: 0.05,
        };

        let runway = simulate_runway(&state, &scenario, 12);

        // Should have limited runway due to negative cash flow
        assert!(runway > 0.0 && runway < 24.0);
    }
}
