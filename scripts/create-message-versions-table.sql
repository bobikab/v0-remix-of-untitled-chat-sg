-- Create message_versions table if it doesn't exist
CREATE TABLE IF NOT EXISTS message_versions (
    id SERIAL PRIMARY KEY,
    message_id TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(message_id, version_number)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_message_versions_message_id ON message_versions(message_id);
CREATE INDEX IF NOT EXISTS idx_message_versions_version_number ON message_versions(message_id, version_number);

-- Add foreign key constraint if chat_messages table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'chat_messages') THEN
        -- Add foreign key constraint if it doesn't exist
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name = 'fk_message_versions_message_id'
        ) THEN
            ALTER TABLE message_versions 
            ADD CONSTRAINT fk_message_versions_message_id 
            FOREIGN KEY (message_id) REFERENCES chat_messages(message_id) ON DELETE CASCADE;
        END IF;
    END IF;
END $$;
