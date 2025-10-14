-- Create project_versions table with integer user_id to match users table
CREATE TABLE IF NOT EXISTS project_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER NOT NULL,
  project_name VARCHAR(255) NOT NULL,
  version_number INTEGER NOT NULL,
  message_id VARCHAR(255),
  files JSONB NOT NULL DEFAULT '[]'::jsonb,
  changed_files TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, project_name, version_number)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS project_versions_user_id_idx ON project_versions(user_id);
CREATE INDEX IF NOT EXISTS project_versions_project_name_idx ON project_versions(project_name);
CREATE INDEX IF NOT EXISTS project_versions_version_number_idx ON project_versions(version_number);
CREATE INDEX IF NOT EXISTS project_versions_message_id_idx ON project_versions(message_id);
CREATE INDEX IF NOT EXISTS project_versions_created_at_idx ON project_versions(created_at);

-- Add foreign key constraint
ALTER TABLE project_versions 
ADD CONSTRAINT project_versions_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
