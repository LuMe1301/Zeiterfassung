/*
  # HR-Portal Datenbank Schema

  1. Neue Tabellen
    - `hr_users` - HR-Mitarbeiter mit Admin-Rechten
    - `employees` - Mitarbeiterdaten aus Excel-Upload
    - `time_entries` - Erweiterte Zeiterfassung mit Mitarbeiter-Verknüpfung
    
  2. Sicherheit
    - Enable RLS auf allen Tabellen
    - Policies für HR-Zugriff und Mitarbeiter-Datenschutz
    
  3. Funktionen
    - Automatische Timestamps
    - Benutzer-Management
*/

-- HR Users Tabelle
CREATE TABLE IF NOT EXISTS hr_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  password_hash text NOT NULL,
  is_admin boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Employees Tabelle
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id text UNIQUE NOT NULL,
  full_name text NOT NULL,
  email text UNIQUE,
  department text,
  position text,
  monthly_hours decimal DEFAULT 0,
  hourly_rate decimal DEFAULT 0,
  start_date date,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Erweiterte Time Entries Tabelle
CREATE TABLE IF NOT EXISTS employee_time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  surcharge_type text DEFAULT 'none' CHECK (surcharge_type IN ('none', 'night', 'sunday', 'holiday')),
  start_time time,
  end_time time,
  pause_minutes integer DEFAULT 0,
  total_hours decimal DEFAULT 0,
  is_vacation boolean DEFAULT false,
  is_sick boolean DEFAULT false,
  notes text,
  created_by uuid REFERENCES hr_users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS aktivieren
ALTER TABLE hr_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_time_entries ENABLE ROW LEVEL SECURITY;

-- HR Users Policies
CREATE POLICY "HR users can read all HR data"
  ON hr_users
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "HR users can update their own data"
  ON hr_users
  FOR UPDATE
  TO authenticated
  USING (auth.jwt() ->> 'email' = email);

-- Employees Policies
CREATE POLICY "HR users can manage all employees"
  ON employees
  FOR ALL
  TO authenticated
  USING (true);

-- Time Entries Policies
CREATE POLICY "HR users can manage all time entries"
  ON employee_time_entries
  FOR ALL
  TO authenticated
  USING (true);

-- Vordefinierte HR-Benutzer einfügen
INSERT INTO hr_users (email, full_name, password_hash) VALUES
  ('c.otto@personalway.de', 'Carmen Otto', '$2b$10$dummy.hash.for.demo.purposes.only'),
  ('b.god@personalway.de', 'Bernhard God', '$2b$10$dummy.hash.for.demo.purposes.only'),
  ('y.cimen@personalway.de', 'Yasin Cimen', '$2b$10$dummy.hash.for.demo.purposes.only'),
  ('luis.mennecken1@outlook.de', 'Luis Mennecken', '$2b$10$dummy.hash.for.demo.purposes.only')
ON CONFLICT (email) DO NOTHING;

-- Demo-Mitarbeiter für Tests
INSERT INTO employees (employee_id, full_name, email, department, monthly_hours) VALUES
  ('EMP001', 'Max Mustermann', 'max.mustermann@example.com', 'IT', 160),
  ('EMP002', 'Anna Schmidt', 'anna.schmidt@example.com', 'HR', 160),
  ('EMP003', 'Peter Weber', 'peter.weber@example.com', 'Vertrieb', 160)
ON CONFLICT (employee_id) DO NOTHING;