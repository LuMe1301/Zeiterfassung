/*
  # Create Approver System

  1. New Tables
    - `approvers`
      - `id` (uuid, primary key) - Unique identifier for approver
      - `email` (text, unique) - Login email for approver
      - `password_hash` (text) - Hashed password
      - `full_name` (text) - Full name of approver
      - `company_name` (text) - Company/Organization name
      - `is_active` (boolean) - Active status, default true
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp
    
    - `approver_permissions`
      - `id` (uuid, primary key) - Unique identifier
      - `approver_id` (uuid, foreign key) - Reference to approvers
      - `department` (text) - Department they can approve (e.g., 'IT', 'Sales', 'All')
      - `workplace_filter` (text, nullable) - Optional filter for specific workplaces
      - `created_at` (timestamptz) - Creation timestamp
    
    - `timecard_submissions`
      - `id` (uuid, primary key) - Unique identifier
      - `employee_id` (uuid, foreign key) - Reference to employees
      - `period_month` (text) - Period in format YYYY-MM
      - `status` (text) - Status: draft, submitted, approved, rejected
      - `submitted_at` (timestamptz, nullable) - When submitted for approval
      - `reviewed_by` (uuid, nullable) - Approver who reviewed
      - `reviewed_at` (timestamptz, nullable) - When reviewed
      - `rejection_reason` (text, nullable) - Reason if rejected
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on all new tables
    - Approvers can only read their own profile data
    - Approvers can only see submissions for their assigned departments/workplaces
    - Employees can create and view their own submissions
    - HR users can view all submissions
    
  3. Indexes
    - Index on approver email for fast login
    - Index on submission status and employee_id for filtering
    - Index on period_month for time-based queries
*/

-- Create approvers table
CREATE TABLE IF NOT EXISTS approvers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  company_name text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create approver_permissions table
CREATE TABLE IF NOT EXISTS approver_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  approver_id uuid REFERENCES approvers(id) ON DELETE CASCADE NOT NULL,
  department text NOT NULL,
  workplace_filter text,
  created_at timestamptz DEFAULT now()
);

-- Create timecard_submissions table
CREATE TABLE IF NOT EXISTS timecard_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  period_month text NOT NULL,
  status text DEFAULT 'draft' NOT NULL,
  submitted_at timestamptz,
  reviewed_by uuid REFERENCES approvers(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_status CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
  UNIQUE(employee_id, period_month)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_approvers_email ON approvers(email);
CREATE INDEX IF NOT EXISTS idx_approver_permissions_approver ON approver_permissions(approver_id);
CREATE INDEX IF NOT EXISTS idx_timecard_submissions_employee ON timecard_submissions(employee_id);
CREATE INDEX IF NOT EXISTS idx_timecard_submissions_status ON timecard_submissions(status);
CREATE INDEX IF NOT EXISTS idx_timecard_submissions_period ON timecard_submissions(period_month);
CREATE INDEX IF NOT EXISTS idx_timecard_submissions_reviewer ON timecard_submissions(reviewed_by);

-- Enable RLS
ALTER TABLE approvers ENABLE ROW LEVEL SECURITY;
ALTER TABLE approver_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE timecard_submissions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for approvers table
CREATE POLICY "Approvers can read own profile"
  ON approvers FOR SELECT
  TO authenticated
  USING (email = current_user);

CREATE POLICY "Approvers can update own profile"
  ON approvers FOR UPDATE
  TO authenticated
  USING (email = current_user)
  WITH CHECK (email = current_user);

-- RLS Policies for approver_permissions table
CREATE POLICY "Approvers can view own permissions"
  ON approver_permissions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM approvers
      WHERE approvers.id = approver_permissions.approver_id
      AND approvers.email = current_user
    )
  );

-- RLS Policies for timecard_submissions table
CREATE POLICY "Employees can view own submissions"
  ON timecard_submissions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = timecard_submissions.employee_id
      AND employees.email = current_user
    )
  );

CREATE POLICY "Employees can insert own submissions"
  ON timecard_submissions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = timecard_submissions.employee_id
      AND employees.email = current_user
    )
  );

CREATE POLICY "Employees can update own submissions"
  ON timecard_submissions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = timecard_submissions.employee_id
      AND employees.email = current_user
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.id = timecard_submissions.employee_id
      AND employees.email = current_user
    )
  );

CREATE POLICY "Approvers can view submissions for their departments"
  ON timecard_submissions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM approvers a
      JOIN approver_permissions ap ON ap.approver_id = a.id
      JOIN employees e ON e.id = timecard_submissions.employee_id
      WHERE a.email = current_user
      AND a.is_active = true
      AND (ap.department = 'All' OR ap.department = e.department)
      AND (ap.workplace_filter IS NULL OR ap.workplace_filter = e.workplace)
    )
  );

CREATE POLICY "Approvers can update submissions for their departments"
  ON timecard_submissions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM approvers a
      JOIN approver_permissions ap ON ap.approver_id = a.id
      JOIN employees e ON e.id = timecard_submissions.employee_id
      WHERE a.email = current_user
      AND a.is_active = true
      AND (ap.department = 'All' OR ap.department = e.department)
      AND (ap.workplace_filter IS NULL OR ap.workplace_filter = e.workplace)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM approvers a
      JOIN approver_permissions ap ON ap.approver_id = a.id
      JOIN employees e ON e.id = timecard_submissions.employee_id
      WHERE a.email = current_user
      AND a.is_active = true
      AND (ap.department = 'All' OR ap.department = e.department)
      AND (ap.workplace_filter IS NULL OR ap.workplace_filter = e.workplace)
    )
  );

CREATE POLICY "HR users can view all submissions"
  ON timecard_submissions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM hr_users
      WHERE hr_users.email = current_user
    )
  );

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_approvers_updated_at'
  ) THEN
    CREATE TRIGGER update_approvers_updated_at
      BEFORE UPDATE ON approvers
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_timecard_submissions_updated_at'
  ) THEN
    CREATE TRIGGER update_timecard_submissions_updated_at
      BEFORE UPDATE ON timecard_submissions
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
