/*
  # Create set_config function for employee context

  1. New Functions
    - `set_config` function to set session variables for RLS
    - Allows setting employee context for time entry policies

  2. Security
    - Function is accessible to public for employee login
    - Only sets app-specific configuration variables
*/

-- Create function to set configuration variables
CREATE OR REPLACE FUNCTION set_config(
  setting_name text,
  setting_value text,
  is_local boolean DEFAULT false
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only allow setting app-specific configurations
  IF setting_name NOT LIKE 'app.%' THEN
    RAISE EXCEPTION 'Only app configuration settings are allowed';
  END IF;
  
  -- Set the configuration
  PERFORM set_config(setting_name, setting_value, is_local);
  
  RETURN setting_value;
END;
$$;

-- Grant execute permission to public (needed for employee login)
GRANT EXECUTE ON FUNCTION set_config(text, text, boolean) TO public;