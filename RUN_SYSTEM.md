# 🚀 Hướng dẫn Chạy Hệ thống Sau khi Deploy

## ✅ Deployment đã hoàn thành!

**Contract Addresses:**
- VotingToken: `0x161Bff9Cdb34fBc7201d0E52Bff2e5257B411839`
- VoterRegistry: `0xe01F7d1a53FA3996e4cE3D1D851D96FF485b835c`
- ElectionFactory: `0x504E89ac21e69d107cae466133889aDFC06fEB97`

---

## 📋 Yêu cầu Trước khi Chạy

1. ✅ **Ganache đang chạy** trên `http://127.0.0.1:8545`
2. ✅ **MySQL Database** đã được setup và chạy
3. ✅ **Contracts đã được deploy** (đã xong)

---

## 🔧 Bước 1: Chạy Backend Server

### 1.1. Mở Terminal 1 (Backend)

```powershell
# Di chuyển đến thư mục backend
cd backend

# Kích hoạt virtual environment
.\venv\Scripts\activate

# Chạy FastAPI server
python -m uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

### 1.2. Kiểm tra Backend đang chạy

Mở browser và truy cập:
- **API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/health
- **Root:** http://localhost:8000

Bạn sẽ thấy:
```json
{
  "message": "Blockchain Voting System API",
  "version": "1.0.0",
  "docs": "/docs"
}
```

---

## 🎨 Bước 2: Chạy Frontend

### 2.1. Mở Terminal 2 (Frontend)

```powershell
# Di chuyển đến thư mục frontend
cd frontend

# Cài đặt dependencies (nếu chưa có)
npm install

# Chạy development server
npm run dev
```

### 2.2. Kiểm tra Frontend đang chạy

Frontend sẽ tự động mở tại: **http://localhost:5173**

---

## 🔗 Bước 3: Kết nối MetaMask

### 3.1. Thêm Network vào MetaMask

1. Mở **MetaMask Extension**
2. Click vào **Network dropdown** (góc trên bên phải)
3. Chọn **"Add Network"** hoặc **"Add a network manually"**
4. Điền thông tin:
   - **Network Name:** `Localhost 8545`
   - **RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `1337`
   - **Currency Symbol:** `ETH`
   - **Block Explorer URL:** (để trống)

5. Click **"Save"**

### 3.2. Import Account vào MetaMask

1. Click vào **Account icon** (góc trên bên phải)
2. Chọn **"Import Account"**
3. Paste **Private Key** từ Ganache:
   ```
   0xbfe471a937a9adaecaf860bdca9ff4d88ba5ea66dc130cfd3e0c81540514c717
   ```
4. Click **"Import"**

Bạn sẽ thấy account với **1000 ETH** (hoặc số dư còn lại sau khi deploy)

---

## ✅ Bước 4: Verify Kết nối

### 4.1. Kiểm tra Backend

```powershell
# Test API endpoint
curl http://localhost:8000/health

# Hoặc mở browser
# http://localhost:8000/docs
```

### 4.2. Kiểm tra Frontend

1. Mở **http://localhost:5173**
2. Click **"Connect Wallet"** hoặc **"Kết nối ví"**
3. Chọn **MetaMask**
4. Approve connection request
5. Kiểm tra wallet address hiển thị đúng

### 4.3. Kiểm tra Blockchain Connection

1. Trong Frontend, kiểm tra:
   - Wallet address hiển thị
   - Balance hiển thị
   - Network: Localhost 8545

---

## 🎯 Bước 5: Test Hệ thống

### 5.1. Test Authentication

1. Đăng ký tài khoản mới
2. Đăng nhập
3. Kiểm tra JWT token được lưu

### 5.2. Test KYC

1. Vào **KYC Center**
2. Điền form KYC
3. Upload documents
4. Submit KYC

### 5.3. Test Election (Admin)

1. Đăng nhập với role **ADMIN**
2. Vào **Election Management**
3. Tạo election mới
4. Thêm candidates

### 5.4. Test Voting (Voter)

1. Đăng nhập với role **VOTER**
2. Vào **Vote Flow**
3. Chọn election
4. Vote cho candidate

---

## 📊 Tổng quan Ports

| Service | Port | URL |
|---------|------|-----|
| Ganache | 8545 | http://127.0.0.1:8545 |
| Backend API | 8000 | http://localhost:8000 |
| Frontend | 5173 | http://localhost:5173 |
| IPFS (nếu có) | 5001 | http://127.0.0.1:5001 |

---

## 🔧 Troubleshooting

### Lỗi: "Cannot connect to backend"

**Giải pháp:**
- Kiểm tra backend đang chạy: `http://localhost:8000/health`
- Kiểm tra CORS settings trong `backend/api/main.py`
- Kiểm tra firewall không chặn port 8000

### Lỗi: "Cannot connect to blockchain"

**Giải pháp:**
- Kiểm tra Ganache đang chạy
- Kiểm tra MetaMask đang kết nối đúng network (Chain ID: 1337)
- Kiểm tra contract addresses trong `frontend/src/config/contracts.js`

### Lỗi: "Database connection failed"

**Giải pháp:**
- Kiểm tra MySQL đang chạy
- Kiểm tra `.env` file có đúng thông tin database
- Kiểm tra database `voting_system` đã được tạo

### Lỗi: "Module not found"

**Giải pháp:**
```powershell
# Backend
cd backend
.\venv\Scripts\activate
pip install -r requirements.txt

# Frontend
cd frontend
npm install
```

---

## 📝 Quick Start Commands

### Terminal 1 - Backend:
```powershell
cd backend
.\venv\Scripts\activate
python -m uvicorn api.main:app --reload
```

### Terminal 2 - Frontend:
```powershell
cd frontend
npm run dev
```

### Terminal 3 - Ganache (nếu chưa chạy):
```powershell
ganache -p 8545
```

---

## 🎉 Hoàn thành!

Sau khi chạy tất cả services, bạn có thể:

1. ✅ Truy cập Frontend: http://localhost:5173
2. ✅ Truy cập API Docs: http://localhost:8000/docs
3. ✅ Kết nối MetaMask với Localhost 8545
4. ✅ Bắt đầu test các chức năng

---

## 📚 Tài liệu tham khảo

- **API Documentation:** http://localhost:8000/docs
- **Contract Addresses:** `frontend/src/config/contracts.js`
- **Deployment Info:** `backend/deployments/localhost/deployment_summary.json`
- **Ganache Accounts:** `GANACHE_ACCOUNTS.md`

