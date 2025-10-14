-- Drop existing table if it exists (be careful in production!)
DROP TABLE IF EXISTS env_variables;

-- Create env_variables table for storing project-specific environment variables
CREATE TABLE IF NOT EXISTS env_variables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id INTEGER NOT NULL,
    project_id VARCHAR(255), -- NULL means global env vars, otherwise project-specific
    key VARCHAR(255) NOT NULL,
    value TEXT NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'other',
    is_secret BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure unique keys per user per project
    UNIQUE(user_id, project_id, key),
    
    -- Foreign key to users table
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_env_variables_user_id ON env_variables(user_id);
CREATE INDEX IF NOT EXISTS idx_env_variables_project_id ON env_variables(project_id);
CREATE INDEX IF NOT EXISTS idx_env_variables_category ON env_variables(category);
CREATE INDEX IF NOT EXISTS idx_env_variables_user_project ON env_variables(user_id, project_id);

-- Verify table creation
SELECT 'env_variables table created successfully with project support' as status;

-- Show table structure
\d env_variables;
