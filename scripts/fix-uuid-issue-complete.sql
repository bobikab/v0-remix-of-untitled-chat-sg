-- First, let's check what tables exist and their structure
SELECT table_name, column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name IN ('user_chats', 'chat_messages', 'project_versions')
ORDER BY table_name, ordinal_position;

-- Drop all related tables to start fresh
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS user_chats CASCADE;
DROP TABLE IF EXISTS project_versions CASCADE;

-- Create project_versions table first (no dependencies)
CREATE TABLE project_versions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_name TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    message_id TEXT,
    files JSONB DEFAULT '[]'::jsonb,
    changed_files TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, project_name, version_number)
);

-- Create user_chats table with TEXT id
CREATE TABLE user_chats (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create chat_messages table with TEXT chat_id referencing user_chats.id
CREATE TABLE chat_messages (
    id SERIAL PRIMARY KEY,
    chat_id TEXT NOT NULL REFERENCES user_chats(id) ON DELETE CASCADE,
    message_id TEXT,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    files JSONB DEFAULT '[]'::jsonb,
    images JSONB DEFAULT '[]'::jsonb,
    metadata JSONB DEFAULT '{}'::jsonb,
    versions JSONB DEFAULT '[]'::jsonb,
    current_version INTEGER DEFAULT 0,
    is_edited BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_project_versions_user_project ON project_versions(user_id, project_name);
CREATE INDEX idx_project_versions_message_id ON project_versions(message_id);

CREATE INDEX idx_user_chats_user_id ON user_chats(user_id);
CREATE INDEX idx_user_chats_updated_at ON user_chats(updated_at DESC);

CREATE INDEX idx_chat_messages_chat_id ON chat_messages(chat_id);
CREATE INDEX idx_chat_messages_message_id ON chat_messages(message_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at);

-- Insert test data to verify everything works
INSERT INTO user_chats (id, user_id, title) VALUES 
('chat_test_1', 1, 'Test Chat 1'),
('chat_test_2', 1, 'Test Chat 2');

INSERT INTO chat_messages (chat_id, role, content, message_id) VALUES
('chat_test_1', 'user', 'Hello, this is a test message', 'msg_test_1'),
('chat_test_1', 'assistant', 'Hello! How can I help you today?', 'msg_test_2');

-- Verify the data was inserted correctly
SELECT 'Tables created and test data inserted successfully' as result;
SELECT * FROM user_chats;
SELECT * FROM chat_messages;
