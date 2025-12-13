-- Migration: Update schema for IPFS-only elections
-- Date: 2025-12-11
-- Description: Elections are now stored only in IPFS and blockchain, not in database
--               Votes table needs to reference contract_address instead of election_id

USE voting_system;

-- Step 1: Add election_contract_address column to votes table
SET @col_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'voting_system' 
    AND TABLE_NAME = 'votes' 
    AND COLUMN_NAME = 'election_contract_address'
);

SET @sql = IF(@col_exists = 0,
    'ALTER TABLE votes ADD COLUMN election_contract_address VARCHAR(255) NULL AFTER election_id',
    'SELECT "Column election_contract_address already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Step 2: Migrate existing data (if any)
-- Update votes to use contract_address from elections table
UPDATE votes v
INNER JOIN elections e ON v.election_id = e.id
SET v.election_contract_address = e.contract_address
WHERE e.contract_address IS NOT NULL;

-- Step 3: Make election_contract_address NOT NULL and add index
-- First, set default for any NULL values
UPDATE votes 
SET election_contract_address = '0x0000000000000000000000000000000000000000'
WHERE election_contract_address IS NULL;

ALTER TABLE votes 
MODIFY COLUMN election_contract_address VARCHAR(255) NOT NULL;

-- Check if index exists before creating
SET @idx_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = 'voting_system' 
    AND TABLE_NAME = 'votes' 
    AND INDEX_NAME = 'idx_election_contract_address'
);

SET @sql = IF(@idx_exists = 0,
    'CREATE INDEX idx_election_contract_address ON votes(election_contract_address)',
    'SELECT "Index idx_election_contract_address already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Step 4: Remove foreign key constraint from votes to elections
-- Note: MySQL doesn't support "IF EXISTS" for DROP FOREIGN KEY, so we need to check first
-- Run this manually if needed:
-- ALTER TABLE votes DROP FOREIGN KEY votes_ibfk_1;

-- Step 5: Make election_id nullable (for backward compatibility, can be removed later)
ALTER TABLE votes 
MODIFY COLUMN election_id INT NULL;

-- Step 6: Update unique constraint to use contract_address instead of election_id
-- Drop old unique constraint if it exists
SET @idx_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = 'voting_system' 
    AND TABLE_NAME = 'votes' 
    AND INDEX_NAME = 'uk_votes_user_election'
);

SET @sql = IF(@idx_exists > 0,
    'ALTER TABLE votes DROP INDEX uk_votes_user_election',
    'SELECT "Index uk_votes_user_election does not exist" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add new unique constraint using contract_address (check if exists first)
SET @uk_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = 'voting_system' 
    AND TABLE_NAME = 'votes' 
    AND INDEX_NAME = 'uk_votes_user_election_contract'
);

SET @sql = IF(@uk_exists = 0,
    'ALTER TABLE votes ADD UNIQUE KEY uk_votes_user_election_contract (user_id, election_contract_address)',
    'SELECT "Unique key uk_votes_user_election_contract already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Step 7: Elections table is now optional - can be kept for reference or removed
-- If you want to keep it for backward compatibility, make it optional
-- If you want to remove it completely, uncomment the following:
-- ALTER TABLE votes DROP COLUMN election_id;
-- DROP TABLE IF EXISTS elections;

-- Note: elections table can still exist for reference but is not required
-- All election data is now stored in IPFS and blockchain

SELECT 'Migration completed: Votes table updated to use contract_address' AS message;

