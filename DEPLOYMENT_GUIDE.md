# 🚀 Hướng dẫn Deploy Smart Contracts

## 📋 Yêu cầu

1. **Ganache** hoặc **Hardhat** local node đang chạy trên `http://127.0.0.1:8545`
2. **Python 3.11+** với virtual environment đã được kích hoạt
3. **Node.js** và **npm** cho frontend

---

## 🔧 Bước 1: Chuẩn bị Môi trường

### 1.1. Kích hoạt Virtual Environment

```powershell
cd backend
.\venv\Scripts\activate
```

### 1.2. Kiểm tra Ganache đang chạy

Đảm bảo Ganache đang chạy trên port 8545:
- Mở Ganache Desktop hoặc chạy: `ganache-cli`
- Network: `http://127.0.0.1:8545`
- Chain ID: `1337`

---

## 📦 Bước 2: Deploy Smart Contracts

### Cách 1: Deploy tự động (Khuyến nghị)

```powershell
cd backend
python scripts/deploy_all.py
```

Script này sẽ:
- ✅ Deploy tất cả contracts (VotingToken, VoterRegistry, ElectionFactory)
- ✅ Lưu thông tin deployment
- ✅ Cập nhật frontend config tự động
- ✅ Cập nhật backend config tự động

### Cách 2: Deploy từng bước

#### 2.1. Deploy contracts

```powershell
cd backend
python scripts/deploy_local.py
```

#### 2.2. Cập nhật frontend config

```powershell
python scripts/update_frontend_config.py
```

---

## 📝 Bước 3: Kiểm tra Deployment

### 3.1. Kiểm tra file deployment

```powershell
# Xem deployment summary
cat backend\deployments\localhost\deployment_summary.json
```

### 3.2. Verify contracts

```powershell
python scripts/verify_deployment.py
```

---

## 🔗 Bước 4: Cấu hình Frontend

### 4.1. Kiểm tra contract addresses

Mở file `frontend/src/config/contracts.js` và đảm bảo addresses đã được cập nhật:

```javascript
export const CONTRACT_ADDRESSES = {
  VotingToken: '0x...',      // Địa chỉ từ deployment
  VoterRegistry: '0x...',     // Địa chỉ từ deployment
  ElectionFactory: '0x...',   // Địa chỉ từ deployment
};
```

### 4.2. Cấu hình Network

Đảm bảo network config đúng:

```javascript
export const NETWORK_CONFIG = {
  localhost: {
    chainId: 1337,
    name: 'Localhost',
    rpcUrl: 'http://127.0.0.1:8545',
  },
};
```

---

## 🔧 Bước 5: Cấu hình Backend

### 5.1. Kiểm tra contract config

File `backend/api/contracts_config.json` đã được tạo tự động với contract addresses.

### 5.2. Cấu hình Database

Đảm bảo MySQL đã được setup và `.env` file có đúng thông tin:

```env
DATABASE_URL=mysql+pymysql://root:22521267@localhost:3306/voting_system?charset=utf8mb4
BLOCKCHAIN_RPC_URL=http://localhost:8545
```

---

## 🚀 Bước 6: Chạy Hệ thống

### 6.1. Start Backend

```powershell
cd backend
.\venv\Scripts\activate
python -m uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

Backend sẽ chạy tại: `http://localhost:8000`

### 6.2. Start Frontend

```powershell
cd frontend
npm run dev
```

Frontend sẽ chạy tại: `http://localhost:5173`

### 6.3. Kết nối MetaMask

1. Mở MetaMask
2. Thêm network mới:
   - Network Name: `Localhost 8545`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `1337`
   - Currency Symbol: `ETH`
3. Import account từ Ganache (sử dụng private key)

---

## ✅ Bước 7: Verify Kết nối

### 7.1. Test Backend API

```powershell
# Health check
curl http://localhost:8000/health

# API docs
# Mở browser: http://localhost:8000/docs
```

### 7.2. Test Frontend

1. Mở `http://localhost:5173`
2. Kết nối MetaMask
3. Thử các chức năng:
   - Đăng ký/Đăng nhập
   - KYC submission
   - Tạo election (admin)
   - Vote (voter)

---

## 🔍 Troubleshooting

### Lỗi: "No accounts available in Ganache"

**Giải pháp:**
- Đảm bảo Ganache đang chạy
- Kiểm tra RPC URL: `http://127.0.0.1:8545`
- Restart Ganache nếu cần

### Lỗi: "Insufficient funds"

**Giải pháp:**
- Kiểm tra account balance trong Ganache
- Đảm bảo account có đủ ETH để deploy

### Lỗi: "Contract not found"

**Giải pháp:**
- Kiểm tra contract addresses trong `frontend/src/config/contracts.js`
- Chạy lại `python scripts/update_frontend_config.py`

### Lỗi: "Network mismatch"

**Giải pháp:**
- Đảm bảo MetaMask đang kết nối đúng network (Chain ID: 1337)
- Kiểm tra RPC URL trong MetaMask

---

## 📊 Contract Addresses Template

Sau khi deploy, bạn sẽ có các addresses như sau:

```
VotingToken:    0x...
VoterRegistry:  0x...
ElectionFactory: 0x...
```

Các addresses này sẽ được tự động cập nhật vào:
- `frontend/src/config/contracts.js`
- `backend/api/contracts_config.json`
- `backend/deployments/localhost/deployment_summary.json`

---

## 🎯 Quick Start Commands

```powershell
# 1. Activate venv
cd backend
.\venv\Scripts\activate

# 2. Deploy all contracts
python scripts/deploy_all.py

# 3. Start backend (terminal 1)
python -m uvicorn api.main:app --reload

# 4. Start frontend (terminal 2)
cd ..\frontend
npm run dev
```

---

## 📚 Tài liệu tham khảo

- Smart Contracts: `backend/contracts/`
- Deployment Scripts: `backend/scripts/`
- Frontend Config: `frontend/src/config/contracts.js`
- Backend Config: `backend/api/contracts_config.json`

