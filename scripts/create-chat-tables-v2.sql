-- Create user_chats table (without foreign key constraint initially)
CREATE TABLE IF NOT EXISTS user_chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title VARCHAR(500),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create chat_messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL,
  message_id VARCHAR(255) UNIQUE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  files JSONB DEFAULT '[]'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS user_chats_user_id_idx ON user_chats(user_id);
CREATE INDEX IF NOT EXISTS user_chats_updated_at_idx ON user_chats(updated_at);
CREATE INDEX IF NOT EXISTS chat_messages_chat_id_idx ON chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS chat_messages_message_id_idx ON chat_messages(message_id);
CREATE INDEX IF NOT EXISTS chat_messages_created_at_idx ON chat_messages(created_at);

-- Try to add foreign key constraints
DO $$
BEGIN
    -- Add foreign key for user_chats
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' 
        AND column_name = 'id' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE user_chats 
        ADD CONSTRAINT user_chats_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
        RAISE NOTICE 'User chats foreign key constraint added successfully';
    END IF;
    
    -- Add foreign key for chat_messages
    ALTER TABLE chat_messages 
    ADD CONSTRAINT chat_messages_chat_id_fkey 
    FOREIGN KEY (chat_id) REFERENCES user_chats(id) ON DELETE CASCADE;
    RAISE NOTICE 'Chat messages foreign key constraint added successfully';
    
EXCEPTION
    WHEN duplicate_object THEN
        RAISE NOTICE 'Foreign key constraints already exist';
    WHEN others THEN
        RAISE NOTICE 'Could not add foreign key constraints: %', SQLERRM;
END $$;
