-- Drop existing tables and recreate with comprehensive structure
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS conversation_context CASCADE;
DROP TABLE IF EXISTS ai_responses CASCADE;
DROP TABLE IF EXISTS message_versions CASCADE;
DROP TABLE IF EXISTS user_chats CASCADE;

-- Enhanced user_chats table
CREATE TABLE user_chats (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title TEXT,
    total_messages INTEGER DEFAULT 0,
    last_message_at TIMESTAMP DEFAULT NOW(),
    conversation_metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Enhanced chat_messages table with full context
CREATE TABLE chat_messages (
    id SERIAL PRIMARY KEY,
    chat_id TEXT NOT NULL,
    message_id TEXT UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    raw_content TEXT, -- Original content before processing
    files JSONB DEFAULT '[]',
    images JSONB DEFAULT '[]',
    metadata JSONB DEFAULT '{}',
    is_edited BOOLEAN DEFAULT FALSE,
    parent_message_id TEXT, -- For threading/versions
    version_number INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Store complete conversation context sent to AI API
CREATE TABLE conversation_context (
    id SERIAL PRIMARY KEY,
    chat_id TEXT NOT NULL,
    message_id TEXT NOT NULL,
    context_messages JSONB NOT NULL, -- Full conversation sent to AI
    api_request_body JSONB NOT NULL, -- Complete API request
    request_timestamp TIMESTAMP DEFAULT NOW(),
    user_id INTEGER NOT NULL
);

-- Store complete AI responses (structured and unstructured)
CREATE TABLE ai_responses (
    id SERIAL PRIMARY KEY,
    chat_id TEXT NOT NULL,
    message_id TEXT NOT NULL,
    raw_response TEXT NOT NULL, -- Complete raw response
    structured_response JSONB, -- Parsed/structured response
    response_metadata JSONB DEFAULT '{}', -- Model, tokens, etc.
    processing_time_ms INTEGER,
    response_timestamp TIMESTAMP DEFAULT NOW(),
    user_id INTEGER NOT NULL
);

-- Store message versions for editing history
CREATE TABLE message_versions (
    id SERIAL PRIMARY KEY,
    message_id TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(message_id, version_number)
);

-- Create indexes for performance
CREATE INDEX idx_chat_messages_chat_id ON chat_messages(chat_id);
CREATE INDEX idx_chat_messages_message_id ON chat_messages(message_id);
CREATE INDEX idx_conversation_context_chat_id ON conversation_context(chat_id);
CREATE INDEX idx_ai_responses_chat_id ON ai_responses(chat_id);
CREATE INDEX idx_message_versions_message_id ON message_versions(message_id);
CREATE INDEX idx_user_chats_user_id ON user_chats(user_id);
