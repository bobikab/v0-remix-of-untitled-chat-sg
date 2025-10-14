-- Verify the enhanced tables exist and have correct structure
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name IN ('user_chats', 'chat_messages', 'conversation_context', 'ai_responses', 'message_versions')
ORDER BY table_name, ordinal_position;

-- Check if tables have data
SELECT 'user_chats' as table_name, COUNT(*) as row_count FROM user_chats
UNION ALL
SELECT 'chat_messages', COUNT(*) FROM chat_messages
UNION ALL
SELECT 'conversation_context', COUNT(*) FROM conversation_context
UNION ALL
SELECT 'ai_responses', COUNT(*) FROM ai_responses
UNION ALL
SELECT 'message_versions', COUNT(*) FROM message_versions;
