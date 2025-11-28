@echo off
echo ========================================
echo Starting Ganache Local Blockchain
echo ========================================
echo.
echo Network: Localhost
echo Port: 8545
echo Chain ID: 1337 (default)
echo.
ganache --server.host 127.0.0.1 --server.port 8545 --wallet.totalAccounts 10 --wallet.defaultBalance 100
pause

