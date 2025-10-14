-- Script to manually update subscription for users who have paid
-- Replace 'your-email@domain.com' with your actual email

-- First, let's check current user status
SELECT email, current_plan FROM users WHERE email = 'atradevmofficial@gmail.com';

-- Update the user to have Pro plan
UPDATE users 
SET current_plan = 'Pro'
WHERE email = 'atradevmofficial@gmail.com';

-- Insert a subscription record if it doesn't exist
INSERT INTO user_subscriptions (
  user_id,
  user_email,
  stripe_customer_id,
  stripe_subscription_id,
  plan_name,
  plan_category,
  status,
  current_period_start,
  current_period_end,
  cancel_at_period_end
) 
SELECT 
  u.id,
  u.email,
  'manual_sync', -- temporary customer ID
  'manual_sync_' || u.id, -- temporary subscription ID
  'Pro',
  'pro',
  'active',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP + INTERVAL '1 month',
  false
FROM users u 
WHERE u.email = 'atradevmofficial@gmail.com'
  AND NOT EXISTS (
    SELECT 1 FROM user_subscriptions 
    WHERE user_email = u.email 
      AND status = 'active'
  );

-- Verify the update
SELECT 
  u.email,
  u.current_plan,
  us.plan_name,
  us.status
FROM users u
LEFT JOIN user_subscriptions us ON u.email = us.user_email
WHERE u.email = 'atradevmofficial@gmail.com';
