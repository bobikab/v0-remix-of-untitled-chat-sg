-- Force drop all tables and constraints
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS user_chats CASCADE;
DROP TABLE IF EXISTS project_versions CASCADE;

-- Verify tables are dropped
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('user_chats', 'chat_messages', 'project_versions');

-- Create user_chats table with TEXT id (no UUID anywhere)
CREATE TABLE user_chats (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create chat_messages table with TEXT chat_id (no foreign key initially)
CREATE TABLE chat_messages (
    id SERIAL PRIMARY KEY,
    chat_id TEXT NOT NULL,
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

-- Create project_versions table
CREATE TABLE project_versions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    project_name TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    message_id TEXT,
    files JSONB DEFAULT '[]'::jsonb,
    changed_files TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, project_name, version_number)
);

-- Create indexes for performance
CREATE INDEX idx_user_chats_user_id ON user_chats(user_id);
CREATE INDEX idx_user_chats_updated_at ON user_chats(updated_at DESC);
CREATE INDEX idx_chat_messages_chat_id ON chat_messages(chat_id);
CREATE INDEX idx_chat_messages_message_id ON chat_messages(message_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX idx_project_versions_user_project ON project_versions(user_id, project_name);

-- Test insertion to verify it works
INSERT INTO user_chats (id, user_id, title) VALUES 
('chat_test_123', 1, 'Test Chat');

INSERT INTO chat_messages (chat_id, role, content, message_id) VALUES
('chat_test_123', 'user', 'Test message', 'msg_test_123');

-- Verify the test data
SELECT 'Tables created successfully' as status;
SELECT * FROM user_chats WHERE id = 'chat_test_123';
SELECT * FROM chat_messages WHERE chat_id = 'chat_test_123';

-- Clean up test data
DELETE FROM chat_messages WHERE chat_id = 'chat_test_123';
DELETE FROM user_chats WHERE id = 'chat_test_123';

SELECT 'Setup complete - ready for use' as final_status;
