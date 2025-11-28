# 🚀 Các Lệnh Deploy Smart Contracts

## ⚡ Quick Deploy (Khuyến nghị)

```powershell
# 1. Kích hoạt virtual environment
cd backend
.\venv\Scripts\activate

# 2. Deploy tất cả contracts và cập nhật config tự động
python scripts/deploy_all.py
```

Script này sẽ tự động:
- ✅ Deploy VotingToken
- ✅ Deploy VoterRegistry  
- ✅ Deploy ElectionFactory
- ✅ Cập nhật frontend config
- ✅ Cập nhật backend config
- ✅ Lưu deployment summary

---

## 📋 Deploy Từng Bước

### Bước 1: Deploy Contracts

```powershell
cd backend
.\venv\Scripts\activate
python scripts/deploy_local.py
```

### Bước 2: Cập nhật Frontend Config

```powershell
python scripts/update_frontend_config.py
```

---

## 🔍 Verify Deployment

```powershell
# Kiểm tra deployment summary
python scripts/verify_deployment.py

# Hoặc xem file trực tiếp
cat deployments\localhost\deployment_summary.json
```

---

## 📝 Contract Addresses (Sau khi deploy)

Sau khi deploy thành công, bạn sẽ có các addresses:

```
VotingToken:    0x...
VoterRegistry:  0x...
ElectionFactory: 0x...
```

Các addresses này sẽ được tự động cập nhật vào:
- `frontend/src/config/contracts.js`
- `backend/api/contracts_config.json`

---

## ⚠️ Lưu ý Quan trọng

1. **Đảm bảo Ganache đang chạy** trên `http://127.0.0.1:8545`
2. **Chain ID phải là 1337** cho localhost
3. **Account phải có đủ ETH** để deploy (Ganache cung cấp sẵn)
4. **Sau khi deploy**, restart frontend và backend để load config mới

---

## 🎯 Sau khi Deploy

### 1. Start Backend

```powershell
cd backend
.\venv\Scripts\activate
python -m uvicorn api.main:app --reload
```

### 2. Start Frontend

```powershell
cd frontend
npm run dev
```

### 3. Kết nối MetaMask

- Network: Localhost 8545
- RPC URL: `http://127.0.0.1:8545`
- Chain ID: `1337`
- Import account từ Ganache

---

## 🔧 Troubleshooting

### Lỗi: "No accounts available"
→ Kiểm tra Ganache đang chạy

### Lỗi: "Insufficient funds"
→ Kiểm tra account balance trong Ganache

### Lỗi: "Connection refused"
→ Kiểm tra RPC URL: `http://127.0.0.1:8545`

---

## 📚 Chi tiết

Xem file `DEPLOYMENT_GUIDE.md` để biết hướng dẫn chi tiết.

