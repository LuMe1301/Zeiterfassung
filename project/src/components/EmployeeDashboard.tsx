import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Clock, Calendar, User, LogOut, Key, Save, AlertCircle, CheckCircle, Plus, Trash2, Send, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, EmployeeTimeEntry, TimecardSubmission } from '../lib/supabase';
import { feiertageNRW2025 } from './feiertageNRW2025';

export const EmployeeDashboard: React.FC = () => {
  const { user, logout, changePassword, supabaseConfigured } = useAuth();
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [selectedPeriod, setSelectedPeriod] = useState<'current' | 'previous' | 'last3months'>('current');
  const [timeEntries, setTimeEntries] = useState<EmployeeTimeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingEntries, setEditingEntries] = useState<{[key: string]: Partial<EmployeeTimeEntry>}>({});
  const [savingDates, setSavingDates] = useState<Set<string>>(new Set());
  const [monthlyTotalMinutes, setMonthlyTotalMinutes] = useState(0);
  const isLoadingRef = useRef(false);
  const [submission, setSubmission] = useState<TimecardSubmission | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const isHoliday = (dateStr: string): boolean => {
    return feiertageNRW2025.some(feiertag => feiertag.datum === dateStr);
  };

  const getHolidayName = (dateStr: string): string | null => {
    const feiertag = feiertageNRW2025.find(f => f.datum === dateStr);
    return feiertag ? feiertag.name : null;
  };

  const generatePeriodDays = () => {
    const { start, end } = getPeriodDates();
    const days = [];

    const current = new Date(start);
    while (current <= end) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return days;
  };

  const getTimeEntriesForDate = (date: Date): EmployeeTimeEntry[] => {
    const dateStr = formatDateLocal(date);
    return timeEntries.filter(entry => entry.entry_date === dateStr);
  };

  const createEmptyEntry = (date: Date): EmployeeTimeEntry => {
    const dateStr = formatDateLocal(date);
    return {
      id: `temp-${dateStr}`,
      employee_id: user?.id || '',
      entry_date: dateStr,
      surcharge_type: 'none',
      start_time: null,
      end_time: null,
      pause_minutes: 0,
      total_hours: 0,
      is_vacation: false,
      is_sick: false,
      notes: null,
      created_by: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  };

  const formatTimeInput = (value: string): string => {
    if (value.includes(':')) {
      const parts = value.split(':');
      if (parts.length === 2) {
        const hours = parts[0].padStart(2, '0').slice(0, 2);
        const minutes = parts[1].padStart(2, '0').slice(0, 2);
        return `${hours}:${minutes}`;
      }
    }

    const digits = value.replace(/\D/g, '');

    if (digits.length === 0) return '';
    if (digits.length === 1) return `0${digits}:00`;
    if (digits.length === 2) return `${digits}:00`;
    if (digits.length === 3) return `0${digits[0]}:${digits.slice(1)}`;
    if (digits.length >= 4) return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;

    return value;
  };

  const validateTimeFormat = (time: string): boolean => {
    if (!time) return true;
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  };

  const getEditingEntry = (entry: EmployeeTimeEntry): Partial<EmployeeTimeEntry> => {
    const editingData = editingEntries[entry.id] || {};

    return {
      surcharge_type: editingData.surcharge_type !== undefined ? editingData.surcharge_type : entry.surcharge_type,
      start_time: editingData.start_time !== undefined ? editingData.start_time : (entry.start_time ? entry.start_time.substring(0, 5) : ''),
      end_time: editingData.end_time !== undefined ? editingData.end_time : (entry.end_time ? entry.end_time.substring(0, 5) : ''),
      pause_minutes: editingData.pause_minutes !== undefined ? editingData.pause_minutes : entry.pause_minutes,
      is_vacation: editingData.is_vacation !== undefined ? editingData.is_vacation : entry.is_vacation,
      is_sick: editingData.is_sick !== undefined ? editingData.is_sick : entry.is_sick
    };
  };

  const updateEditingEntry = (id: string, field: string, value: any) => {
    console.log(`🔧 updateEditingEntry: ${id} → ${field} = ${value}`);

    setEditingEntries(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  };

const calculateTotalHours = (
  startTime?: string | null,
  endTime?: string | null,
  pauseMinutes: number = 0
): number => {
  if (!startTime && !endTime) return 0;

  const actualStart = (startTime && startTime.trim() !== '') ? startTime : '00:00';
  const actualEnd   = (endTime && endTime.trim() !== '') ? endTime   : '24:00';

  const [startHour, startMin] = actualStart.split(':').map(Number);
  const [endHour, endMin] = actualEnd.split(':').map(Number);

    let startMinutes = startHour * 60 + startMin;
    let endMinutes = endHour * 60 + endMin;

    if (endHour === 24) {
      endMinutes = 24 * 60;
    }

    if (endMinutes < startMinutes && endHour < 24) {
      endMinutes += 24 * 60;
      console.log(`🌙 OVERNIGHT: ${actualStart}-${actualEnd} (crosses midnight)`);
    }

    const totalMinutes = endMinutes - startMinutes;

    const pauseHours = pauseMinutes / 60;
    const totalHours = Math.max(0, (totalMinutes / 60) - pauseHours);

    console.log(`✅ CALC RESULT: ${actualStart}-${actualEnd}, Pause: ${pauseMinutes}min → ${totalHours.toFixed(2)}h`);

    return totalHours;
  };

  const addShift = (date: Date) => {
    const dateStr = formatDateLocal(date);
    const existingEntries = timeEntries.filter(entry => entry.entry_date === dateStr);
    const shiftNumber = existingEntries.length + 1;

    const newEntry: EmployeeTimeEntry = {
      id: `temp-${dateStr}-shift${shiftNumber}`,
      employee_id: user?.id || '',
      entry_date: dateStr,
      surcharge_type: 'none',
      start_time: null,
      end_time: null,
      pause_minutes: 0,
      total_hours: 0,
      is_vacation: false,
      is_sick: false,
      notes: null,
      created_by: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setTimeEntries(prev => [...prev, newEntry].sort((a, b) => a.entry_date.localeCompare(b.entry_date)));
  };

  const deleteShift = async (id: string) => {
    if (id.startsWith('temp-')) {
      setTimeEntries(prev => prev.filter(entry => entry.id !== id));
      setEditingEntries(prev => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
    } else {
      const { error } = await supabase
        .from('employee_time_entries')
        .delete()
        .eq('id', id);

      if (!error) {
        setTimeEntries(prev => prev.filter(entry => entry.id !== id));
        loadMonthlyTotal();
      }
    }
  };

  const saveTimeEntry = async (id: string) => {
    const isTemporary = id.startsWith('temp-');

    const editingData = editingEntries[id];
    if (!editingData) return;

    setSavingDates(prev => new Set(prev).add(id));

    try {
      if (editingData.start_time && !validateTimeFormat(editingData.start_time)) {
        alert('Ungültiges Startzeit-Format. Bitte verwenden Sie HH:MM');
        return;
      }
      if (editingData.end_time && !validateTimeFormat(editingData.end_time)) {
        alert('Ungültiges Endzeit-Format. Bitte verwenden Sie HH:MM');
        return;
      }

      const dateStr = isTemporary
        ? id.replace(/^temp-/, '').replace(/-shift\d+$/, '')
        : timeEntries.find(e => e.id === id)?.entry_date || '';

      let updateData: any = {
        surcharge_type: editingData.surcharge_type,
        start_time: editingData.start_time || null,
        end_time: editingData.end_time || null,
        pause_minutes: editingData.pause_minutes || 0,
        is_vacation: editingData.is_vacation || false,
        is_sick: editingData.is_sick || false,
        updated_at: new Date().toISOString()
      };

      const holidayName = getHolidayName(dateStr);
      if (holidayName && !updateData.is_vacation && !updateData.is_sick) {
        updateData.surcharge_type = 'holiday';
        updateData.notes = `Feiertagsarbeit: ${holidayName}`;
        console.log('🎉 [SAVE] Detected holiday:', holidayName);
      }

      let totalHours = 0;
      if (updateData.is_vacation || updateData.is_sick) {
        totalHours = user?.daily_hours || 8.0;
        updateData.start_time = null;
        updateData.end_time = null;
        updateData.pause_minutes = 0;
      } else if (updateData.start_time || updateData.end_time) {
        totalHours = calculateTotalHours(updateData.start_time, updateData.end_time, updateData.pause_minutes);
        console.log('💾 [SAVE] Calculated total hours:', totalHours);
      }
      updateData.total_hours = totalHours;
      console.log('💾 [SAVE] Saving entry with total_hours:', totalHours);

      if (isTemporary) {
        const dateStr = id.replace(/^temp-/, '').replace(/-shift\d+$/, '');
        const { data, error } = await supabase
          .from('employee_time_entries')
          .insert({
            employee_id: user?.id,
            entry_date: dateStr,
            surcharge_type: 'none',
            created_by: user?.id,
            ...updateData
          })
          .select()
          .single();

        if (!error && data) {
          setTimeEntries(prev => prev.filter(e => e.id !== id).concat(data).sort((a, b) => a.entry_date.localeCompare(b.entry_date)));
          console.log('✅ [SAVE] New entry saved:', data);
        }
      } else {
        const { error } = await supabase
          .from('employee_time_entries')
          .update(updateData)
          .eq('id', id);

        if (!error) {
          setTimeEntries(prev => prev.map(entry =>
            entry.id === id ? { ...entry, ...updateData } : entry
          ));
          console.log('✅ [SAVE] Entry updated with total_hours:', updateData.total_hours);
        }
      }

      setEditingEntries(prev => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });

      loadMonthlyTotal();

    } finally {
      setSavingDates(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const getPeriodDates = () => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    switch (selectedPeriod) {
      case 'current':
        return {
          start: new Date(currentYear, currentMonth, 1),
          end: new Date(currentYear, currentMonth + 1, 0),
          label: 'Aktueller Abrechnungszeitraum'
        };
      case 'previous':
        return {
          start: new Date(currentYear, currentMonth - 1, 1),
          end: new Date(currentYear, currentMonth, 0),
          label: 'Vorheriger Abrechnungszeitraum'
        };
      case 'last3months':
        return {
          start: new Date(currentYear, currentMonth - 3, 1),
          end: new Date(currentYear, currentMonth, 0),
          label: 'Letzte 3 Monate'
        };
      default:
        return {
          start: new Date(currentYear, currentMonth, 1),
          end: new Date(currentYear, currentMonth + 1, 0),
          label: 'Aktueller Abrechnungszeitraum'
        };
    }
  };

  const calculateWorkdays = (startDate: Date, endDate: Date): number => {
    let workdays = 0;
    const current = new Date(startDate);

    while (current <= endDate) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek >= 1 && dayOfWeek <= 5) {
        workdays++;
      }
      current.setDate(current.getDate() + 1);
    }

    return workdays;
  };

  const getExpectedMonthlyHours = (): number => {
    if (!user?.daily_hours) return 160;

    const { start, end } = getPeriodDates();
    const workdays = calculateWorkdays(start, end);
    return user.daily_hours * workdays;
  };

  const loadTimeEntries = useCallback(async () => {
    if (isLoadingRef.current) {
      console.log('🔒 [LOAD] Already loading, skipping...');
      return;
    }

    console.log('🔍 [LOAD] Starting loadTimeEntries...');
    console.log('🔍 [LOAD] Supabase configured:', supabaseConfigured);
    console.log('🔍 [LOAD] Supabase client exists:', !!supabase);
    console.log('🔍 [LOAD] User exists:', !!user);

    if (!supabaseConfigured || !supabase) {
      console.log('⚠️ [LOAD] Supabase not available - using empty data');
      setLoading(false);
      setTimeEntries([]);
      return;
    }

    if (!user) {
      console.log('⚠️ [LOAD] No user - stopping');
      setLoading(false);
      return;
    }

    isLoadingRef.current = true;
    setLoading(true);
    console.log('🔍 [LOAD] Loading time entries for user:', user.full_name);

    try {
      const { start, end } = getPeriodDates();
      const startDate = formatDateLocal(start);
      const endDate = formatDateLocal(end);

      console.log('📅 [LOAD] Date range:', startDate, 'to', endDate);
      console.log('🔍 [LOAD] Employee ID:', user.id);

      const { data, error } = await supabase
        .from('employee_time_entries')
        .select('*')
        .eq('employee_id', user.id)
        .gte('entry_date', startDate)
        .lte('entry_date', endDate)
        .order('entry_date', { ascending: true })
        .order('start_time', { ascending: true, nullsFirst: false });

      console.log('📊 [LOAD] Query result:', {
        data: data,
        dataLength: data?.length || 0,
        error: error
      });

      if (error) {
        console.error('❌ Error loading time entries:', error);
        console.error('❌ Error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        setTimeEntries([]);
      } else {
        console.log('✅ [LOAD] Successfully loaded', data?.length || 0, 'time entries');
        setTimeEntries(data || []);
      }
    } catch (error) {
      console.error('❌ Network error loading time entries:', error);
      setTimeEntries([]);
    }

    isLoadingRef.current = false;
    setLoading(false);
    console.log('🎯 [LOAD] loadTimeEntries completed');
  }, [user?.id, selectedPeriod, supabaseConfigured]);

  useEffect(() => {
    if (user?.id && supabaseConfigured) {
      loadTimeEntries();
      loadSubmission();
    }
  }, [user?.id, selectedPeriod, supabaseConfigured, loadTimeEntries]);

  const loadSubmission = async () => {
    if (!user?.id || !supabaseConfigured || !supabase) return;

    const { start } = getPeriodDates();
    const periodMonth = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;

    const { data, error } = await supabase
      .from('timecard_submissions')
      .select('*')
      .eq('employee_id', user.id)
      .eq('period_month', periodMonth)
      .maybeSingle();

    if (!error && data) {
      setSubmission(data);
    } else {
      setSubmission(null);
    }
  };

  const handleSubmitTimecard = async () => {
    if (!user?.id || !supabaseConfigured || !supabase) return;

    setSubmitting(true);
    try {
      const { start } = getPeriodDates();
      const periodMonth = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;

      if (submission) {
        console.log('📝 Updating existing submission:', submission.id);
        const { data, error } = await supabase
          .from('timecard_submissions')
          .update({
            status: 'submitted',
            submitted_at: new Date().toISOString()
          })
          .eq('id', submission.id)
          .select();

        if (error) {
          console.error('❌ Error updating submission:', error);
          alert('Fehler beim Einreichen der Zeitkarte: ' + error.message);
        } else {
          console.log('✅ Submission updated successfully:', data);
          await loadSubmission();
        }
      } else {
        console.log('📝 Creating new submission for employee:', user.id);
        const { data, error } = await supabase
          .from('timecard_submissions')
          .insert({
            employee_id: user.id,
            period_month: periodMonth,
            status: 'submitted',
            submitted_at: new Date().toISOString()
          })
          .select();

        if (error) {
          console.error('❌ Error creating submission:', error);
          alert('Fehler beim Einreichen der Zeitkarte: ' + error.message);
        } else {
          console.log('✅ Submission created successfully:', data);
          await loadSubmission();
        }
      }
    } catch (err) {
      console.error('❌ Exception in handleSubmitTimecard:', err);
      alert('Fehler beim Einreichen der Zeitkarte.');
    } finally {
      setSubmitting(false);
    }
  };

  const loadMonthlyTotal = useCallback(async () => {
    if (!user?.id || !supabaseConfigured || !supabase) return;

    try {
      const { start, end } = getPeriodDates();
      const fromDate = formatDateLocal(start);
      const toDate = formatDateLocal(end);

      console.log('📊 [TOTAL] Loading monthly total for period:', fromDate, 'to', toDate);

      const { data, error } = await supabase
        .from('employee_time_entries')
        .select('total_hours')
        .eq('employee_id', user.id)
        .gte('entry_date', fromDate)
        .lte('entry_date', toDate);

      if (error) {
        console.error('❌ [TOTAL] Error loading monthly total:', error);
        return;
      }

      const totalMinutes = data?.reduce((sum, entry) => {
        const hours = entry.total_hours || 0;
        return sum + (hours * 60);
      }, 0) || 0;

      setMonthlyTotalMinutes(totalMinutes);

    } catch (error) {
      console.error('❌ [TOTAL] Exception loading monthly total:', error);
    }
  }, [user?.id, selectedPeriod, supabaseConfigured]);

  useEffect(() => {
    calculateDisplayedTotal();
  }, [loadMonthlyTotal]);

  const calculateDisplayedTotal = () => {
    let totalMinutes = 0;

    generatePeriodDays().forEach((date) => {
      const existingEntries = getTimeEntriesForDate(date);
      const entries = existingEntries.length > 0 ? existingEntries : [createEmptyEntry(date)];

      entries.forEach((entry) => {
        const editingData = getEditingEntry(entry);

        let displayHours = 0;

        if (editingData.is_vacation || editingData.is_sick) {
          displayHours = user?.daily_hours || 8.0;
        } else {
          const currentStartTime = editingData.start_time !== undefined ? editingData.start_time : (entry.start_time || '');
          const currentEndTime = editingData.end_time !== undefined ? editingData.end_time : (entry.end_time || '');
          const currentPause = editingData.pause_minutes !== undefined ? editingData.pause_minutes : entry.pause_minutes;

          if (currentStartTime || currentEndTime) {
            displayHours = calculateTotalHours(currentStartTime, currentEndTime, currentPause || 0);
          } else if (entry.total_hours) {
            displayHours = entry.total_hours;
          }
        }

        totalMinutes += displayHours * 60;
      });
    });

    console.log('📊 [DISPLAY TOTAL] Calculated total minutes:', totalMinutes);
    console.log('📊 [DISPLAY TOTAL] Calculated total hours:', (totalMinutes / 60).toFixed(2));
    setMonthlyTotalMinutes(totalMinutes);
  };

  useEffect(() => {
    calculateDisplayedTotal();
  }, [editingEntries, timeEntries, selectedPeriod, user?.daily_hours]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'Passwörter stimmen nicht überein' });
      return;
    }

    if (newPassword.length < 5) {
      setPasswordMessage({ type: 'error', text: 'Passwort muss mindestens 5 Zeichen lang sein' });
      return;
    }

    const success = await changePassword(newPassword);

    if (success) {
      setPasswordMessage({ type: 'success', text: 'Passwort erfolgreich geändert!' });
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setShowPasswordChange(false);
        setPasswordMessage(null);
      }, 2000);
    } else {
      setPasswordMessage({ type: 'error', text: 'Fehler beim Ändern des Passworts' });
    }
  };

  const formatHours = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  const getFirstName = (fullName: string) => {
    return fullName.split(' ')[0];
  };

  const hasUnsavedChanges = (entry: EmployeeTimeEntry): boolean => {
    const editing = editingEntries[entry.id];
    if (!editing) return false;

    const isTemporary = entry.id.startsWith('temp-');
    if (isTemporary) return true;

    return (
      (editing.start_time !== undefined && editing.start_time !== entry.start_time) ||
      (editing.end_time !== undefined && editing.end_time !== entry.end_time) ||
      (editing.pause_minutes !== undefined && editing.pause_minutes !== entry.pause_minutes) ||
      (editing.surcharge_type !== undefined && editing.surcharge_type !== entry.surcharge_type) ||
      (editing.is_vacation !== undefined && editing.is_vacation !== entry.is_vacation) ||
      (editing.is_sick !== undefined && editing.is_sick !== entry.is_sick) ||
      (editing.notes !== undefined && editing.notes !== entry.notes)
    );
  };

  const renderTimeEntryRow = (entry: EmployeeTimeEntry, date: Date, index: number, isWeekend: boolean, totalEntriesForDate: number) => {
    const isTemporary = entry.id.startsWith('temp-');
    const editingData = getEditingEntry(entry);
    const canDelete = index > 0;
    const showSaveButton = hasUnsavedChanges(entry);
    const dateStr = formatDateLocal(date);
    const holidayName = getHolidayName(dateStr);
    const isHolidayDate = holidayName !== null;

    let displayHours = 0;

    if (editingData.is_vacation || editingData.is_sick) {
      displayHours = user?.daily_hours || 8.0;
    } else {
      const currentStartTime = editingData.start_time !== undefined ? editingData.start_time : (entry.start_time || '');
      const currentEndTime = editingData.end_time !== undefined ? editingData.end_time : (entry.end_time || '');
      const currentPause = editingData.pause_minutes !== undefined ? editingData.pause_minutes : entry.pause_minutes;

      if (currentStartTime || currentEndTime) {
        displayHours = calculateTotalHours(currentStartTime, currentEndTime, currentPause || 0);
      } else if (entry.total_hours) {
        displayHours = entry.total_hours;
      }
    }

    return (
      <tr key={entry.id} className={`hover:bg-gray-50 ${editingEntries[entry.id] ? 'bg-yellow-50' : ''} ${isHolidayDate ? 'bg-amber-50' : isWeekend ? 'bg-blue-50' : ''} ${isTemporary ? 'opacity-60' : ''}`}>
        <td className="py-3 px-4 font-medium text-gray-800">
          {index === 0 ? (
            <div className="flex flex-col">
              <span>{date.toLocaleDateString('de-DE', { weekday: 'short' })}</span>
              <span className="text-sm text-gray-500">{date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</span>
              {isHolidayDate && (
                <span className="text-xs font-semibold text-amber-700 mt-1">{holidayName}</span>
              )}
            </div>
          ) : (
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Schicht {index + 1}</span>
            </div>
          )}
          {isTemporary && <span className="text-xs text-orange-500">Neu</span>}
        </td>
        <td className="py-3 px-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => addShift(date)}
              className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors"
              title="Neue Schicht hinzufügen"
            >
              <Plus className="w-4 h-4" />
            </button>
            {canDelete && (
              <button
                onClick={() => deleteShift(entry.id)}
                className="flex items-center justify-center w-8 h-8 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                title="Schicht löschen"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </td>
        <td className="py-3 px-4">
          <input
            type="text"
            value={editingEntries[entry.id]?.start_time ?? (entry.start_time ? entry.start_time.substring(0, 5) : '')}
            onChange={(e) => {
              updateEditingEntry(entry.id, 'start_time', e.target.value);
            }}
            onBlur={(e) => {
              const formatted = formatTimeInput(e.target.value);
              updateEditingEntry(entry.id, 'start_time', formatted);
            }}
            className="px-2 py-1 border-2 border-gray-400 rounded text-sm focus:ring-1 focus:ring-green-500 font-mono"
            disabled={getEditingEntry(entry).is_vacation || getEditingEntry(entry).is_sick}
            maxLength={5}
          />
        </td>
        <td className="py-3 px-4">
          <input
            type="text"
            value={editingEntries[entry.id]?.end_time ?? (entry.end_time ? entry.end_time.substring(0, 5) : '')}
            onChange={(e) => {
              updateEditingEntry(entry.id, 'end_time', e.target.value);
            }}
            onBlur={(e) => {
              const formatted = formatTimeInput(e.target.value);
              updateEditingEntry(entry.id, 'end_time', formatted);
            }}
            className="px-2 py-1 border-2 border-gray-400 rounded text-sm focus:ring-1 focus:ring-green-500 font-mono"
            disabled={getEditingEntry(entry).is_vacation || getEditingEntry(entry).is_sick}
            maxLength={5}
          />
        </td>
        <td className="py-3 px-4">
          <input
            type="number"
            min="0"
            max="480"
            value={getEditingEntry(entry).pause_minutes}
            onChange={(e) => updateEditingEntry(entry.id, 'pause_minutes', parseInt(e.target.value) || 0)}
            className="w-16 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-green-500"
            disabled={getEditingEntry(entry).is_vacation || getEditingEntry(entry).is_sick}
          />
        </td>
        <td className="py-3 px-4 font-medium text-green-600">
          {displayHours > 0 ? formatHours(displayHours * 60) : '-'}
          {editingData.is_vacation && ' (Urlaub)'}
          {editingData.is_sick && ' (Krank)'}
          {isHolidayDate && !editingData.is_vacation && !editingData.is_sick && displayHours > 0 && (
            <div className="text-xs font-semibold text-amber-700 mt-1">
              Feiertagsarbeit
            </div>
          )}
          {entry.notes && entry.notes.includes('Nachtschicht') && (
            <div className="text-xs text-purple-600 mt-1">
              {entry.notes}
            </div>
          )}
        </td>
        <td className="py-3 px-4">
          <div className="flex gap-2">
            <label className="flex items-center gap-1 text-sm">
              <input
                type="checkbox"
                checked={!!getEditingEntry(entry).is_vacation}
                onChange={(e) => {
                  updateEditingEntry(entry.id, 'is_vacation', e.target.checked);
                  if (e.target.checked) {
                    updateEditingEntry(entry.id, 'is_sick', false);
                    updateEditingEntry(entry.id, 'start_time', '');
                    updateEditingEntry(entry.id, 'end_time', '');
                    updateEditingEntry(entry.id, 'pause_minutes', 0);
                  }
                }}
                className="w-4 h-4 text-blue-600"
              />
              Urlaub
            </label>
            <label className="flex items-center gap-1 text-sm">
              <input
                type="checkbox"
                checked={!!getEditingEntry(entry).is_sick}
                onChange={(e) => {
                  updateEditingEntry(entry.id, 'is_sick', e.target.checked);
                  if (e.target.checked) {
                    updateEditingEntry(entry.id, 'is_vacation', false);
                    updateEditingEntry(entry.id, 'start_time', '');
                    updateEditingEntry(entry.id, 'end_time', '');
                    updateEditingEntry(entry.id, 'pause_minutes', 0);
                  }
                }}
                className="w-4 h-4 text-red-600"
              />
              Krank
            </label>
          </div>
        </td>
        <td className="py-3 px-4">
          {showSaveButton && (
            <button
              onClick={() => saveTimeEntry(entry.id)}
              disabled={savingDates.has(entry.id)}
              className="flex items-center justify-center w-10 h-8 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              title="Speichern"
            >
              {savingDates.has(entry.id) ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
            </button>
          )}
        </td>
      </tr>
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Lade Benutzerdaten...</p>
        </div>
      </div>
    );
  }

  const expectedHours = getExpectedMonthlyHours();
  const actualMinutes = monthlyTotalMinutes;
  const actualHours = actualMinutes / 60;
  const progressPercentage = Math.min((actualHours / expectedHours) * 100, 100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-green-600 p-2 rounded-lg">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Hallo {getFirstName(user.full_name)}! 👋</h1>
                <p className="text-gray-600 text-sm">Mitarbeiter-Portal • ID: {user.employee_id}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowPasswordChange(true)}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Key className="w-4 h-4" />
                Passwort ändern
              </button>
              <button
                onClick={logout}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Abmelden
              </button>
            </div>
          </div>
        </div>
      </header>

      {showPasswordChange && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Passwort ändern</h3>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Neues Passwort
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  required
                  minLength={5}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Passwort bestätigen
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  required
                  minLength={5}
                />
              </div>

              {passwordMessage && (
                <div className={`flex items-center gap-2 p-3 rounded-lg ${
                  passwordMessage.type === 'success'
                    ? 'bg-green-50 text-green-700 border border-green-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}>
                  {passwordMessage.type === 'success' ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <AlertCircle className="w-5 h-5" />
                  )}
                  <span className="text-sm">{passwordMessage.text}</span>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordChange(false);
                    setPasswordMessage(null);
                    setNewPassword('');
                    setConfirmPassword('');
                  }}
                  className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Speichern
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{formatHours(actualMinutes)}</p>
                <p className="text-gray-600">Ist-Stunden</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{expectedHours.toFixed(0)}h</p>
                <p className="text-gray-600">Soll-Stunden</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className="bg-purple-100 p-3 rounded-lg">
                <User className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{user.daily_hours}h</p>
                <p className="text-gray-600">Täglich</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-lg ${
                progressPercentage >= 100 ? 'bg-green-100' : 'bg-orange-100'
              }`}>
                <CheckCircle className={`w-6 h-6 ${
                  progressPercentage >= 100 ? 'text-green-600' : 'text-orange-600'
                }`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{progressPercentage.toFixed(0)}%</p>
                <p className="text-gray-600">Erfüllung</p>
              </div>
            </div>
          </div>
        </div>

        {selectedPeriod === 'current' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {submission?.status === 'submitted' && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-800 rounded-lg">
                    <Clock className="w-5 h-5" />
                    <span className="font-medium">Zeitkarte eingereicht - Wartet auf Genehmigung</span>
                  </div>
                )}
                {submission?.status === 'approved' && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-800 rounded-lg">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">Zeitkarte genehmigt</span>
                  </div>
                )}
                {submission?.status === 'rejected' && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-800 rounded-lg">
                    <XCircle className="w-5 h-5" />
                    <span className="font-medium">Zeitkarte abgelehnt: {submission.rejection_reason}</span>
                  </div>
                )}
                {(!submission || submission.status === 'draft') && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-800 rounded-lg">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-medium">Zeitkarte noch nicht eingereicht</span>
                  </div>
                )}
              </div>

              {selectedPeriod === 'current' && (!submission || submission.status === 'draft' || submission.status === 'rejected') && (
                <button
                  onClick={handleSubmitTimecard}
                  disabled={submitting}
                  className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 font-medium"
                >
                  <Send className="w-5 h-5" />
                  {submitting ? 'Wird eingereicht...' : 'Zeitkarte einreichen'}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">Zeiterfassung</h2>
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value as any)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="current">Aktueller Monat</option>
                <option value="previous">Vorheriger Monat</option>
                <option value="last3months">Letzte 3 Monate</option>
              </select>
            </div>
            <p className="text-gray-600 mt-2">{getPeriodDates().label}</p>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="text-center py-8">
                <div className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-gray-600">Lade Zeiteinträge...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Datum</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Aktionen</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Von</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Bis</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Pause</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Stunden</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Speichern</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {generatePeriodDays().map((date) => {
                      const existingEntries = getTimeEntriesForDate(date);
                      const entries = existingEntries.length > 0 ? existingEntries : [createEmptyEntry(date)];
                      const isWeekend = date.getDay() === 0 || date.getDay() === 6;

                      return entries.map((entry, index) => renderTimeEntryRow(entry, date, index, isWeekend, entries.length));
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
