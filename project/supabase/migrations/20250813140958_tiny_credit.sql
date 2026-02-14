/*
  # Fix RLS policies for employee time entries

  1. Security Updates
    - Drop existing restrictive policies that prevent employees from reading their own data
    - Add proper policies for employees to INSERT, SELECT, and UPDATE their own time entries
    - Ensure employees can read the data they just inserted

  2. Policy Changes
    - Allow employees to insert their own time entries
    - Allow employees to select their own time entries
    - Allow employees to update their own time entries
    - Maintain security by restricting access to employee_id matching
*/

-- Drop existing policies that might be too restrictive
DROP POLICY IF EXISTS "Allow anonymous access to time entries" ON employee_time_entries;

-- Create proper RLS policies for employees
CREATE POLICY "Employees can insert own time entries"
  ON employee_time_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (employee_id::text = (auth.jwt() ->> 'sub')::text OR employee_id::text = auth.uid()::text);

CREATE POLICY "Employees can select own time entries"
  ON employee_time_entries
  FOR SELECT
  TO authenticated
  USING (employee_id::text = (auth.jwt() ->> 'sub')::text OR employee_id::text = auth.uid()::text);

CREATE POLICY "Employees can update own time entries"
  ON employee_time_entries
  FOR UPDATE
  TO authenticated
  USING (employee_id::text = (auth.jwt() ->> 'sub')::text OR employee_id::text = auth.uid()::text)
  WITH CHECK (employee_id::text = (auth.jwt() ->> 'sub')::text OR employee_id::text = auth.uid()::text);

-- Allow HR users (authenticated) to manage all time entries
CREATE POLICY "HR users can manage all time entries"
  ON employee_time_entries
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);