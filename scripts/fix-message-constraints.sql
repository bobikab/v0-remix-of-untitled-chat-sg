-- Add unique constraint for message_id if it doesn't exist
DO $$ 
BEGIN
    -- Check if the constraint already exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'chat_messages_message_id_unique'
    ) THEN
        -- Add unique constraint on message_id
        ALTER TABLE chat_messages 
        ADD CONSTRAINT chat_messages_message_id_unique UNIQUE (message_id);
    END IF;
END $$;

-- Also ensure we have proper indexes
CREATE INDEX IF NOT EXISTS idx_chat_messages_message_id ON chat_messages(message_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_id ON chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
