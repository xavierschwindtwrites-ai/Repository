//! Monte Carlo Simulation Benchmarks

use criterion::{black_box, criterion_group, criterion_main, Criterion, BenchmarkId};
use rand::prelude::*;
use rand_distr::{Normal, Distribution};

/// Simplified Monte Carlo scenario for benchmarking
#[derive(Debug, Clone)]
struct SimulationScenario {
    market_return: f64,
    client_churn_rate: f64,
    interest_rate_change: f64,
    inflation_rate: f64,
}

/// Simplified financial state for benchmarking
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

fn generate_scenario(rng: &mut impl Rng) -> SimulationScenario {
    let market_normal = Normal::new(0.0, 0.30).unwrap();
    let churn_normal = Normal::new(0.05, 0.05).unwrap();
    let interest_normal = Normal::new(0.0, 0.02).unwrap();
    let inflation_normal = Normal::new(0.04, 0.02).unwrap();

    SimulationScenario {
        market_return: market_normal.sample(rng),
        client_churn_rate: churn_normal.sample(rng).max(0.0).min(0.30),
        interest_rate_change: interest_normal.sample(rng),
        inflation_rate: inflation_normal.sample(rng).max(0.01).min(0.15),
    }
}

fn simulate_runway(state: &FinancialState, scenario: &SimulationScenario, max_months: u32) -> f64 {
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

    // Apply inflation
    let adjusted_expenses = state.monthly_expenses * (1.0 + scenario.inflation_rate);

    // Apply interest rate change
    let new_interest_rate = (state.debt_interest_rate + scenario.interest_rate_change).max(0.01);
    let monthly_debt_payment = state.total_debt * new_interest_rate / 12.0;

    // Calculate monthly burn
    let monthly_burn = adjusted_expenses + monthly_debt_payment - monthly_income.max(0.0);

    if monthly_burn <= 0.0 {
        return max_months as f64 * 2.0;
    }

    // Apply market return
    portfolio *= 1.0 + scenario.market_return;

    let total_funds = liquid + portfolio.max(0.0);
    (total_funds / monthly_burn).max(0.0)
}

fn run_simulation(iterations: usize) -> (f64, f64) {
    let state = FinancialState {
        liquid_assets: 100_000.0,
        monthly_income: 20_000.0,
        monthly_expenses: 15_000.0,
        investment_portfolio: 200_000.0,
        top_client_revenue: vec![5_000.0, 3_000.0, 2_000.0],
        debt_interest_rate: 0.05,
        total_debt: 50_000.0,
    };

    let mut rng = rand::thread_rng();
    let mut results = Vec::with_capacity(iterations);

    for _ in 0..iterations {
        let scenario = generate_scenario(&mut rng);
        let runway = simulate_runway(&state, &scenario, 12);
        results.push(runway);
    }

    results.sort_by(|a, b| a.partial_cmp(b).unwrap());

    let avg = results.iter().sum::<f64>() / iterations as f64;
    let p_ruin = results.iter().filter(|&&r| r < 12.0).count() as f64 / iterations as f64;

    (avg, p_ruin)
}

fn benchmark_monte_carlo(c: &mut Criterion) {
    let mut group = c.benchmark_group("monte_carlo");

    for iterations in [100, 1_000, 10_000].iter() {
        group.bench_with_input(
            BenchmarkId::new("iterations", iterations),
            iterations,
            |b, &iterations| {
                b.iter(|| run_simulation(black_box(iterations)));
            },
        );
    }

    group.finish();
}

fn benchmark_scenario_generation(c: &mut Criterion) {
    c.bench_function("generate_scenario", |b| {
        let mut rng = rand::thread_rng();
        b.iter(|| generate_scenario(black_box(&mut rng)));
    });
}

fn benchmark_runway_simulation(c: &mut Criterion) {
    let state = FinancialState {
        liquid_assets: 100_000.0,
        monthly_income: 20_000.0,
        monthly_expenses: 15_000.0,
        investment_portfolio: 200_000.0,
        top_client_revenue: vec![5_000.0, 3_000.0, 2_000.0],
        debt_interest_rate: 0.05,
        total_debt: 50_000.0,
    };

    let scenario = SimulationScenario {
        market_return: 0.05,
        client_churn_rate: 0.1,
        interest_rate_change: 0.01,
        inflation_rate: 0.04,
    };

    c.bench_function("simulate_runway", |b| {
        b.iter(|| simulate_runway(black_box(&state), black_box(&scenario), 12));
    });
}

criterion_group!(
    benches,
    benchmark_monte_carlo,
    benchmark_scenario_generation,
    benchmark_runway_simulation
);

criterion_main!(benches);
