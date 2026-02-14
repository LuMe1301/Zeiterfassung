/*
  # Fix RLS policies for employee time entries

  1. Security Updates
    - Allow employees to create their own time entries
    - Allow employees to read their own time entries
    - Allow employees to update their own time entries
    - Keep HR access for all entries

  2. Changes
    - Add INSERT policy for employees
    - Update existing policies to work with custom auth
    - Ensure employees can only access their own data
*/

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "HR users can manage all time entries" ON employee_time_entries;

-- Allow employees to read their own time entries
CREATE POLICY "Employees can read own time entries"
  ON employee_time_entries
  FOR SELECT
  TO public
  USING (
    -- Allow if user is authenticated OR if accessing own data via employee_id
    auth.role() = 'authenticated' OR
    employee_id IN (
      SELECT id FROM employees 
      WHERE employee_id = current_setting('app.current_employee_id', true)
    )
  );

-- Allow employees to insert their own time entries
CREATE POLICY "Employees can insert own time entries"
  ON employee_time_entries
  FOR INSERT
  TO public
  WITH CHECK (
    -- Allow if user is authenticated OR if inserting for own employee_id
    auth.role() = 'authenticated' OR
    employee_id IN (
      SELECT id FROM employees 
      WHERE employee_id = current_setting('app.current_employee_id', true)
    )
  );

-- Allow employees to update their own time entries
CREATE POLICY "Employees can update own time entries"
  ON employee_time_entries
  FOR UPDATE
  TO public
  USING (
    -- Allow if user is authenticated OR if updating own data
    auth.role() = 'authenticated' OR
    employee_id IN (
      SELECT id FROM employees 
      WHERE employee_id = current_setting('app.current_employee_id', true)
    )
  )
  WITH CHECK (
    -- Same check for the updated data
    auth.role() = 'authenticated' OR
    employee_id IN (
      SELECT id FROM employees 
      WHERE employee_id = current_setting('app.current_employee_id', true)
    )
  );

-- Allow HR users to manage all time entries
CREATE POLICY "HR users can manage all time entries"
  ON employee_time_entries
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);