import React, { useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle } from 'lucide-react';
import Papa from 'papaparse';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface ExcelUploadProps {
  onUploadComplete: () => void;
}

interface CSVRow {
  'Einsatzort': string;           // Spalte A
  'Firma': string;                // Spalte B  
  'Vorname': string;              // Spalte C
  'Nachname': string;             // Spalte D
  'Wöchentliche Arbeitszeit': string; // Spalte E
  'tägliche Arbeitszeit': string;     // Spalte F ← WICHTIG!
  'Auftragsbeginn': string;           // Spalte G
  'vorrausichtliches Ende': string;   // Spalte H
}
export const ExcelUpload: React.FC<ExcelUploadProps> = ({ onUploadComplete }) => {
  const { user } = useAuth();
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [importResults, setImportResults] = useState<{
    total: number;
    success: number;
    errors: string[];
  } | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    if (!file.name.match(/\.(csv|xlsx|xls)$/)) {
      setMessage({ type: 'error', text: 'Bitte wählen Sie eine CSV- oder Excel-Datei' });
      return;
    }

    setUploading(true);
    setMessage(null);
    setImportResults(null);

    try {
      if (file.name.endsWith('.csv')) {
        await handleCSVFile(file);
      } else {
        setMessage({ type: 'error', text: 'Excel-Import wird noch implementiert. Bitte verwenden Sie CSV.' });
        return;
      }
      
      onUploadComplete();
    } catch (error) {
      console.error('Import error:', error);
      setMessage({ type: 'error', text: 'Fehler beim Verarbeiten der Datei: ' + (error as Error).message });
    } finally {
      setUploading(false);
    }
  };

  const handleCSVFile = async (file: File) => {
    return new Promise<void>((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        delimiter: ';', // German CSV format
        complete: async (results) => {
          try {
            console.log('🔍 DEBUG: Papa Parse results:', {
              data: results.data.slice(0, 2),
              meta: results.meta,
              errors: results.errors
            });
            await processCSVData(results.data as CSVRow[]);
            resolve();
          } catch (error) {
            reject(error);
          }
        },
        error: (error) => {
          reject(new Error('CSV-Parsing-Fehler: ' + error.message));
        }
      });
    });
  };

  const processCSVData = async (data: CSVRow[]) => {
    console.log('🔍 CSV RAW DATA - Erste 3 Zeilen:', data.slice(0, 3));
    
    const validRows = data.filter(row => 
      row['Vorname'] && row['Nachname'] && row['Firma']
    );

    const employees = validRows.map(row => {
      const name = `${row['Vorname']} ${row['Nachname']}`;
      
      // SPALTE F: "tägliche Arbeitszeit" - ULTRA EINFACH!
      const dailyHoursRaw = row['tägliche Arbeitszeit'];
      console.log(`🔍 RAW SPALTE F für ${name}:`, dailyHoursRaw);
      
      const baseId = `${row['Vorname'].charAt(0).toLowerCase()}${row['Nachname'].toLowerCase().replace(/\s+/g, '')}`;
      
      // ULTRA SIMPLE: Nur Komma zu Punkt
      let dailyHours = 8.0;
      if (dailyHoursRaw !== undefined && dailyHoursRaw !== null && dailyHoursRaw !== '') {
        const stringValue = String(dailyHoursRaw).trim();
        const cleanValue = stringValue.replace(',', '.');
        console.log(`🔍 CLEAN VALUE für ${name}:`, cleanValue);
        const parsed = parseFloat(cleanValue);
        console.log(`🔍 PARSED für ${name}:`, parsed);
        if (!isNaN(parsed)) {
          dailyHours = parsed;
        }
      }
      
      console.log(`🔍 FINAL RESULT für ${name}: daily_hours = ${dailyHours}`);
      
      return {
        employee_id: baseId,
        full_name: name,
        email: `${row['Vorname'].toLowerCase()}.${row['Nachname'].toLowerCase().replace(/\s+/g, '')}@${row['Firma'].toLowerCase().replace(/[^a-z0-9]/g, '').replace(/gmbh.*/, '')}.de`,
        workplace: row['Einsatzort'],
        department: row['Firma'],
        position: 'Mitarbeiter',
        daily_hours: dailyHours,
        hourly_rate: 15.00,
        start_date: parseGermanDate(row['Auftragsbeginn']),
        end_date: parseGermanDate(row['vorrausichtliches Ende']),
        password_hash: '12345',
        is_active: true
      };
    });

    // Call Edge Function for secure import
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/import-employees`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ employees })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const results = await response.json();
      setImportResults(results);
      
      if (results.newEmployees > 0) {
        setMessage({ 
          type: 'success', 
          text: `${results.newEmployees === 1 ? 'Es wurde 1 neuer Mitarbeiter erkannt' : `Es wurden ${results.newEmployees} neue Mitarbeiter erkannt`} und erfolgreich importiert!` 
        });
      } else if (results.existingEmployees > 0) {
        setMessage({ 
          type: 'success', 
          text: `Alle ${results.existingEmployees} Mitarbeiter sind bereits im System vorhanden.` 
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: 'Kein Mitarbeiter konnte importiert werden.' 
        });
      }
    } catch (error) {
      console.error('Edge Function error:', error);
      setMessage({ 
        type: 'error', 
        text: 'Fehler beim Import: ' + (error as Error).message 
      });
      setImportResults({
        total: validRows.length,
        success: 0,
        newEmployees: 0,
        existingEmployees: 0,
        errors: [`Import-Fehler: ${(error as Error).message}`]
      });
    }
  };

  // Calculate actual workdays (Monday-Friday) in a date range
  const calculateWorkdays = (startDate: Date, endDate: Date): number => {
    let workdays = 0;
    const current = new Date(startDate);
    
    while (current <= endDate) {
      const dayOfWeek = current.getDay();
      // Monday = 1, Tuesday = 2, ..., Friday = 5
      if (dayOfWeek >= 1 && dayOfWeek <= 5) {
        workdays++;
      }
      current.setDate(current.getDate() + 1);
    }
    
    return workdays;
  };

  const parseGermanDate = (dateStr: string): string | null => {
    if (!dateStr) return null;
    
    // Handle DD.MM.YYYY format
    const match = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (match) {
      const [, day, month, year] = match;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    return null;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 mb-2">Excel-Datei hochladen</h2>
        <p className="text-gray-600">
          Laden Sie eine CSV- oder Excel-Datei mit Mitarbeiterdaten hoch.
        </p>
      </div>

      <div className="p-6">
        <div
          className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragActive
              ? 'border-blue-400 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileInput}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={uploading}
          />

          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              {uploading ? (
                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              ) : (
                <FileSpreadsheet className="w-8 h-8 text-blue-600" />
              )}
            </div>

            <div>
              <p className="text-lg font-medium text-gray-800 mb-2">
                {uploading ? 'Verarbeite Datei...' : 'CSV/Excel-Datei hier ablegen'}
              </p>
              <p className="text-gray-600">
                oder <span className="text-blue-600 font-medium">klicken zum Auswählen</span>
              </p>
            </div>

            <div className="text-sm text-gray-500">
              Unterstützte Formate: .csv, .xlsx, .xls (max. 10MB)
            </div>
          </div>
        </div>

        {message && (
          <div className={`mt-4 p-4 rounded-lg flex items-center gap-3 ${
            message.type === 'success' 
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {importResults && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-medium text-blue-800 mb-2">Import-Ergebnisse:</h3>
            <div className="text-sm text-blue-700 space-y-1">
              <p>• Gesamt: {importResults.total} Datensätze</p>
              <p>• Neue Mitarbeiter: {importResults.newEmployees}</p>
              <p>• Bereits vorhanden: {importResults.existingEmployees}</p>
              <p>• Fehler: {importResults.errors.length}</p>
            </div>
            
            {importResults.errors.length > 0 && (
              <div className="mt-3">
                <p className="font-medium text-red-800 mb-1">Fehlerdetails:</p>
                <div className="text-xs text-red-700 max-h-32 overflow-y-auto">
                  {importResults.errors.map((error, index) => (
                    <p key={index}>• {error}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-medium text-gray-800 mb-2">Unterstützte CSV-Spalten:</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
            <div>• <strong>Einsatzort</strong></div>
            <div>• <strong>Firma</strong></div>
            <div>• <strong>Vorname</strong></div>
            <div>• <strong>Nachname</strong></div>
            <div>• <strong>Wöchentliche Arbeitszeit</strong></div>
            <div>• <strong>tägliche Arbeitszeit</strong> ← HAUPTWERT</div>
            <div>• <strong>Auftragsbeginn</strong></div>
            <div>• <strong>vorrausichtliches Ende</strong></div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            <strong>WICHTIG:</strong> Nur die "tägliche Arbeitszeit" (Spalte F) wird verwendet! 
            Wochenstunden und Monatsstunden werden automatisch berechnet.
            Format: Semikolon-getrennt (;), Dezimalzahlen mit Komma (8,0 oder 7,5)
          </p>
        </div>
      </div>
    </div>
  );
};