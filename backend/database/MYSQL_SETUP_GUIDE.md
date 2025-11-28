# MySQL Setup Guide - Hướng dẫn cài đặt MySQL

## Bước 1: Cài đặt MySQL

### Windows
1. Download MySQL Installer từ: https://dev.mysql.com/downloads/installer/
2. Chọn "MySQL Server" và "MySQL Workbench"
3. Cài đặt và thiết lập root password

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install mysql-server
sudo mysql_secure_installation
```

### Mac
```bash
brew install mysql
brew services start mysql
```

## Bước 2: Tạo Database bằng MySQL Workbench

### Cách 1: Sử dụng MySQL Workbench (Khuyến nghị)

1. **Mở MySQL Workbench**
   - Kết nối với MySQL server (thường là `localhost:3306`)
   - Nhập username và password (thường là `root` và password bạn đã set)

2. **Mở file SQL script**
   - File → Open SQL Script
   - Chọn file `backend/database/schema.sql`

3. **Chạy script**
   - Click nút "Execute" (⚡) hoặc nhấn `Ctrl+Shift+Enter`
   - Đợi script chạy xong
   - Kiểm tra kết quả trong tab "Result Grid"

4. **Kiểm tra database đã tạo**
   - Trong Navigator panel, click "Refresh" (🔄)
   - Mở rộng "Schemas"
   - Bạn sẽ thấy database `voting_system` với các tables:
     - users
     - kyc_submissions
     - elections
     - votes
     - activity_logs

### Cách 2: Sử dụng Command Line

```bash
# Kết nối MySQL
mysql -u root -p

# Chạy script
source /path/to/backend/database/schema.sql

# Hoặc
mysql -u root -p < backend/database/schema.sql
```

## Bước 3: Cấu hình Backend

### 1. Install MySQL Driver

```bash
cd backend
pip install pymysql
```

### 2. Tạo file `.env`

Tạo file `.env` trong thư mục `backend/`:

```env
# Database Configuration
DATABASE_URL=mysql+pymysql://root:22521267@localhost:3306/voting_system?charset=utf8mb4

# Thông tin database hiện tại:
# - Username: root
# - Password: 22521267
# - Host: localhost
# - Port: 3306
# - Database: voting_system
```

### 3. Test Connection

Chạy server để test:

```bash
cd backend
python -m uvicorn api.main:app --reload
```

Nếu không có lỗi, database đã kết nối thành công!

## Bước 4: Insert Sample Data (Tùy chọn)

Nếu muốn test với dữ liệu mẫu:

1. Mở file `backend/database/insert_sample_data.sql` trong MySQL Workbench
2. Chạy script (Execute)
3. Kiểm tra dữ liệu đã được insert

## Troubleshooting

### Lỗi: "Access denied for user"

**Nguyên nhân**: Username/password sai hoặc user không có quyền

**Giải pháp**:
```sql
-- Tạo user mới với quyền đầy đủ
CREATE USER 'voting_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON voting_system.* TO 'voting_user'@'localhost';
FLUSH PRIVILEGES;
```

Sau đó cập nhật `.env`:
```env
DATABASE_URL=mysql+pymysql://voting_user:your_password@localhost:3306/voting_system?charset=utf8mb4
```

### Lỗi: "Unknown database 'voting_system'"

**Nguyên nhân**: Database chưa được tạo

**Giải pháp**: Chạy lại `schema.sql` script

### Lỗi: "Table already exists"

**Nguyên nhân**: Database đã tồn tại

**Giải pháp**: 
- Xóa database cũ: Chạy `drop_database.sql`
- Hoặc sử dụng `CREATE TABLE IF NOT EXISTS` (đã có trong script)

### Lỗi: "Can't connect to MySQL server"

**Nguyên nhân**: MySQL server chưa chạy

**Giải pháp**:
```bash
# Windows
# Mở Services, tìm MySQL và Start

# Linux
sudo systemctl start mysql

# Mac
brew services start mysql
```

## Cấu trúc Database

### Tables Overview

1. **users** - Thông tin người dùng
   - id, email, password_hash, name, phone
   - role (VOTER, ADMIN, AUDITOR, SUPER_ADMIN)
   - wallet_address, kyc_status
   - is_active, is_blocked
   - created_at, updated_at

2. **kyc_submissions** - Đăng ký KYC
   - user_id, national_id, full_name, date_of_birth
   - address, email, phone
   - id_front_hash, id_back_hash, photo_hash
   - ipfs_hash, status, admin_notes
   - transaction_hash, submitted_at, reviewed_at

3. **elections** - Cuộc bầu cử
   - id, title, description, election_type
   - contract_address, start_time, end_time
   - status, created_by
   - created_at, updated_at

4. **votes** - Phiếu bầu
   - election_id, user_id, voter_address
   - candidate_id, transaction_hash
   - receipt_ipfs_hash, timestamp

5. **activity_logs** - Log hoạt động
   - user_id, action, details (JSON)
   - ip_address, user_agent, timestamp

### Indexes

Tất cả các foreign keys và các trường thường query đã được index để tối ưu performance.

### Foreign Key Constraints

- `kyc_submissions.user_id` → `users.id` (CASCADE)
- `kyc_submissions.reviewed_by` → `users.id` (SET NULL)
- `elections.created_by` → `users.id` (RESTRICT)
- `votes.election_id` → `elections.id` (CASCADE)
- `votes.user_id` → `users.id` (CASCADE)
- `activity_logs.user_id` → `users.id` (SET NULL)

## Backup & Restore

### Backup Database

```bash
mysqldump -u root -p voting_system > backup_$(date +%Y%m%d).sql
```

### Restore Database

```bash
mysql -u root -p voting_system < backup_20240101.sql
```

## Performance Tips

1. **Connection Pooling**: Đã được cấu hình trong `database.py`
2. **Indexes**: Tất cả foreign keys và trường thường query đã được index
3. **Character Set**: Sử dụng utf8mb4 để hỗ trợ emoji và ký tự đặc biệt
4. **Engine**: Sử dụng InnoDB cho transaction support

## Security Best Practices

1. **Không dùng root user trong production**
   - Tạo user riêng với quyền hạn chế
   - Chỉ grant quyền cần thiết

2. **Password Security**
   - Sử dụng password mạnh
   - Không commit `.env` file vào git

3. **Network Security**
   - Chỉ cho phép kết nối từ localhost trong development
   - Sử dụng SSL trong production

4. **Backup Regular**
   - Tự động backup database hàng ngày
   - Lưu backup ở nơi an toàn

## Next Steps

Sau khi setup xong database:

1. ✅ Test connection với backend API
2. ✅ Test các endpoints trong Swagger UI
3. ✅ Insert sample data để test
4. ✅ Kết nối frontend với backend API

