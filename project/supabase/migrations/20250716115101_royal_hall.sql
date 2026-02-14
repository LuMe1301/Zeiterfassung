/*
  # Korrektur der monatlichen Arbeitsstunden

  1. Problem
    - Aktuelle monatliche Stunden sind falsch berechnet
    - 40h/Woche sollte nicht 173h/Monat sein
    - Korrekte Berechnung: Wochenstunden × 4.345 (52 Wochen ÷ 12 Monate)

  2. Lösung
    - Alle monthly_hours basierend auf realistischen Wochenstunden neu berechnen
    - 40h/Woche = 174h/Monat (40 × 4.345 = 173.8 ≈ 174)
    - 35h/Woche = 152h/Monat (35 × 4.345 = 152.075 ≈ 152)
    - 30h/Woche = 130h/Monat (30 × 4.345 = 130.35 ≈ 130)

  3. Anpassung
    - Bestehende Mitarbeiter werden korrigiert
    - Zukünftige Imports verwenden korrekte Formel
*/

-- Korrigiere die monatlichen Stunden für alle Mitarbeiter
-- Annahme: Die meisten Vollzeit-Mitarbeiter haben 40h/Woche
UPDATE employees 
SET monthly_hours = CASE 
  -- Vollzeit 40h/Woche = 174h/Monat
  WHEN monthly_hours BETWEEN 170 AND 175 THEN 174
  -- Teilzeit 35h/Woche = 152h/Monat  
  WHEN monthly_hours BETWEEN 150 AND 155 THEN 152
  -- Teilzeit 30h/Woche = 130h/Monat
  WHEN monthly_hours BETWEEN 125 AND 135 THEN 130
  -- Teilzeit 25h/Woche = 109h/Monat
  WHEN monthly_hours BETWEEN 105 AND 115 THEN 109
  -- Teilzeit 20h/Woche = 87h/Monat
  WHEN monthly_hours BETWEEN 85 AND 95 THEN 87
  -- Minijob 15h/Woche = 65h/Monat
  WHEN monthly_hours BETWEEN 60 AND 70 THEN 65
  -- Minijob 10h/Woche = 43h/Monat
  WHEN monthly_hours BETWEEN 40 AND 50 THEN 43
  ELSE monthly_hours
END,
updated_at = now()
WHERE monthly_hours IS NOT NULL;