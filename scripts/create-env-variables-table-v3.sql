-- Drop the table if it exists to start fresh
DROP TABLE IF EXISTS env_variables;

-- Create the env_variables table with correct structure
CREATE TABLE env_variables (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    project_id VARCHAR(255) NULL,
    key VARCHAR(255) NOT NULL,
    value TEXT NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'other',
    is_secret BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraint (assuming users table exists)
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Unique constraint to prevent duplicate keys per user/project combination
    UNIQUE(user_id, project_id, key)
);

-- Create indexes for better performance
CREATE INDEX idx_env_variables_user_id ON env_variables(user_id);
CREATE INDEX idx_env_variables_project_id ON env_variables(project_id);
CREATE INDEX idx_env_variables_category ON env_variables(category);

-- Insert some sample data for testing (optional)
-- You can remove this section if you don't want sample data
INSERT INTO env_variables (user_id, project_id, key, value, description, category, is_secret) VALUES
(1, NULL, 'OPENAI_API_KEY', 'sk-test-key-here', 'OpenAI API key for GPT models', 'ai', true),
(1, NULL, 'DATABASE_URL', 'postgresql://localhost:5432/mydb', 'Primary database connection', 'database', true),
(1, 'project-123', 'PROJECT_SPECIFIC_KEY', 'project-value', 'Project specific configuration', 'other', false);
