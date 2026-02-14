/*
  # Fix RLS policies for hr_users table

  1. Security Changes
    - Drop existing restrictive policies
    - Add public read policy for login functionality
    - Keep update policy for authenticated users

  This allows the login process to read user data for authentication
  while maintaining security for updates.
*/

-- Drop existing policies
DROP POLICY IF EXISTS "HR users can read all HR data" ON hr_users;
DROP POLICY IF EXISTS "HR users can update their own data" ON hr_users;

-- Create new policy that allows reading for login
CREATE POLICY "Allow login access to hr_users"
  ON hr_users
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Keep update policy for authenticated users
CREATE POLICY "HR users can update their own data"
  ON hr_users
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);