/*
  # Fix RLS policies for employee time entries

  1. Security Changes
    - Drop existing problematic policies
    - Create new policies that work with current auth system
    - Allow employees to manage their own time entries
    - Allow HR users to manage all time entries

  2. Policy Details
    - Employees can insert/select/update their own entries
    - HR users have full access to all entries
    - Uses employee_id matching for security
*/

-- Drop existing policies that are causing issues
DROP POLICY IF EXISTS "Employees can insert own time entries" ON employee_time_entries;
DROP POLICY IF EXISTS "Employees can select own time entries" ON employee_time_entries;
DROP POLICY IF EXISTS "Employees can update own time entries" ON employee_time_entries;
DROP POLICY IF EXISTS "HR users can manage all time entries" ON employee_time_entries;

-- Create new working policies for employees
CREATE POLICY "Allow employees to insert own time entries"
  ON employee_time_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    employee_id IN (
      SELECT id FROM employees 
      WHERE employee_id = current_setting('request.jwt.claims', true)::json->>'sub'
      OR id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    )
  );

CREATE POLICY "Allow employees to select own time entries"
  ON employee_time_entries
  FOR SELECT
  TO authenticated
  USING (
    employee_id IN (
      SELECT id FROM employees 
      WHERE employee_id = current_setting('request.jwt.claims', true)::json->>'sub'
      OR id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    )
  );

CREATE POLICY "Allow employees to update own time entries"
  ON employee_time_entries
  FOR UPDATE
  TO authenticated
  USING (
    employee_id IN (
      SELECT id FROM employees 
      WHERE employee_id = current_setting('request.jwt.claims', true)::json->>'sub'
      OR id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    )
  )
  WITH CHECK (
    employee_id IN (
      SELECT id FROM employees 
      WHERE employee_id = current_setting('request.jwt.claims', true)::json->>'sub'
      OR id::text = current_setting('request.jwt.claims', true)::json->>'sub'
    )
  );

-- Create policy for HR users (simplified approach)
CREATE POLICY "Allow HR users full access"
  ON employee_time_entries
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM hr_users 
      WHERE email = current_setting('request.jwt.claims', true)::json->>'email'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM hr_users 
      WHERE email = current_setting('request.jwt.claims', true)::json->>'email'
    )
  );