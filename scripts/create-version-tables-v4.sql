-- Create project_versions table without foreign key constraints
DROP TABLE IF EXISTS project_versions CASCADE;

CREATE TABLE project_versions (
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
CREATE INDEX project_versions_user_id_idx ON project_versions(user_id);
CREATE INDEX project_versions_project_name_idx ON project_versions(project_name);
CREATE INDEX project_versions_version_number_idx ON project_versions(version_number);
CREATE INDEX project_versions_message_id_idx ON project_versions(message_id);
CREATE INDEX project_versions_created_at_idx ON project_versions(created_at);

-- Insert some test data
INSERT INTO project_versions (user_id, project_name, version_number, files, message_id) VALUES
(1, 'test-project', 1, '[{"name": "app.tsx", "content": "console.log(\"Hello World\")", "language": "typescript"}]', 'msg-1'),
(1, 'test-project', 2, '[{"name": "app.tsx", "content": "console.log(\"Hello World v2\")", "language": "typescript"}]', 'msg-2');

SELECT 'project_versions table created successfully' as result;
