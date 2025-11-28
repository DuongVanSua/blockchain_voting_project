-- =====================================================
-- Update Password Hashes in Database
-- =====================================================
-- Script này cập nhật password hashes cho users đã có trong database
-- Chạy sau khi đã insert sample data
-- =====================================================

USE voting_system;

-- =====================================================
-- Update Password Hashes
-- =====================================================
-- These hashes are generated using bcrypt for the passwords:
-- admin123, voter123, auditor123

-- Admin user (password: admin123)
UPDATE users 
SET password_hash = '$2b$12$BHvroZSGK305tuXkVWsm4u1PkpkJM2vlMxH9H7xeSyEWimJhceNYW'
WHERE email = 'admin@votingsystem.com';

-- Voter users (password: voter123)
UPDATE users 
SET password_hash = '$2b$12$/bHyMBsJaHHwUVrUe8eUzOJqmNATaY/0cyfy1neqpVSpb4ZrwZJpG'
WHERE email IN ('voter1@example.com', 'voter2@example.com', 'voter3@example.com');

-- Auditor user (password: auditor123)
UPDATE users 
SET password_hash = '$2b$12$M5Tdf0rx6X3foNcrHhQI9uUd9fOmtLbXCZI2qKCfqN6Da0zz1aAze'
WHERE email = 'auditor@votingsystem.com';

-- =====================================================
-- Verify Updates
-- =====================================================
SELECT email, name, role, 
       CASE 
           WHEN password_hash LIKE '$2b$12$%' THEN 'Valid bcrypt hash'
           ELSE 'Invalid hash'
       END AS hash_status
FROM users
WHERE email IN (
    'admin@votingsystem.com',
    'voter1@example.com',
    'voter2@example.com',
    'voter3@example.com',
    'auditor@votingsystem.com'
);

SELECT 'Password hashes updated successfully!' AS message;

