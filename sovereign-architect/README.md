# Sovereign Architect

**Local-First Agentic Financial Command Center**

> Move beyond passive record-keeping into Active Wealth Orchestration

## Overview

Sovereign Architect is a privacy-first financial management system that runs high-parameter LLMs locally to ensure absolute data privacy while possessing autonomous "Agency" to execute financial actions on your behalf.

## Core Features

### The 'Brain' - Local AI Engine
- **Primary Model**: Quantized 70B+ parameter model for complex reasoning and What-If simulations
- **Secondary Model**: Fast 8B model for real-time transaction categorization
- **Local RAG**: ChromaDB-powered retrieval for context-aware responses
- **Zero-Cloud**: All inference happens locally - your financial data never leaves your device

### The 'Hands' - Agency Layer
- **Voice Negotiation**: Autonomous bill negotiation via TTS/STT (Whisper + ElevenLabs)
- **Open Banking 2.0**: Real-time read-write access to financial institutions
- **Ghost Mode**: Headless operation via Signal/WhatsApp for quick approvals

### The 'Interface' - Spatial UI
- **Capital River**: WebGL-based visualization of financial flows
- **Liquid Glassmorphism**: Depth-aware, translucent design at 60fps+
- **AR Module**: 10-year wealth projection walkthroughs (USDZ/RealityKit)

## Key Modules

### Moat Simulator (Stress Testing)
Monte Carlo simulation running every 24 hours:
- Market volatility (+/- 30%)
- Client churn analysis
- Interest rate sensitivity
- Inflation impact

**Trigger**: If Probability of Ruin > 5%, activates Amber UI State and generates Moat Reinforcement Plan.

### What-If Oracle (Decision Support)
Natural language financial analysis:
```
"Should I buy the Porsche or put $150k into the S&P 500?"
```
Returns dual-path 10-year projections with Heatmap of Regret.

### Nomad Module (GPS Compliance)
- Background location tracking
- Tax residency law database (183-day rules)
- Proactive threshold alerts
- Automated Presence Logs for audit defense

## Technical Stack

| Component | Technology |
|-----------|------------|
| Core Engine | Rust (high-performance, memory-safe) |
| LLM Runtime | llama.cpp / candle |
| Database | SQLite + SQLCipher (encrypted) |
| Vector DB | ChromaDB / Milvus Lite |
| Frontend | Swift/SwiftUI (iOS/macOS), Kotlin Multiplatform (Android) |
| Visualization | Three.js / WebGL / Metal |
| Messaging | Signal Protocol |

## Security

- **Encryption**: AES-256-GCM for all data at rest
- **Biometric**: FaceID/TouchID gatekeeping for all Agency actions
- **Audit Trail**: Immutable log of every action taken

## Compliance

- **EU AI Act**: Transparency for voice agents
- **GDPR**: Right to be Forgotten, local-only processing
- **Tax Residency**: Automated tracking and documentation

## Getting Started

### Prerequisites

- Rust 1.75+ with 2024 edition support
- Node.js 20+ (for visualization)
- 32GB+ RAM recommended for 70B model
- NPU-capable hardware (Apple M5/M6, Snapdragon 8 Gen 5+)

### Installation

```bash
# Clone the repository
git clone https://github.com/sovereign-architect/sovereign-architect
cd sovereign-architect

# Build the core engine
cargo build --release

# Initialize the instance
./target/release/sovereign-architect init

# Download models (see docs/models.md)
# Configure settings in ~/.sovereign-architect/config.toml

# Start the daemon
./target/release/sovereign-architect start
```

### CLI Commands

```bash
# Run Monte Carlo simulation
sovereign-architect simulate --iterations 10000

# Query the What-If Oracle
sovereign-architect oracle "What if I increase my savings rate by 10%?"

# Check compliance status
sovereign-architect compliance

# Start voice negotiation
sovereign-architect negotiate --target "Comcast" --account "XXX1234" --goal "reduce bill by 20%"
```

## Project Structure

```
sovereign-architect/
├── core/                 # Rust core engine
│   └── src/
│       ├── ai_engine/    # LLM orchestration + RAG
│       ├── agency/       # Voice, Banking, Headless
│       ├── moat_simulator/ # Monte Carlo stress testing
│       ├── compliance/   # GPS-based residency tracking
│       ├── security/     # Encryption, biometric, audit
│       └── database/     # SQLite + SQLCipher
├── viz/                  # Capital River visualization
│   └── src/
│       └── capital_river.ts
├── app/                  # Native mobile/desktop apps
│   ├── ios/
│   ├── android/
│   └── shared/
├── config/               # Configuration files
└── scripts/              # Utility scripts
```

## Success Metrics (KPIs)

- **Pinch Prevention**: 0% of users entering unplanned liquidity crisis
- **Time-to-Value**: First Financial Leak identified within 48 hours
- **Agency Trust**: >90% approval rate for autonomous negotiations

## License

MIT License - See LICENSE file for details.

---

*"Your wealth, your rules, your privacy."*
