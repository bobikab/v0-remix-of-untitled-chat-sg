-- Create user_chats table without foreign key constraints
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS user_chats CASCADE;

CREATE TABLE user_chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER NOT NULL,
  title VARCHAR(500),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create chat_messages table
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL,
  message_id VARCHAR(255),
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  files JSONB DEFAULT '[]'::jsonb,
  images JSONB DEFAULT '[]'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  versions JSONB DEFAULT '[]'::jsonb,
  current_version INTEGER DEFAULT 0,
  is_edited BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX user_chats_user_id_idx ON user_chats(user_id);
CREATE INDEX user_chats_updated_at_idx ON user_chats(updated_at);
CREATE INDEX chat_messages_chat_id_idx ON chat_messages(chat_id);
CREATE INDEX chat_messages_message_id_idx ON chat_messages(message_id);
CREATE INDEX chat_messages_created_at_idx ON chat_messages(created_at);
CREATE INDEX chat_messages_role_idx ON chat_messages(role);

-- Insert some test data (assuming user_id 1 exists)
INSERT INTO user_chats (user_id, title) VALUES
(1, 'My First Chat'),
(1, 'Project Discussion');

-- Get the chat IDs for test messages
WITH chat_ids AS (
  SELECT id, title FROM user_chats WHERE user_id = 1 LIMIT 2
)
INSERT INTO chat_messages (chat_id, role, content, message_id)
SELECT 
  (SELECT id FROM chat_ids WHERE title = 'My First Chat'),
  'user',
  'Hello, can you help me create a React component?',
  'msg-user-1'
UNION ALL
SELECT 
  (SELECT id FROM chat_ids WHERE title = 'My First Chat'),
  'assistant',
  'Of course! I''d be happy to help you create a React component. What kind of component would you like to build?',
  'msg-assistant-1';

SELECT 'chat tables created successfully' as result;
