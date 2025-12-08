-- Script to reset system wallet for SUPER_ADMIN
-- Use this if encryption key changed and wallet cannot be decrypted

-- Delete system wallet
DELETE FROM system_wallets WHERE user_id = 1;

-- Clear wallet address from user table
UPDATE users SET wallet_address = NULL WHERE id = 1 AND role = 'SUPER_ADMIN';

-- Verify
SELECT * FROM system_wallets WHERE user_id = 1;
SELECT id, username, role, wallet_address FROM users WHERE id = 1;

