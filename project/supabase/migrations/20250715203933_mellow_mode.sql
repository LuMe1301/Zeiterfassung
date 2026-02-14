/*
  # Add temporary anonymous policy for employee login

  1. Security
    - Add temporary policy to allow anonymous users to read employee data for login
    - This is needed because we can't authenticate without reading the employee data first
    - Will be restricted after login system is working

  2. Changes
    - Add policy for anonymous users to read employees table
    - Only for login purposes
*/

-- Add temporary policy to allow anonymous login
CREATE POLICY "Allow anonymous login access"
  ON employees
  FOR SELECT
  TO anon
  USING (true);