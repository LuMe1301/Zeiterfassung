/*
  # Demo HR-Benutzer erstellen

  1. Neue HR-Benutzer
    - Carmen Otto (c.otto@personalway.de)
    - Bernhard God (b.god@personalway.de)
    - Yasin Cimen (y.cimen@personalway.de)
    - Luis Mennecken (luis.mennecken1@outlook.de)
  
  2. Alle mit Admin-Rechten
    - Passwort-Hash für "hr2024!" wird gespeichert
    - is_admin = true für alle
*/

-- Demo HR-Benutzer einfügen
INSERT INTO hr_users (email, full_name, password_hash, is_admin) VALUES
('c.otto@personalway.de', 'Carmen Otto', '$2a$10$demo.hash.for.hr2024', true),
('b.god@personalway.de', 'Bernhard God', '$2a$10$demo.hash.for.hr2024', true),
('y.cimen@personalway.de', 'Yasin Cimen', '$2a$10$demo.hash.for.hr2024', true),
('luis.mennecken1@outlook.de', 'Luis Mennecken', '$2a$10$demo.hash.for.hr2024', true)
ON CONFLICT (email) DO NOTHING;

-- Demo-Mitarbeiter für Tests einfügen
INSERT INTO employees (employee_id, full_name, email, department, position, monthly_hours, hourly_rate, start_date) VALUES
('EMP001', 'Max Mustermann', 'max.mustermann@example.com', 'IT', 'Entwickler', 160, 25.00, '2024-01-01'),
('EMP002', 'Anna Schmidt', 'anna.schmidt@example.com', 'Marketing', 'Marketing Manager', 160, 22.50, '2024-01-15'),
('EMP003', 'Peter Weber', 'peter.weber@example.com', 'Vertrieb', 'Vertriebsmitarbeiter', 160, 20.00, '2024-02-01'),
('EMP004', 'Lisa Müller', 'lisa.mueller@example.com', 'HR', 'HR Specialist', 160, 24.00, '2024-02-15'),
('EMP005', 'Tom Fischer', 'tom.fischer@example.com', 'IT', 'System Administrator', 160, 26.50, '2024-03-01')
ON CONFLICT (employee_id) DO NOTHING;

-- Demo-Zeiteinträge für aktuellen Monat
DO $$
DECLARE
    current_month_start DATE := DATE_TRUNC('month', CURRENT_DATE);
    emp_record RECORD;
    day_counter INTEGER;
    entry_date DATE;
BEGIN
    -- Für jeden Mitarbeiter Zeiteinträge für den aktuellen Monat erstellen
    FOR emp_record IN SELECT id FROM employees WHERE is_active = true LOOP
        day_counter := 1;
        
        -- Für jeden Tag des Monats (außer Wochenenden)
        WHILE day_counter <= 31 LOOP
            entry_date := current_month_start + (day_counter - 1);
            
            -- Nur wenn der Tag im aktuellen Monat liegt und kein Wochenende ist
            IF EXTRACT(MONTH FROM entry_date) = EXTRACT(MONTH FROM current_month_start) 
               AND EXTRACT(DOW FROM entry_date) NOT IN (0, 6) THEN
                
                INSERT INTO employee_time_entries (
                    employee_id, 
                    entry_date, 
                    surcharge_type,
                    start_time, 
                    end_time, 
                    pause_minutes, 
                    total_hours,
                    is_vacation,
                    is_sick
                ) VALUES (
                    emp_record.id,
                    entry_date,
                    'none',
                    '09:00',
                    '17:00',
                    30,
                    7.5,
                    false,
                    false
                ) ON CONFLICT DO NOTHING;
            END IF;
            
            day_counter := day_counter + 1;
        END LOOP;
    END LOOP;
END $$;