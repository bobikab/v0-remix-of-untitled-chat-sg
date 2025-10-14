-- Drop existing tables if they exist to avoid conflicts
DROP TABLE IF EXISTS user_prompt_usage;
DROP TABLE IF EXISTS subscription_limits;
DROP TABLE IF EXISTS admin_users;

-- Create admin_users table
CREATE TABLE admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'admin',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create subscription_limits table
CREATE TABLE subscription_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_name VARCHAR(50) UNIQUE NOT NULL,
    daily_limit INTEGER NOT NULL DEFAULT 10,
    monthly_limit INTEGER NOT NULL DEFAULT 300,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_prompt_usage table
CREATE TABLE user_prompt_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email VARCHAR(255) NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    daily_count INTEGER DEFAULT 0,
    monthly_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_email, date)
);

-- Insert default admin user (password: admin123)
INSERT INTO admin_users (email, password_hash, name, role) 
VALUES (
    'admin@example.com', 
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9qm', 
    'Admin User', 
    'super_admin'
);

-- Insert default subscription limits
INSERT INTO subscription_limits (plan_name, daily_limit, monthly_limit) VALUES
    ('free', 10, 300),
    ('plus', 100, 3000),
    ('pro', 500, 15000),
    ('team', 1000, 30000);

-- Create indexes for better performance
CREATE INDEX idx_user_prompt_usage_email_date ON user_prompt_usage(user_email, date);
CREATE INDEX idx_admin_users_email ON admin_users(email);
CREATE INDEX idx_subscription_limits_plan ON subscription_limits(plan_name);
