/*
  # Remove monthly_hours column from employees table

  1. Changes
    - Remove monthly_hours column from employees table
    - Keep only daily_hours as the source of truth
    - Vacation/sick days will use daily_hours value

  2. Impact
    - Simplifies data structure
    - daily_hours becomes the single source for working time calculations
*/

-- Remove monthly_hours column
ALTER TABLE employees DROP COLUMN IF EXISTS monthly_hours;