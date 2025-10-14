-- Add user_email column to user_subscriptions table if it doesn't exist
ALTER TABLE user_subscriptions 
ADD COLUMN IF NOT EXISTS user_email VARCHAR(255);

-- Create index on user_email for better performance
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_email 
ON user_subscriptions(user_email);

-- Update existing records to populate user_email from users table
UPDATE user_subscriptions 
SET user_email = u.email
FROM users u 
WHERE user_subscriptions.user_id::text = u.id::text 
AND user_subscriptions.user_email IS NULL;

-- Verify the update
SELECT 
  us.id,
  us.user_id,
  us.user_email,
  us.plan_name,
  us.status
FROM user_subscriptions us
ORDER BY us.created_at DESC
LIMIT 10;
