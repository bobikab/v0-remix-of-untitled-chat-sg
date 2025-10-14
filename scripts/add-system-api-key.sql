-- Insert the v0 API key into system_settings table
INSERT INTO system_settings (setting_key, setting_value, description, is_encrypted, created_at, updated_at)
VALUES (
  'v0_api_key',
  'v1:team_oRFKAD5XYqMAhn6ny2cqUzL7:muyFIh8FubLr0PMkKQ9ZvuOK',
  'System-wide v0 API key for all users',
  FALSE,
  NOW(),
  NOW()
)
ON CONFLICT (setting_key) DO UPDATE SET
  setting_value = EXCLUDED.setting_value,
  description = EXCLUDED.description,
  updated_at = NOW();
