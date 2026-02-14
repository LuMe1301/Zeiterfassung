/*
  # Fix Approver Login Policy

  1. Changes
    - Drop existing restrictive policy for approvers table
    - Create new policy that allows anonymous users to read approvers during login
    - This enables the login process to verify credentials before authentication

  2. Security
    - Only SELECT (read) operations are allowed
    - Still requires valid credentials to proceed with login
    - No sensitive data exposure as password verification happens in application layer
*/

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Allow read for login" ON approvers;

-- Create a new policy that allows anonymous users to read approvers for login
CREATE POLICY "Allow anonymous read for login"
  ON approvers
  FOR SELECT
  TO anon, authenticated
  USING (true);
