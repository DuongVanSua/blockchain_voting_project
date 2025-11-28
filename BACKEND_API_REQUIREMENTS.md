# Backend API Requirements

## Tổng quan

Backend API server cần được xây dựng để xử lý business logic, quản lý database, và cung cấp các endpoints cho frontend.

---

## Cấu trúc Project

```
backend/
├── api/
│   ├── __init__.py
│   ├── main.py              # FastAPI app
│   ├── config.py            # Configuration
│   ├── database.py          # Database connection
│   ├── models/              # SQLAlchemy models
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── kyc.py
│   │   ├── election.py
│   │   └── vote.py
│   ├── schemas/             # Pydantic schemas
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── kyc.py
│   │   ├── election.py
│   │   └── vote.py
│   ├── routes/              # API routes
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── users.py
│   │   ├── kyc.py
│   │   ├── elections.py
│   │   ├── votes.py
│   │   └── ipfs.py
│   ├── services/            # Business logic
│   │   ├── __init__.py
│   │   ├── auth_service.py
│   │   ├── kyc_service.py
│   │   ├── election_service.py
│   │   ├── blockchain_service.py
│   │   ├── ipfs_service.py
│   │   └── email_service.py
│   └── middleware/           # Middleware
│       ├── __init__.py
│       ├── auth.py
│       └── cors.py
├── tests/                   # Tests
├── requirements.txt
└── .env.example
```

---

## API Endpoints

### Authentication

#### POST `/api/auth/register`
Đăng ký user mới

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "Nguyễn Văn A",
  "phone": "0123456789"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "Nguyễn Văn A",
    "role": "VOTER"
  },
  "token": "jwt_token_here"
}
```

#### POST `/api/auth/login`
Đăng nhập

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "user": { ... },
  "token": "jwt_token_here"
}
```

#### POST `/api/auth/logout`
Đăng xuất

#### POST `/api/auth/refresh`
Refresh JWT token

---

### KYC Management

#### POST `/api/kyc/submit`
Submit KYC application

**Request:**
```json
{
  "fullName": "Nguyễn Văn A",
  "nationalId": "123456789",
  "dateOfBirth": "1990-01-01",
  "address": "123 Đường ABC",
  "email": "user@example.com",
  "phone": "0123456789",
  "idFrontHash": "ipfs_hash_1",
  "idBackHash": "ipfs_hash_2",
  "photoHash": "ipfs_hash_3"
}
```

**Response:**
```json
{
  "success": true,
  "kycId": 1,
  "status": "PENDING",
  "transactionHash": "0x..."
}
```

#### GET `/api/kyc/status/:userId`
Get KYC status

#### POST `/api/kyc/approve/:kycId` (Admin only)
Approve KYC

**Request:**
```json
{
  "adminNotes": "Approved"
}
```

#### POST `/api/kyc/reject/:kycId` (Admin only)
Reject KYC

**Request:**
```json
{
  "reason": "Invalid document",
  "adminNotes": "Please resubmit"
}
```

#### GET `/api/kyc/pending` (Admin only)
Get pending KYC applications

---

### User Management

#### GET `/api/users`
Get all users (Admin only)

**Query params:**
- `page`: Page number
- `limit`: Items per page
- `role`: Filter by role
- `status`: Filter by status
- `search`: Search by name/email

#### GET `/api/users/:userId`
Get user details

#### PUT `/api/users/:userId`
Update user

#### DELETE `/api/users/:userId` (Admin only)
Delete user

#### POST `/api/users/:userId/block` (Admin only)
Block user

#### POST `/api/users/:userId/unblock` (Admin only)
Unblock user

---

### Election Management

#### GET `/api/elections`
Get all elections

**Query params:**
- `status`: Filter by status (upcoming, live, closed)
- `page`: Page number
- `limit`: Items per page

#### GET `/api/elections/:electionId`
Get election details

#### POST `/api/elections` (Admin only)
Create election

**Request:**
```json
{
  "title": "Bầu cử Tổng thống 2024",
  "description": "Mô tả cuộc bầu cử",
  "electionType": "PRESIDENTIAL",
  "startTime": 1704067200,
  "endTime": 1704153600,
  "candidates": [
    {
      "name": "Nguyễn Văn A",
      "party": "Đảng ABC",
      "bio": "Tiểu sử",
      "imageHash": "ipfs_hash"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "election": {
    "id": 1,
    "title": "Bầu cử Tổng thống 2024",
    "contractAddress": "0x...",
    "transactionHash": "0x..."
  }
}
```

#### PUT `/api/elections/:electionId` (Admin only)
Update election

#### DELETE `/api/elections/:electionId` (Admin only)
Delete election

---

### Vote Management

#### GET `/api/votes`
Get vote history

**Query params:**
- `userId`: Filter by user
- `electionId`: Filter by election
- `page`: Page number
- `limit`: Items per page

#### GET `/api/votes/:voteId`
Get vote details

#### POST `/api/votes/verify`
Verify vote transaction

**Request:**
```json
{
  "transactionHash": "0x...",
  "electionAddress": "0x..."
}
```

**Response:**
```json
{
  "success": true,
  "valid": true,
  "vote": {
    "voter": "0x...",
    "candidate": 1,
    "timestamp": 1704067200
  }
}
```

---

### IPFS Management

#### POST `/api/ipfs/upload`
Upload file to IPFS

**Request:** Multipart form data
- `file`: File to upload
- `encrypt`: Boolean (optional)

**Response:**
```json
{
  "success": true,
  "hash": "Qm...",
  "gatewayUrl": "https://ipfs.io/ipfs/Qm..."
}
```

#### GET `/api/ipfs/:hash`
Get file from IPFS

#### POST `/api/ipfs/pin/:hash`
Pin content to IPFS

#### POST `/api/ipfs/unpin/:hash`
Unpin content from IPFS

---

### Analytics & Reports

#### GET `/api/analytics/dashboard`
Get dashboard statistics

**Response:**
```json
{
  "totalUsers": 1000,
  "verifiedVoters": 800,
  "totalElections": 10,
  "totalVotes": 5000,
  "activeElections": 2
}
```

#### GET `/api/analytics/elections/:electionId`
Get election analytics

#### GET `/api/analytics/users/:userId`
Get user activity

---

## Database Models

### User
```python
class User(Base):
    id: int (PK)
    email: str (unique)
    password_hash: str
    name: str
    phone: str
    role: str (VOTER, ADMIN, AUDITOR)
    wallet_address: str (nullable)
    kyc_status: str (NONE, PENDING, APPROVED, REJECTED)
    is_active: bool
    is_blocked: bool
    created_at: datetime
    updated_at: datetime
```

### KYCSubmission
```python
class KYCSubmission(Base):
    id: int (PK)
    user_id: int (FK -> User)
    national_id: str
    full_name: str
    date_of_birth: date
    address: str
    ipfs_hash: str
    status: str (PENDING, APPROVED, REJECTED)
    admin_notes: str (nullable)
    rejected_reason: str (nullable)
    transaction_hash: str (nullable)
    submitted_at: datetime
    reviewed_at: datetime (nullable)
    reviewed_by: int (FK -> User, nullable)
```

### Election
```python
class Election(Base):
    id: int (PK)
    title: str
    description: str
    election_type: str
    contract_address: str (unique)
    start_time: datetime
    end_time: datetime
    status: str (UPCOMING, LIVE, CLOSED)
    created_by: int (FK -> User)
    created_at: datetime
    updated_at: datetime
```

### Vote
```python
class Vote(Base):
    id: int (PK)
    election_id: int (FK -> Election)
    user_id: int (FK -> User)
    voter_address: str
    candidate_id: int
    transaction_hash: str (unique)
    receipt_ipfs_hash: str (nullable)
    timestamp: datetime
    created_at: datetime
```

### ActivityLog
```python
class ActivityLog(Base):
    id: int (PK)
    user_id: int (FK -> User, nullable)
    action: str
    details: json
    ip_address: str
    user_agent: str
    timestamp: datetime
```

---

## Security Requirements

1. **JWT Authentication**
   - Access token (15 minutes)
   - Refresh token (7 days)
   - Token rotation

2. **Password Security**
   - bcrypt hashing
   - Minimum 8 characters
   - Complexity requirements

3. **Rate Limiting**
   - 100 requests/minute per IP
   - 10 requests/minute for auth endpoints

4. **CORS**
   - Allow only frontend domain
   - Credentials: true

5. **Input Validation**
   - Pydantic schemas
   - Sanitize all inputs
   - SQL injection protection

---

## Environment Variables

```env
# Database
DATABASE_URL=sqlite:///./voting_system.db
# or
DATABASE_URL=postgresql://user:password@localhost/voting_system

# JWT
JWT_SECRET_KEY=your-secret-key
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=15
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# Blockchain
BLOCKCHAIN_RPC_URL=http://localhost:8545
PRIVATE_KEY=your-private-key

# IPFS
IPFS_API_URL=http://localhost:5001
IPFS_GATEWAY_URL=https://ipfs.io/ipfs/

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-password
EMAIL_FROM=noreply@votingsystem.com

# Security
CORS_ORIGINS=http://localhost:5173
RATE_LIMIT_PER_MINUTE=100
```

---

## Dependencies

```txt
fastapi==0.104.1
uvicorn[standard]==0.24.0
sqlalchemy==2.0.23
alembic==1.12.1
pydantic==2.5.0
pydantic-settings==2.1.0
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
python-multipart==0.0.6
ipfshttpclient==0.8.0a2
web3==6.11.3
python-dotenv==1.0.0
pytest==7.4.3
pytest-asyncio==0.21.1
httpx==0.25.2
```

---

## Next Steps

1. Setup FastAPI project structure
2. Create database models
3. Implement authentication
4. Create API endpoints
5. Add IPFS integration
6. Add email service
7. Write tests
8. Add API documentation

