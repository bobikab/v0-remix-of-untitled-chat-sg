-- Script to manually update subscription for users who have paid
-- Replace 'atradevmofficial@gmail.com' with your actual email

-- First, let's check current user status
SELECT id, email, current_plan FROM users WHERE email = 'atradevmofficial@gmail.com';

-- Update the user to have Pro plan
UPDATE users 
SET current_plan = 'Pro'
WHERE email = 'atradevmofficial@gmail.com';

-- Check if user_subscriptions table exists and what columns it has
SELECT table_name FROM information_schema.tables WHERE table_name = 'user_subscriptions';

-- Insert a subscription record if it doesn't exist
-- First get the user ID
DO $$
DECLARE
    user_record RECORD;
BEGIN
    -- Get user information
    SELECT id, email INTO user_record FROM users WHERE email = 'atradevmofficial@gmail.com';
    
    IF user_record.id IS NOT NULL THEN
        -- Try to insert subscription record
        -- Adjust column names based on actual table structure
        INSERT INTO user_subscriptions (
            user_id,
            stripe_customer_id,
            stripe_subscription_id,
            plan_name,
            plan_category,
            status,
            current_period_start,
            current_period_end,
            cancel_at_period_end,
            created_at,
            updated_at
        ) VALUES (
            user_record.id,
            'manual_sync_customer',
            'manual_sync_sub_' || user_record.id,
            'Pro',
            'pro',
            'active',
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP + INTERVAL '1 month',
            false,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        )
        ON CONFLICT (user_id, stripe_subscription_id) DO UPDATE SET
            plan_name = 'Pro',
            plan_category = 'pro',
            status = 'active',
            updated_at = CURRENT_TIMESTAMP;
            
        RAISE NOTICE 'Subscription updated for user: %', user_record.email;
    ELSE
        RAISE NOTICE 'User not found: atradevmofficial@gmail.com';
    END IF;
END $$;

-- Verify the update
SELECT 
    u.id,
    u.email,
    u.current_plan,
    us.plan_name,
    us.status,
    us.stripe_subscription_id
FROM users u
LEFT JOIN user_subscriptions us ON u.id = us.user_id
WHERE u.email = 'atradevmofficial@gmail.com';
