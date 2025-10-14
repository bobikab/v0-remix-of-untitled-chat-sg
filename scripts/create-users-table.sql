-- Check if the users table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public'
  AND table_name = 'users'
);

-- Create users table if it doesn't exist
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create index on email for faster lookups
CREATE INDEX IF NOT EXISTS users_email_idx ON users(email);

-- Sample insert for testing (commented out for safety)
-- INSERT INTO users (email, password_hash) 
-- VALUES ('test@example.com', '$2a$12$k8Y1Ej3kO5AzQzANF6HbkOtcBCNwAgSJ0dKUZB3Nux1iPxhkHJJmC');
-- Password is 'password123'
