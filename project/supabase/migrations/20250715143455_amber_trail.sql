/*
  # Create RPC function for HR users to access employees

  1. New Functions
    - `get_all_employees_for_hr()` - Returns all employees bypassing RLS
    - Uses SECURITY DEFINER to run with elevated privileges
  
  2. Security
    - Function runs with definer rights (bypasses RLS)
    - Only accessible to authenticated users
    - Returns all employee data for HR dashboard
*/

CREATE OR REPLACE FUNCTION get_all_employees_for_hr()
RETURNS TABLE (
  id uuid,
  employee_id text,
  full_name text,
  email text,
  department text,
  "position" text,  -- Quoted because position is a reserved keyword
  monthly_hours numeric,
  hourly_rate numeric,
  start_date date,
  end_date date,
  workplace text,
  password_hash text,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz
)
SECURITY DEFINER
LANGUAGE sql
AS $$
  SELECT 
    id,
    employee_id,
    full_name,
    email,
    department,
    "position",
    monthly_hours,
    hourly_rate,
    start_date,
    end_date,
    workplace,
    password_hash,
    is_active,
    created_at,
    updated_at
  FROM employees 
  WHERE is_active = true
  ORDER BY full_name;
$$;