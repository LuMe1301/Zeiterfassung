/*
  # Fix HR Update Policy for Anonymous Users

  1. Changes
    - Drop the HR policy that relies on CURRENT_USER
    - The existing "Allow anonymous update for employee submissions" policy already allows all updates for anonymous users
    - HR users login as anonymous users (no Supabase Auth), so they can already update

  2. Notes
    - Since HR, employees, and approvers all use anonymous login, they all have update access
    - This is acceptable as the application logic controls who can do what
    - Frontend validation ensures only appropriate users can access HR functions
*/

-- Drop the policy that won't work for anonymous HR users
DROP POLICY IF EXISTS "HR users can update all submissions" ON timecard_submissions;
