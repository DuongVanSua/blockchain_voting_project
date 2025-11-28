# Database Setup Guide

## MySQL Database Setup

### 1. Tạo Database bằng MySQL Workbench

1. Mở MySQL Workbench
2. Kết nối với MySQL server
3. Mở file `schema.sql`
4. Chạy toàn bộ script (Ctrl+Shift+Enter hoặc click Execute)
5. Database `voting_system` sẽ được tạo cùng với tất cả các bảng

### 2. Tạo Database bằng Command Line

```bash
mysql -u root -p < database/schema.sql
```

### 3. Cấu hình Connection String

Cập nhật file `.env` trong thư mục `backend/`:

```env
DATABASE_URL=mysql+pymysql://root:22521267@localhost:3306/voting_system?charset=utf8mb4
```

**Lưu ý:** Thay đổi username và password nếu khác với cấu hình của bạn.

Hoặc với mysqlclient:

```env
DATABASE_URL=mysql://username:password@localhost:3306/voting_system?charset=utf8mb4
```

### 4. Install MySQL Driver

```bash
# Option 1: PyMySQL (Pure Python, dễ cài đặt)
pip install pymysql

# Option 2: mysqlclient (Nhanh hơn, cần MySQL client libraries)
pip install mysqlclient
```

### 5. Cấu trúc Database

#### Tables:
- **users** - Thông tin người dùng
- **kyc_submissions** - Đăng ký KYC
- **elections** - Cuộc bầu cử
- **votes** - Phiếu bầu
- **activity_logs** - Log hoạt động

#### Indexes:
- Tất cả các foreign keys đã được index
- Các trường thường query đã được index
- Unique constraints cho email, wallet_address, transaction_hash

#### Foreign Keys:
- `kyc_submissions.user_id` → `users.id`
- `kyc_submissions.reviewed_by` → `users.id`
- `elections.created_by` → `users.id`
- `votes.election_id` → `elections.id`
- `votes.user_id` → `users.id`
- `activity_logs.user_id` → `users.id`

### 6. Reset Database

Nếu cần reset database:

```sql
DROP DATABASE IF EXISTS voting_system;
-- Sau đó chạy lại schema.sql
```

### 7. Backup Database

```bash
mysqldump -u username -p voting_system > backup.sql
```

### 8. Restore Database

```bash
mysql -u username -p voting_system < backup.sql
```

## Notes

- Database sử dụng UTF8MB4 để hỗ trợ emoji và ký tự đặc biệt
- Tất cả timestamps sử dụng DATETIME với timezone
- Foreign keys có CASCADE hoặc SET NULL tùy theo logic nghiệp vụ
- Unique constraints đảm bảo tính toàn vẹn dữ liệu

