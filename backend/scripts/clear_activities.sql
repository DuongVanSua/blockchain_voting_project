-- Script to clear all activity logs
-- Run this in MySQL to remove all old/mock activities

USE voting_system;

-- Delete all activities
DELETE FROM activity_logs;

-- Reset auto increment
ALTER TABLE activity_logs AUTO_INCREMENT = 1;

SELECT 'All activity logs cleared successfully!' AS message;

