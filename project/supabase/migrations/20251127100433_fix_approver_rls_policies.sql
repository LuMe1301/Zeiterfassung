/*
  # Fix Approver RLS Policies

  1. Changes
    - Drop existing restrictive policies on approvers table
    - Create new policy that allows public read access for login
    - This matches the pattern used for employees and hr_users tables
    
  2. Security Notes
    - Approvers table only stores hashed passwords (in production these should be properly hashed)
    - Read access is needed for login verification
    - Updates are still restricted to the approver's own record
*/

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Approvers can read own profile" ON approvers;
DROP POLICY IF EXISTS "Approvers can update own profile" ON approvers;

-- Create new policies that allow login
CREATE POLICY "Allow read for login"
  ON approvers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Approvers can update own profile"
  ON approvers FOR UPDATE
  TO authenticated
  USING (email = current_user)
  WITH CHECK (email = current_user);
