-- Update auth_users table to use password_hash instead of password for security
ALTER TABLE auth_users RENAME COLUMN password TO password_hash;

-- Create a simple migration to handle password data format
-- Note: This migration only renames the column for security
-- The secure auth function will handle password hashing and verification