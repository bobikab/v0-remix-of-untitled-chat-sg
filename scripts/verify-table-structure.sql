-- Check current table structure
SELECT 
    t.table_name,
    c.column_name,
    c.data_type,
    c.character_maximum_length,
    c.is_nullable,
    c.column_default
FROM information_schema.tables t
JOIN information_schema.columns c ON t.table_name = c.table_name
WHERE t.table_schema = 'public' 
  AND t.table_name IN ('users', 'user_chats', 'chat_messages', 'project_versions')
ORDER BY t.table_name, c.ordinal_position;

-- Check foreign key constraints
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name IN ('user_chats', 'chat_messages', 'project_versions');

-- Test data insertion
SELECT 'Current data in tables:' as info;
SELECT 'user_chats:' as table_name, count(*) as row_count FROM user_chats
UNION ALL
SELECT 'chat_messages:', count(*) FROM chat_messages
UNION ALL  
SELECT 'project_versions:', count(*) FROM project_versions;
