/*
  # Update HR users password to HR2024@

  1. Changes
    - Update all HR users to use the new password: HR2024@
    - Ensures consistent password across all demo accounts

  2. Security
    - Updates password_hash field for all existing HR users
    - Maintains existing user data and permissions
*/

-- Update all HR users to use the new password
UPDATE hr_users 
SET 
  password_hash = 'HR2024@',
  updated_at = now()
WHERE email IN (
  'c.otto@personalway.de',
  'b.god@personalway.de', 
  'y.cimen@personalway.de',
  'luis.mennecken1@outlook.de'
);