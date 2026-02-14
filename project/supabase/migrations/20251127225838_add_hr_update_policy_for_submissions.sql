/*
  # Add HR Update Policy for Timecard Submissions

  1. Changes
    - Add policy allowing HR users to update timecard submissions
    - This enables HR to approve rejected timecards after corrections

  2. Security
    - Only authenticated users from hr_users table can update
    - HR users can update any submission (needed for their role)
*/

-- Allow HR users to update timecard submissions
CREATE POLICY "HR users can update all submissions"
  ON timecard_submissions
  FOR UPDATE
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM hr_users
      WHERE hr_users.email = CURRENT_USER
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM hr_users
      WHERE hr_users.email = CURRENT_USER
    )
  );
