-- Add unique constraints that are missing for ON CONFLICT clauses

-- For conversation_context table
ALTER TABLE conversation_context 
ADD CONSTRAINT unique_conversation_context 
UNIQUE (chat_id, message_id);

-- For ai_responses table  
ALTER TABLE ai_responses 
ADD CONSTRAINT unique_ai_response 
UNIQUE (chat_id, message_id);

-- For message_versions table (if not already exists)
ALTER TABLE message_versions 
ADD CONSTRAINT unique_message_version 
UNIQUE (message_id, version_number);

-- Verify constraints were added
SELECT 
    tc.constraint_name, 
    tc.table_name, 
    kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.constraint_type = 'UNIQUE' 
    AND tc.table_name IN ('conversation_context', 'ai_responses', 'message_versions')
ORDER BY tc.table_name, tc.constraint_name;
