# ⚡ Quick Start - Chạy Hệ thống

## 🚀 3 Bước Đơn giản

### 1️⃣ Chạy Backend (Terminal 1)

```powershell
cd backend
.\venv\Scripts\activate
python -m uvicorn api.main:app --reload
```

✅ Backend chạy tại: **http://localhost:8000**

---

### 2️⃣ Chạy Frontend (Terminal 2)

```powershell
cd frontend
npm run dev
```

✅ Frontend chạy tại: **http://localhost:5173**

---

### 3️⃣ Kết nối MetaMask

1. **Thêm Network:**
   - Network Name: `Localhost 8545`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `1337`

2. **Import Account:**
   - Private Key: `0xbfe471a937a9adaecaf860bdca9ff4d88ba5ea66dc130cfd3e0c81540514c717`

---

## ✅ Kiểm tra

- Backend: http://localhost:8000/health
- Frontend: http://localhost:5173
- API Docs: http://localhost:8000/docs

---

## 📋 Contract Addresses (Đã deploy)

- **VotingToken:** `0x161Bff9Cdb34fBc7201d0E52Bff2e5257B411839`
- **VoterRegistry:** `0xe01F7d1a53FA3996e4cE3D1D851D96FF485b835c`
- **ElectionFactory:** `0x504E89ac21e69d107cae466133889aDFC06fEB97`

---

Xem `RUN_SYSTEM.md` để biết hướng dẫn chi tiết!

