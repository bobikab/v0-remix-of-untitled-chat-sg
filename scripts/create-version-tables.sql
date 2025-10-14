-- Create project_versions table to store code versions
CREATE TABLE IF NOT EXISTS project_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  project_name VARCHAR(255) NOT NULL,
  version_number INTEGER NOT NULL,
  message_id VARCHAR(255),
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  files JSONB NOT NULL DEFAULT '[]'::jsonb,
  changed_files TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS project_versions_user_id_idx ON project_versions(user_id);
CREATE INDEX IF NOT EXISTS project_versions_project_name_idx ON project_versions(project_name);
CREATE INDEX IF NOT EXISTS project_versions_version_number_idx ON project_versions(version_number);
CREATE INDEX IF NOT EXISTS project_versions_timestamp_idx ON project_versions(timestamp);

-- Create unique constraint for user + project + version
CREATE UNIQUE INDEX IF NOT EXISTS project_versions_unique_idx 
ON project_versions(user_id, project_name, version_number);
