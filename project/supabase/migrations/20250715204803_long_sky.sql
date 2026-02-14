/*
  # Create temporary auth users for RLS

  1. Purpose
    - Create temporary Supabase Auth users for RLS policy compliance
    - Required for both HR and Employee operations
    
  2. Security Note
    - These are system users only for RLS authentication
    - Not for actual user authentication (we use custom tables)
*/

-- Note: This needs to be run manually in Supabase Auth, not via SQL
-- Go to Supabase Dashboard > Authentication > Users > Add User

-- Create HR temp user:
-- Email: hr-temp@system.local
-- Password: temp-password-for-rls

-- Create Employee temp user:  
-- Email: employee-temp@system.local
-- Password: temp-password-for-rls

-- These users enable RLS policies to work with our custom authentication system