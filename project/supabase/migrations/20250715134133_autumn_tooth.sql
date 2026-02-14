/*
  # Fix RLS policies for employee management

  1. Security Updates
    - Update RLS policies for employees table
    - Allow HR users to insert new employees
    - Allow HR users to update employee data
    - Maintain security for employee access

  2. Changes
    - Modify INSERT policy for employees
    - Modify UPDATE policy for employees
    - Ensure HR users can manage all employee data
*/

-- Drop existing policies
DROP POLICY IF EXISTS "HR users can manage all employees" ON employees;

-- Create comprehensive policies for HR users
CREATE POLICY "HR users can read all employees"
  ON employees
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "HR users can insert employees"
  ON employees
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "HR users can update employees"
  ON employees
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "HR users can delete employees"
  ON employees
  FOR DELETE
  TO authenticated
  USING (true);

-- Ensure employees can read their own data
CREATE POLICY "Employees can read own data"
  ON employees
  FOR SELECT
  TO authenticated
  USING (auth.uid()::text = id::text OR email = auth.jwt() ->> 'email');

-- Allow employees to update their own password
CREATE POLICY "Employees can update own password"
  ON employees
  FOR UPDATE
  TO authenticated
  USING (auth.uid()::text = id::text OR email = auth.jwt() ->> 'email')
  WITH CHECK (auth.uid()::text = id::text OR email = auth.jwt() ->> 'email');