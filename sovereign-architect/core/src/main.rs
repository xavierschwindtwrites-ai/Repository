//! Sovereign Architect CLI
//!
//! The main entry point for the Sovereign Architect application.

use clap::{Parser, Subcommand};
use sovereign_core::{SovereignConfig, SovereignError};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[derive(Parser)]
#[command(name = "sovereign-architect")]
#[command(about = "Local-First Agentic Financial Command Center", long_about = None)]
struct Cli {
    /// Configuration file path
    #[arg(short, long, default_value = "~/.sovereign-architect/config.toml")]
    config: String,

    /// Enable verbose logging
    #[arg(short, long)]
    verbose: bool,

    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Start the Sovereign Architect daemon
    Start,

    /// Run Monte Carlo simulation
    Simulate {
        /// Number of iterations
        #[arg(short, long, default_value = "10000")]
        iterations: u32,
    },

    /// Query the What-If Oracle
    Oracle {
        /// Natural language query
        query: String,
    },

    /// Check compliance status
    Compliance,

    /// Initialize a new Sovereign Architect instance
    Init,

    /// Start voice negotiation agent
    Negotiate {
        /// Target provider/company
        target: String,

        /// Account identifier
        #[arg(short, long)]
        account: String,

        /// Negotiation goal (e.g., "reduce bill by 20%")
        #[arg(short, long)]
        goal: String,
    },
}

#[tokio::main]
async fn main() -> Result<(), SovereignError> {
    let cli = Cli::parse();

    // Initialize logging
    let log_level = if cli.verbose { "debug" } else { "info" };
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::new(
            std::env::var("RUST_LOG").unwrap_or_else(|_| log_level.into()),
        ))
        .with(tracing_subscriber::fmt::layer())
        .init();

    tracing::info!("Sovereign Architect v{}", env!("CARGO_PKG_VERSION"));

    // Load configuration
    let config = load_config(&cli.config)?;

    match cli.command {
        Commands::Start => {
            tracing::info!("Starting Sovereign Architect daemon...");
            let runtime = sovereign_core::initialize(config).await?;
            run_daemon(runtime).await?;
        }

        Commands::Simulate { iterations } => {
            tracing::info!("Running Monte Carlo simulation with {} iterations", iterations);
            let runtime = sovereign_core::initialize(config).await?;
            let result = runtime.run_simulation().await?;
            println!("{}", serde_json::to_string_pretty(&result).unwrap());
        }

        Commands::Oracle { query } => {
            tracing::info!("Querying What-If Oracle: {}", query);
            let runtime = sovereign_core::initialize(config).await?;
            let response = runtime.query_oracle(&query).await?;
            println!("{}", serde_json::to_string_pretty(&response).unwrap());
        }

        Commands::Compliance => {
            tracing::info!("Checking compliance status...");
            let runtime = sovereign_core::initialize(config).await?;
            let status = runtime.check_compliance().await?;
            println!("{}", serde_json::to_string_pretty(&status).unwrap());
        }

        Commands::Init => {
            tracing::info!("Initializing new Sovereign Architect instance...");
            initialize_instance().await?;
        }

        Commands::Negotiate { target, account, goal } => {
            tracing::info!("Starting voice negotiation with {} for account {}", target, account);
            let runtime = sovereign_core::initialize(config).await?;
            run_negotiation(&runtime, &target, &account, &goal).await?;
        }
    }

    Ok(())
}

fn load_config(path: &str) -> Result<SovereignConfig, SovereignError> {
    let expanded_path = shellexpand::tilde(path).to_string();

    if std::path::Path::new(&expanded_path).exists() {
        let config_str = std::fs::read_to_string(&expanded_path)?;
        toml::from_str(&config_str)
            .map_err(|e| SovereignError::Config(e.to_string()))
    } else {
        tracing::warn!("Config file not found, using defaults");
        Ok(SovereignConfig::default())
    }
}

async fn run_daemon(runtime: sovereign_core::SovereignRuntime) -> Result<(), SovereignError> {
    use tokio::time::{interval, Duration};

    let simulation_interval = Duration::from_secs(
        runtime.config.simulation_interval_hours as u64 * 3600
    );

    let mut sim_ticker = interval(simulation_interval);

    tracing::info!("Daemon started. Press Ctrl+C to stop.");

    loop {
        tokio::select! {
            _ = sim_ticker.tick() => {
                tracing::info!("Running scheduled Monte Carlo simulation...");
                match runtime.run_simulation().await {
                    Ok(result) => {
                        if result.probability_of_ruin > runtime.config.ruin_threshold {
                            tracing::warn!(
                                "AMBER ALERT: Probability of ruin ({:.2}%) exceeds threshold ({:.2}%)",
                                result.probability_of_ruin * 100.0,
                                runtime.config.ruin_threshold * 100.0
                            );
                            // Trigger Moat Reinforcement Plan
                            trigger_moat_reinforcement(&runtime, &result).await?;
                        }
                    }
                    Err(e) => tracing::error!("Simulation failed: {}", e),
                }
            }
            _ = tokio::signal::ctrl_c() => {
                tracing::info!("Shutdown signal received");
                break;
            }
        }
    }

    Ok(())
}

async fn trigger_moat_reinforcement(
    _runtime: &sovereign_core::SovereignRuntime,
    _result: &sovereign_core::moat_simulator::SimulationResult,
) -> Result<(), SovereignError> {
    tracing::info!("Generating Moat Reinforcement Plan...");
    // TODO: Implement automated overhead trimming recommendations
    Ok(())
}

async fn initialize_instance() -> Result<(), SovereignError> {
    use std::fs;

    let base_dir = shellexpand::tilde("~/.sovereign-architect").to_string();

    // Create directory structure
    fs::create_dir_all(format!("{}/data", base_dir))?;
    fs::create_dir_all(format!("{}/models", base_dir))?;
    fs::create_dir_all(format!("{}/logs", base_dir))?;
    fs::create_dir_all(format!("{}/audit", base_dir))?;

    // Write default config
    let config = SovereignConfig::default();
    let config_str = toml::to_string_pretty(&config)
        .map_err(|e| SovereignError::Config(e.to_string()))?;
    fs::write(format!("{}/config.toml", base_dir), config_str)?;

    tracing::info!("Initialized Sovereign Architect at {}", base_dir);
    tracing::info!("Next steps:");
    tracing::info!("  1. Download LLM models to {}/models/", base_dir);
    tracing::info!("  2. Configure settings in {}/config.toml", base_dir);
    tracing::info!("  3. Run `sovereign-architect start` to begin");

    Ok(())
}

async fn run_negotiation(
    _runtime: &sovereign_core::SovereignRuntime,
    target: &str,
    account: &str,
    goal: &str,
) -> Result<(), SovereignError> {
    tracing::info!(
        "Voice negotiation module activated for {} (account: {}, goal: {})",
        target, account, goal
    );
    // TODO: Implement voice negotiation pipeline
    Ok(())
}
