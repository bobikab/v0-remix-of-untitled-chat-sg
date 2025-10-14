-- This will create the env_variables table in your database
-- Create env_variables table for storing user environment variables
CREATE TABLE IF NOT EXISTS env_variables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(255) NOT NULL,
    key VARCHAR(255) NOT NULL,
    value TEXT NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'other',
    is_secret BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure unique keys per user
    UNIQUE(user_id, key)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_env_variables_user_id ON env_variables(user_id);
CREATE INDEX IF NOT EXISTS idx_env_variables_category ON env_variables(category);

-- Add some sample data for testing (optional)
-- INSERT INTO env_variables (user_id, key, value, description, category, is_secret) 
-- VALUES 
--     ('test-user', 'OPENAI_API_KEY', 'sk-test-key', 'OpenAI API key for GPT models', 'ai', true),
--     ('test-user', 'DATABASE_URL', 'postgresql://localhost:5432/mydb', 'Main database connection', 'database', true);

-- Verify table creation
SELECT 'env_variables table created successfully' as status;
