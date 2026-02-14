/*
  # HR-Benutzer korrekt erstellen

  1. Benutzer
    - Löscht eventuell vorhandene Benutzer
    - Erstellt neue HR-Benutzer mit korrekten Daten
    - Verwendet einfache Passwort-Validierung für Demo

  2. Sicherheit
    - Alle Benutzer haben Admin-Rechte
    - Passwort ist im Klartext für Demo-Zwecke
*/

-- Zuerst alle vorhandenen HR-Benutzer löschen
DELETE FROM hr_users;

-- HR-Benutzer mit korrekten Daten erstellen
INSERT INTO hr_users (email, full_name, password_hash, is_admin) VALUES
('c.otto@personalway.de', 'Carmen Otto', 'hr2024!', true),
('b.god@personalway.de', 'Bernhard God', 'hr2024!', true),
('y.cimen@personalway.de', 'Yasin Cimen', 'hr2024!', true),
('luis.mennecken1@outlook.de', 'Luis Mennecken', 'hr2024!', true);

-- Zusätzliche Demo-Mitarbeiter sicherstellen (falls nicht vorhanden)
INSERT INTO employees (employee_id, full_name, email, department, position, monthly_hours, hourly_rate, start_date, is_active) 
VALUES 
('EMP001', 'Max Mustermann', 'max.mustermann@personalway.de', 'IT', 'Entwickler', 160, 25.50, '2024-01-15', true),
('EMP002', 'Anna Schmidt', 'anna.schmidt@personalway.de', 'HR', 'Personalreferentin', 160, 22.00, '2024-02-01', true),
('EMP003', 'Thomas Weber', 'thomas.weber@personalway.de', 'Vertrieb', 'Vertriebsleiter', 160, 28.75, '2024-01-10', true),
('EMP004', 'Sarah Johnson', 'sarah.johnson@personalway.de', 'Marketing', 'Marketing Manager', 160, 24.25, '2024-03-01', true),
('EMP005', 'Michael Brown', 'michael.brown@personalway.de', 'IT', 'System Administrator', 160, 26.00, '2024-01-20', true)
ON CONFLICT (employee_id) DO NOTHING;