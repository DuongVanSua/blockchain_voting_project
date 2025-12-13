#!/bin/bash
# Start Hardhat Network with fixed mnemonic
# This ensures the same accounts as Ganache

echo "Starting Hardhat Network..."
echo ""
echo "Note: Hardhat will run on port 8545 (same as Ganache)"
echo "Make sure Ganache is stopped before running this script."
echo ""

cd "$(dirname "$0")/.."
npx hardhat node --hostname 127.0.0.1 --port 8545

