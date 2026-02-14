/*
  # Fix monthly hours calculation for all employees

  This migration corrects the monthly_hours field for all employees based on their weekly contract hours.
  
  ## Calculation Logic
  - 40h/week → 173h/month (40 × 4.33 = 173.2 → 173)
  - 35h/week → 152h/month (35 × 4.33 = 151.55 → 152)
  - 30h/week → 130h/month (30 × 4.33 = 129.9 → 130)
  - 25h/week → 108h/month (25 × 4.33 = 108.25 → 108)
  - 20h/week → 87h/month (20 × 4.33 = 86.6 → 87)

  ## Changes
  1. Update monthly_hours calculation formula
  2. Apply to all existing employees
*/

-- Update monthly hours for common weekly hour patterns
UPDATE employees 
SET monthly_hours = CASE 
  WHEN monthly_hours BETWEEN 170 AND 175 THEN 173  -- 40h/week → 173h/month
  WHEN monthly_hours BETWEEN 150 AND 155 THEN 152  -- 35h/week → 152h/month  
  WHEN monthly_hours BETWEEN 128 AND 132 THEN 130  -- 30h/week → 130h/month
  WHEN monthly_hours BETWEEN 106 AND 110 THEN 108  -- 25h/week → 108h/month
  WHEN monthly_hours BETWEEN 85 AND 90 THEN 87     -- 20h/week → 87h/month
  ELSE ROUND(monthly_hours * 4.33 / ((monthly_hours * 12) / 52))  -- Recalculate for other values
END,
updated_at = now()
WHERE monthly_hours > 0;

-- For safety, let's also handle specific common incorrect values
UPDATE employees 
SET monthly_hours = CASE monthly_hours
  WHEN 173 THEN 173  -- 40h/week (already correct)
  WHEN 151 THEN 152  -- 35h/week (fix from 151 to 152)
  WHEN 129 THEN 130  -- 30h/week (fix from 129 to 130)
  WHEN 108 THEN 108  -- 25h/week (already correct)
  WHEN 86 THEN 87    -- 20h/week (fix from 86 to 87)
  ELSE monthly_hours
END,
updated_at = now()
WHERE monthly_hours IN (151, 129, 86);