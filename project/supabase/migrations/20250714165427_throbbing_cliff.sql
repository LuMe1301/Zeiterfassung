/*
  # HR-Benutzer neu erstellen

  1. Lösche alle bestehenden Benutzer
  2. Erstelle die 4 HR-Benutzer neu mit korrekten Daten
  3. Setze das Passwort auf HR2024@
*/

-- Lösche alle bestehenden Benutzer
DELETE FROM hr_users;

-- Erstelle die HR-Benutzer neu
INSERT INTO hr_users (email, full_name, password_hash, is_admin) VALUES
('c.otto@personalway.de', 'Carmen Otto', 'HR2024@', true),
('b.god@personalway.de', 'Bernhard God', 'HR2024@', true),
('y.cimen@personalway.de', 'Yasin Cimen', 'HR2024@', true),
('luis.mennecken1@outlook.de', 'Luis Mennecken', 'HR2024@', true);

-- Bestätige die Erstellung
SELECT 'HR-Benutzer erfolgreich erstellt:' as status;
SELECT email, full_name, password_hash FROM hr_users ORDER BY full_name;