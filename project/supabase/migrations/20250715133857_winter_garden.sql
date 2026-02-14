/*
  # Add missing fields to employees table

  1. New Columns
    - `end_date` (date, nullable) - Contract end date
    - `password_hash` (text, nullable) - Employee login password
    - `workplace` (text, nullable) - Work location (Einsatzort)

  2. Changes
    - Add the missing columns that are needed for CSV import
    - Update existing records to have default password
*/

-- Add missing columns to employees table
DO $$
BEGIN
  -- Add end_date column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'end_date'
  ) THEN
    ALTER TABLE employees ADD COLUMN end_date date;
  END IF;

  -- Add password_hash column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'password_hash'
  ) THEN
    ALTER TABLE employees ADD COLUMN password_hash text;
  END IF;

  -- Add workplace column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'workplace'
  ) THEN
    ALTER TABLE employees ADD COLUMN workplace text;
  END IF;
END $$;

-- Set default password for existing employees without password
UPDATE employees 
SET password_hash = '12345' 
WHERE password_hash IS NULL;