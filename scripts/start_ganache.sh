#!/bin/bash
# Ganache startup script with fixed mnemonic
# This ensures the same accounts are generated every time

echo "Starting Ganache with fixed mnemonic..."
echo ""

# Mnemonic that generates consistent accounts
# Account 0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
# Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# Increased gas limit to 20000000 to support large contract deployments
ganache --port 8545 \
  --mnemonic "test test test test test test test test test test test junk" \
  --host 127.0.0.1 \
  --networkId 1337 \
  --gasLimit 20000000 \
  --gasPrice 20000000000

