-- Test the chat persistence functionality
SELECT 'Testing chat persistence...' as status;

-- Check if tables exist
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_name IN ('user_chats', 'chat_messages')
ORDER BY table_name, ordinal_position;

-- Check current data
SELECT 'Current user_chats:' as info;
SELECT * FROM user_chats ORDER BY created_at DESC LIMIT 5;

SELECT 'Current chat_messages:' as info;
SELECT * FROM chat_messages ORDER BY created_at DESC LIMIT 5;

-- Test chat ID format
SELECT 'Testing chat ID generation format:' as info;
SELECT 
  id,
  length(id) as id_length,
  id LIKE 'chat_%' as has_chat_prefix
FROM user_chats 
LIMIT 3;
