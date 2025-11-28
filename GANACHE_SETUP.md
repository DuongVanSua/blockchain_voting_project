# 🚀 Hướng dẫn Chạy Ganache

## 📋 Các Cách Chạy Ganache

### Cách 1: Ganache CLI (Command Line) - Khuyến nghị

#### Cài đặt Ganache CLI (nếu chưa có)

```powershell
npm install -g ganache
```

hoặc

```powershell
npm install -g ganache-cli
```

#### Chạy Ganache CLI

```powershell
# Chạy với cấu hình mặc định (Chain ID mặc định là 1337)
ganache

# Hoặc với các tùy chọn cụ thể (sử dụng cú pháp mới)
ganache --server.host 127.0.0.1 --server.port 8545 --chain.chainId 1337 --wallet.totalAccounts 10 --wallet.defaultBalance 100

# Hoặc sử dụng cú pháp ngắn gọn (deprecated nhưng vẫn hoạt động)
ganache -h 127.0.0.1 -p 8545 -a 10 -e 100
```

**Các tham số quan trọng:**
- `--server.host 127.0.0.1` hoặc `-h` - Địa chỉ host (mặc định)
- `--server.port 8545` hoặc `-p` - Port (mặc định)
- `--chain.chainId 1337` - Chain ID cho localhost (mặc định là 1337, có thể bỏ qua)
- `--wallet.totalAccounts 10` hoặc `-a` - Số lượng accounts tạo
- `--wallet.defaultBalance 100` hoặc `-e` - Số ETH mỗi account

#### Chạy với cấu hình đầy đủ

```powershell
ganache --server.host 127.0.0.1 --server.port 8545 --chain.chainId 1337 --wallet.totalAccounts 10 --wallet.defaultBalance 100 --miner.blockGasLimit 0x1c9c380 --miner.defaultGasPrice 0x77359400
```

#### Lệnh đơn giản nhất (khuyến nghị)

```powershell
# Chain ID mặc định đã là 1337, chỉ cần chỉ định port nếu cần
ganache -p 8545
```

---

### Cách 2: Ganache Desktop (GUI)

1. **Tải Ganache Desktop:**
   - Truy cập: https://trufflesuite.com/ganache/
   - Tải và cài đặt

2. **Chạy Ganache Desktop:**
   - Mở ứng dụng Ganache
   - Click "New Workspace" hoặc "Quickstart"
   - Cấu hình:
     - **Server**: 
       - Hostname: `127.0.0.1`
       - Port: `8545`
     - **Chain**: 
       - Chain ID: `1337`
     - **Accounts**: 
       - Number of accounts: `10`
       - Default balance: `100 ETH`

3. **Start Workspace**

---

### Cách 3: Sử dụng Hardhat Node (Alternative)

Nếu không có Ganache, có thể dùng Hardhat:

```powershell
# Cài đặt Hardhat (nếu chưa có)
npm install -g hardhat

# Chạy Hardhat node
npx hardhat node --hostname 127.0.0.1 --port 8545
```

---

## ⚙️ Cấu hình Quan trọng

### Network Settings

```
Host: 127.0.0.1
Port: 8545
Chain ID: 1337
Network Name: localhost
```

### Account Settings

```
Number of accounts: 10
Default balance: 100 ETH
Gas Limit: 6721975
Gas Price: 20000000000 (20 gwei)
```

---

## ✅ Kiểm tra Ganache đang chạy

### Kiểm tra bằng PowerShell

```powershell
# Kiểm tra port 8545 có đang được sử dụng
netstat -an | findstr :8545

# Hoặc test connection
curl http://127.0.0.1:8545
```

### Kiểm tra bằng Python

```powershell
cd backend
.\venv\Scripts\activate
python -c "from web3 import Web3; w3 = Web3(Web3.HTTPProvider('http://127.0.0.1:8545')); print('Connected!' if w3.is_connected() else 'Not connected')"
```

---

## 🔧 Script Khởi động Nhanh

### Tạo file `start_ganache.bat` (Windows)

```batch
@echo off
echo Starting Ganache...
ganache --host 127.0.0.1 --port 8545 --chainId 1337 --accounts 10 --defaultBalanceEther 100
pause
```

### Tạo file `start_ganache.sh` (Linux/Mac)

```bash
#!/bin/bash
echo "Starting Ganache..."
ganache --host 127.0.0.1 --port 8545 --chainId 1337 --accounts 10 --defaultBalanceEther 100
```

---

## 📝 Lệnh Nhanh

### Chạy Ganache với cấu hình chuẩn:

```powershell
ganache --host 127.0.0.1 --port 8545 --chainId 1337
```

### Chạy trong background (PowerShell):

```powershell
Start-Process ganache -ArgumentList "--host","127.0.0.1","--port","8545","--chainId","1337" -WindowStyle Hidden
```

---

## ⚠️ Lưu ý

1. **Đảm bảo port 8545 không bị chiếm dụng**
   - Nếu port đã được sử dụng, đổi port khác hoặc tắt ứng dụng đang dùng port đó

2. **Chain ID phải là 1337** để khớp với cấu hình trong code

3. **Giữ terminal/console mở** khi chạy Ganache CLI (nếu đóng, Ganache sẽ tắt)

4. **Ganache Desktop** chạy độc lập, không cần giữ terminal

---

## 🎯 Sau khi Ganache chạy

1. **Kiểm tra kết nối:**
   ```powershell
   # Test connection
   curl http://127.0.0.1:8545
   ```

2. **Deploy contracts:**
   ```powershell
   cd backend
   .\venv\Scripts\activate
   python scripts/deploy_all.py
   ```

3. **Kết nối MetaMask:**
   - Network: Localhost 8545
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `1337`

---

## 🔍 Troubleshooting

### Lỗi: "Port 8545 already in use"

**Giải pháp:**
```powershell
# Tìm process đang dùng port 8545
netstat -ano | findstr :8545

# Kill process (thay PID bằng process ID từ lệnh trên)
taskkill /PID <PID> /F
```

### Lỗi: "ganache: command not found"

**Giải pháp:**
```powershell
# Cài đặt Ganache CLI
npm install -g ganache-cli

# Hoặc sử dụng npx
npx ganache-cli --host 127.0.0.1 --port 8545 --chainId 1337
```

### Lỗi: "Cannot connect to Ganache"

**Giải pháp:**
- Kiểm tra Ganache đang chạy
- Kiểm tra host và port đúng: `127.0.0.1:8545`
- Kiểm tra firewall không chặn port 8545

