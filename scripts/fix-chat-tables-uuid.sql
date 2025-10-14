-- First, let's check the current table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'user_chats' OR table_name = 'chat_messages'
ORDER BY table_name, ordinal_position;

-- Drop existing tables if they have wrong ID types
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS user_chats CASCADE;

-- Recreate user_chats table with proper UUID support
CREATE TABLE IF NOT EXISTS user_chats (
    id TEXT PRIMARY KEY DEFAULT ('chat_' || extract(epoch from now()) || '_' || substr(md5(random()::text), 1, 8)),
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recreate chat_messages table
CREATE TABLE IF NOT EXISTS chat_messages (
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
CREATE INDEX IF NOT EXISTS idx_user_chats_user_id ON user_chats(user_id);
CREATE INDEX IF NOT EXISTS idx_user_chats_updated_at ON user_chats(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_id ON chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_message_id ON chat_messages(message_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);

-- Insert some test data
INSERT INTO user_chats (user_id, title) VALUES 
(1, 'Test Chat 1'),
(1, 'Test Chat 2');

SELECT 'Tables recreated successfully with proper ID format' as result;
