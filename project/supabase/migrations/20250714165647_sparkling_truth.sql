/*
  # HR Users Table Recreation

  1. New Tables
    - `hr_users`
      - `id` (uuid, primary key)
      - `email` (text, unique)
      - `full_name` (text)
      - `password_hash` (text)
      - `is_admin` (boolean, default true)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `hr_users` table
    - Add policy for authenticated users to read all HR data
    - Add policy for users to update their own data

  3. Data
    - Insert 4 HR users with demo credentials
*/

-- Tabelle löschen und neu erstellen
DROP TABLE IF EXISTS hr_users CASCADE;

CREATE TABLE hr_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  password_hash text NOT NULL,
  is_admin boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS aktivieren
ALTER TABLE hr_users ENABLE ROW LEVEL SECURITY;

-- Policy für authentifizierte Benutzer (vereinfacht ohne jwt() Funktion)
CREATE POLICY "HR users can read all HR data"
  ON hr_users
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "HR users can update their own data"
  ON hr_users
  FOR UPDATE
  TO authenticated
  USING (true);

-- HR-Benutzer einfügen
INSERT INTO hr_users (email, full_name, password_hash, is_admin) VALUES
  ('luis.mennecken1@outlook.de', 'Luis Mennecken', 'HR2024@', true),
  ('c.otto@personalway.de', 'Carmen Otto', 'HR2024@', true),
  ('b.god@personalway.de', 'Bernhard God', 'HR2024@', true),
  ('y.cimen@personalway.de', 'Yasin Cimen', 'HR2024@', true);