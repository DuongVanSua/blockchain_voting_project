# Database Configuration - Cấu hình Database

## Thông tin Database hiện tại

- **Database Name:** `voting_system`
- **Username:** `root`
- **Password:** `22521267`
- **Host:** `localhost`
- **Port:** `3306`
- **Connection String:** `mysql+pymysql://root:22521267@localhost:3306/voting_system?charset=utf8mb4`

---

## Cấu hình Connection

### Cách 1: Sử dụng file .env (Khuyến nghị)

1. Tạo file `.env` trong thư mục `backend/`:
   ```bash
   copy .env.example .env
   ```

2. File `.env` đã được cấu hình sẵn với thông tin database của bạn:
   ```env
   DATABASE_URL=mysql+pymysql://root:22521267@localhost:3306/voting_system?charset=utf8mb4
   ```

### Cách 2: Sử dụng default trong config.py

File `api/config.py` đã có default connection string:
```python
DATABASE_URL: str = "mysql+pymysql://root:22521267@localhost:3306/voting_system?charset=utf8mb4"
```

---

## Test Connection

### Cách 1: Sử dụng script tự động
```bash
test_db.bat
```

### Cách 2: Thủ công
```bash
# Kích hoạt virtual environment
venv\Scripts\activate

# Chạy test script
python test_db_connection.py
```

Script sẽ kiểm tra:
- ✅ Kết nối database
- ✅ Tên database
- ✅ Danh sách tables
- ✅ MySQL version

---

## Troubleshooting

### Lỗi: "Can't connect to MySQL server"

**Nguyên nhân:** MySQL server chưa chạy

**Giải pháp:**
```bash
# Windows - Mở Services
services.msc
# Tìm MySQL và Start service

# Hoặc từ command line
net start MySQL80
```

### Lỗi: "Access denied for user 'root'@'localhost'"

**Nguyên nhân:** Username/password sai

**Giải pháp:**
1. Kiểm tra lại password trong `.env`
2. Hoặc đổi password MySQL:
   ```sql
   ALTER USER 'root'@'localhost' IDENTIFIED BY '22521267';
   FLUSH PRIVILEGES;
   ```

### Lỗi: "Unknown database 'voting_system'"

**Nguyên nhân:** Database chưa được tạo

**Giải pháp:**
1. Mở MySQL Workbench
2. Chạy script `database/schema.sql`
3. Hoặc tạo database thủ công:
   ```sql
   CREATE DATABASE voting_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

### Lỗi: "No module named 'pymysql'"

**Nguyên nhân:** Chưa install pymysql

**Giải pháp:**
```bash
venv\Scripts\activate
pip install pymysql
```

---

## Files liên quan

1. **`.env`** - Environment variables (tạo từ `.env.example`)
2. **`api/config.py`** - Default configuration
3. **`api/database.py`** - Database connection logic
4. **`test_db_connection.py`** - Script test connection
5. **`test_db.bat`** - Batch script để test

---

## Next Steps

Sau khi cấu hình xong:

1. ✅ Test connection: `test_db.bat`
2. ✅ Chạy server: `uvicorn api.main:app --reload`
3. ✅ Kiểm tra API: http://localhost:8000/docs

---

## Security Notes

⚠️ **Lưu ý bảo mật:**
- File `.env` chứa password, **KHÔNG** commit vào git
- File `.env.example` là template, không có password thật
- Trong production, sử dụng environment variables hoặc secret management

