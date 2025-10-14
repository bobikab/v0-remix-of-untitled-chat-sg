-- First, let's check if the users table exists and get its structure
DO $$
BEGIN
    -- Check if users table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'users' AND table_schema = 'public') THEN
        RAISE NOTICE 'Users table exists, proceeding with version tables creation';
    ELSE
        RAISE EXCEPTION 'Users table does not exist. Please create it first.';
    END IF;
END $$;

-- Create project_versions table (without foreign key constraint for now)
CREATE TABLE IF NOT EXISTS project_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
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

-- Try to add foreign key constraint if the users table has an 'id' column
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' 
        AND column_name = 'id' 
        AND table_schema = 'public'
    ) THEN
        -- Add foreign key constraint
        ALTER TABLE project_versions 
        ADD CONSTRAINT project_versions_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
        RAISE NOTICE 'Foreign key constraint added successfully';
    ELSE
        RAISE NOTICE 'Users table does not have id column, skipping foreign key constraint';
    END IF;
EXCEPTION
    WHEN duplicate_object THEN
        RAISE NOTICE 'Foreign key constraint already exists';
    WHEN others THEN
        RAISE NOTICE 'Could not add foreign key constraint: %', SQLERRM;
END $$;
