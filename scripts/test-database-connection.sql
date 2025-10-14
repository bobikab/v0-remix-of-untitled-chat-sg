-- Test database connection and user data
SELECT 'Database connection successful' as status;

-- Check if we have users
SELECT COUNT(*) as user_count FROM users;

-- Show first few users (without sensitive data)
SELECT id, email, name, created_at FROM users LIMIT 5;

-- Test our new tables
SELECT COUNT(*) as version_count FROM project_versions;
SELECT COUNT(*) as chat_count FROM user_chats;
SELECT COUNT(*) as message_count FROM chat_messages;
