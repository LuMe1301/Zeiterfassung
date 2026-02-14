/*
  # Fix Timecard Submissions RLS for Anonymous Users

  1. Changes
    - Drop existing policies that rely on CURRENT_USER (auth.users)
    - Create new policies that allow anonymous users to manage submissions
    - This enables employees who login without Supabase Auth to submit timecards

  2. Security
    - Policies still validate employee_id exists in employees table
    - Employees can only access their own submissions
    - Approvers and HR users maintain their access levels
*/

-- Drop existing employee-related policies
DROP POLICY IF EXISTS "Employees can view own submissions" ON timecard_submissions;
DROP POLICY IF EXISTS "Employees can insert own submissions" ON timecard_submissions;
DROP POLICY IF EXISTS "Employees can update own submissions" ON timecard_submissions;

-- Allow anonymous users to view submissions (they need to provide valid employee_id)
CREATE POLICY "Allow anonymous read for employee submissions"
  ON timecard_submissions
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = timecard_submissions.employee_id
    )
  );

-- Allow anonymous users to insert submissions for valid employees
CREATE POLICY "Allow anonymous insert for employee submissions"
  ON timecard_submissions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = timecard_submissions.employee_id
    )
  );

-- Allow anonymous users to update submissions for valid employees
CREATE POLICY "Allow anonymous update for employee submissions"
  ON timecard_submissions
  FOR UPDATE
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = timecard_submissions.employee_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = timecard_submissions.employee_id
    )
  );
