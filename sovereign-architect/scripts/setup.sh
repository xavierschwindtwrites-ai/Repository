#!/usr/bin/env bash
# Sovereign Architect Setup Script
# Sets up the development environment

set -euo pipefail

echo "=== Sovereign Architect Setup ==="
echo ""

# Check for Rust
if ! command -v cargo &> /dev/null; then
    echo "Error: Rust is not installed. Please install from https://rustup.rs/"
    exit 1
fi

RUST_VERSION=$(rustc --version | cut -d' ' -f2)
echo "Found Rust version: $RUST_VERSION"

# Check for Node.js (for visualization)
if ! command -v node &> /dev/null; then
    echo "Warning: Node.js not found. Visualization module will not be available."
else
    NODE_VERSION=$(node --version)
    echo "Found Node.js version: $NODE_VERSION"
fi

# Create directory structure
echo ""
echo "Creating directory structure..."
mkdir -p ~/.sovereign-architect/{data,models,logs,audit,config}

# Copy default config if not exists
if [ ! -f ~/.sovereign-architect/config.toml ]; then
    cp config/default.toml ~/.sovereign-architect/config.toml
    echo "Created default configuration at ~/.sovereign-architect/config.toml"
fi

# Build the Rust project
echo ""
echo "Building Rust project..."
cargo build --release

# Install visualization dependencies (if Node.js available)
if command -v node &> /dev/null; then
    echo ""
    echo "Installing visualization dependencies..."
    cd viz
    npm install
    npm run build
    cd ..
fi

echo ""
echo "=== Setup Complete ==="
echo ""
echo "Next steps:"
echo "1. Download LLM models to ~/.sovereign-architect/models/"
echo "   - Primary: llama-4-70b-q4.gguf (or similar 70B+ quantized model)"
echo "   - Secondary: llama-4-8b-q8.gguf (or similar 8B model)"
echo ""
echo "2. Configure settings in ~/.sovereign-architect/config.toml"
echo ""
echo "3. Initialize Sovereign Architect:"
echo "   ./target/release/sovereign-architect init"
echo ""
echo "4. Start the daemon:"
echo "   ./target/release/sovereign-architect start"
echo ""
