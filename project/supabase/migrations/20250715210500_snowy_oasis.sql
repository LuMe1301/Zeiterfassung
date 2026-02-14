/*
  # Temporäre anonyme Policy für employee_time_entries

  1. Sicherheit
    - Temporäre Lösung für Entwicklung
    - Erlaubt anonymen Zugriff auf employee_time_entries
    - Sollte später durch proper Auth ersetzt werden

  2. Policies
    - Anonyme Benutzer können alle Operationen durchführen
    - Vereinfacht die Entwicklung
*/

-- Entferne alle bestehenden Policies
DROP POLICY IF EXISTS "Employees can insert own time entries" ON employee_time_entries;
DROP POLICY IF EXISTS "Employees can read own time entries" ON employee_time_entries;
DROP POLICY IF EXISTS "Employees can update own time entries" ON employee_time_entries;
DROP POLICY IF EXISTS "HR users can manage all time entries" ON employee_time_entries;

-- Erstelle temporäre anonyme Policies für Entwicklung
CREATE POLICY "Allow anonymous access to time entries"
  ON employee_time_entries
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Stelle sicher, dass RLS aktiviert ist
ALTER TABLE employee_time_entries ENABLE ROW LEVEL SECURITY;