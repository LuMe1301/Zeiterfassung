import React, { useState, useEffect } from 'react';
import { ArrowLeft, Calendar, Clock, Download, Save, Euro, Calculator } from 'lucide-react';
import { Employee, EmployeeTimeEntry, supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { feiertageNRW2025 } from "./feiertageNRW2025";

interface EmployeeTimeViewProps {
  employee: Employee;
  onBack: () => void;
  isHRView?: boolean;
}

export const EmployeeTimeView: React.FC<EmployeeTimeViewProps> = ({
  employee,
  onBack,
  isHRView = false
}) => {
  const { user } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
  });
  const [timeEntries, setTimeEntries] = useState<EmployeeTimeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingEntries, setEditingEntries] = useState<{ [key: string]: Partial<EmployeeTimeEntry> }>({});
  const [savingEntries, setSavingEntries] = useState<Set<string>>(new Set());
  const [showBonusCalculation, setShowBonusCalculation] = useState(false);
  const [showOverview, setShowOverview] = useState(false);

  useEffect(() => {
    loadTimeEntries();
  }, [selectedMonth, employee.id]);

  const loadTimeEntries = async () => {
    console.log('🔍 [LOAD] Loading time entries for employee:', employee.id, 'month:', selectedMonth);
    setLoading(true);

    const [year, month] = selectedMonth.split('-');

    // String-basierte Grenzen: exakt 1. bis letzter Tag des Monats
    const startDateStr = `${year}-${month}-01`;
    const lastDay = new Date(parseInt(year, 10), parseInt(month, 10), 0).getDate();
    const endDateStr = `${year}-${month}-${String(lastDay).padStart(2, '0')}`;

    console.log('📅 [LOAD] Date range:', startDateStr, 'to', endDateStr);

    const { data, error } = await supabase
      .from('employee_time_entries')
      .select('*')
      .eq('employee_id', employee.id)
      .gte('entry_date', startDateStr)
      .lte('entry_date', endDateStr)
      .order('entry_date')
      .order('start_time', { nullsFirst: false });

    console.log('📊 [LOAD] Loaded entries:', data?.length || 0, 'entries');

    data?.forEach((entry, index) => {
      const entryDate = new Date(entry.entry_date + 'T12:00:00');
      const dayOfWeek = entryDate.getDay();
      const dayName = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][dayOfWeek];
      console.log(
        `📅 [LOAD] Entry ${index + 1}: ${entry.entry_date} = ${dayName} (Day: ${dayOfWeek}) - ${entry.start_time || 'NO START'
        } to ${entry.end_time || 'NO END'} - Hours: ${entry.total_hours}`
      );
    });

    if (!error && data) {
      setTimeEntries(data);
    } else if (error) {
      console.error('❌ [LOAD] Error loading time entries:', error);
    }
    setLoading(false);
  };

  // === Helpers für lokale Datums-/Zeitberechnung (kein UTC-Shift) ===
  const formatLocalYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  };

  // Feiertagsliste robust ziehen (unterstützt Array ODER {feiertage:[...]})
  const getFeiertageList = () => {
    const arr = Array.isArray((feiertageNRW2025 as any))
      ? (feiertageNRW2025 as any)
      : ((feiertageNRW2025 as any)?.feiertage ?? []);
    return new Set(arr.map((f: any) => f.datum));
  };

  const feiertageSet2025 = getFeiertageList();

  // Generate all days for the selected month to show missing entries
  const generateMonthDays = () => {
    const [year, month] = selectedMonth.split('-');
    const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
    const endDate = new Date(parseInt(year), parseInt(month), 0);
    const days: Date[] = [];

    const current = new Date(startDate);
    while (current <= endDate) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return days;
  };

  const getTimeEntriesForDate = (date: Date): EmployeeTimeEntry[] => {
    const dateStr = formatLocalYMD(date); // wichtig: kein toISOString()
    return timeEntries.filter(entry => entry.entry_date === dateStr);
  };

  const createEmptyEntry = (date: Date): EmployeeTimeEntry => {
    const dateStr = formatLocalYMD(date);
    return {
      id: `temp-${dateStr}`,
      employee_id: employee.id,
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

  const calculateTotalHours = (startTime: string, endTime: string, pauseMinutes: number): number => {
    if (!startTime && !endTime) return 0;

    let actualStartTime = startTime || '00:00';
    let actualEndTime = endTime || '24:00';

    const [startHour, startMin] = actualStartTime.split(':').map(Number);
    const [endHour, endMin] = actualEndTime.split(':').map(Number);

    let startMinutes = startHour * 60 + startMin;
    let endMinutes = endHour * 60 + endMin;

    if (endHour === 24) {
      endMinutes = 24 * 60;
    }

    if (endMinutes <= startMinutes && endHour < 24) {
      endMinutes += 24 * 60;
    }

    const totalMinutes = endMinutes - startMinutes;
    const pauseHours = pauseMinutes / 60;
    const totalHours = (totalMinutes / 60) - pauseHours;

    return Math.max(0, totalHours);
  };

  const saveTimeEntry = async (id: string) => {
    const isTemporary = id.startsWith('temp-');

    const editingData = editingEntries[id];
    if (!editingData) return;

    setSavingEntries(prev => new Set(prev).add(id));

    try {
      if (editingData.start_time && !validateTimeFormat(editingData.start_time)) {
        alert('Ungültiges Startzeit-Format. Bitte verwenden Sie HH:MM');
        return;
      }
      if (editingData.end_time && !validateTimeFormat(editingData.end_time)) {
        alert('Ungültiges Endzeit-Format. Bitte verwenden Sie HH:MM');
        return;
      }

      let updateData: any = {
        surcharge_type: editingData.surcharge_type,
        start_time: editingData.start_time || null,
        end_time: editingData.end_time || null,
        pause_minutes: editingData.pause_minutes || 0,
        is_vacation: editingData.is_vacation || false,
        is_sick: editingData.is_sick || false,
        updated_at: new Date().toISOString()
      };

      let totalHours = 0;
      if (updateData.is_vacation || updateData.is_sick) {
        totalHours = employee.daily_hours || 8.0;
        updateData.start_time = null;
        updateData.end_time = null;
        updateData.pause_minutes = 0;
      } else if (updateData.start_time && updateData.end_time) {
        totalHours = calculateTotalHours(updateData.start_time, updateData.end_time, updateData.pause_minutes);
      } else if (updateData.start_time && !updateData.end_time) {
        totalHours = calculateTotalHours(updateData.start_time, '24:00', updateData.pause_minutes);
      } else if (!updateData.start_time && updateData.end_time) {
        totalHours = calculateTotalHours('00:00', updateData.end_time, updateData.pause_minutes);
      }
      updateData.total_hours = totalHours;

      if (isTemporary) {
        const dateStr = id.replace('temp-', '');
        const { data, error } = await supabase
          .from('employee_time_entries')
          .insert({
            employee_id: employee.id,
            entry_date: dateStr,
            surcharge_type: 'none',
            created_by: employee.id,
            ...updateData
          })
          .select()
          .single();

        if (!error && data) {
          setTimeEntries(prev => [...prev, data].sort((a, b) => a.entry_date.localeCompare(b.entry_date)));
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
        }
      }

      setEditingEntries(prev => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });

    } finally {
      setSavingEntries(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const splitWorkHours = (entry: EmployeeTimeEntry) => {
    if (entry.is_vacation || entry.is_sick) {
      return { normal: 0, night: 0, sunday: 0, holiday: 0 };
    }

    if (!entry.start_time || !entry.end_time) {
      return { normal: 0, night: 0, sunday: 0, holiday: 0 };
    }

    let normal = 0, night = 0, sunday = 0, holiday = 0;

    const [year, month, day] = entry.entry_date.split('-').map(Number);
    const [startHour, startMin] = entry.start_time.split(':').map(Number);
    const [endHour, endMin] = entry.end_time.split(':').map(Number);

    const startDate = new Date(year, month - 1, day, startHour, startMin);
    let endDate = new Date(year, month - 1, day, endHour, endMin);

    if (endDate <= startDate) {
      endDate.setDate(endDate.getDate() + 1);
    }

    const totalGrossMinutes = (endDate.getTime() - startDate.getTime()) / 60000;
    const pauseMinutes = entry.pause_minutes || 0;
    const totalNetMinutes = totalGrossMinutes - pauseMinutes;

    if (totalNetMinutes <= 0) {
      return { normal: 0, night: 0, sunday: 0, holiday: 0 };
    }

    let current = new Date(startDate);
    while (current < endDate) {
      const next = new Date(Math.min(current.getTime() + 15 * 60000, endDate.getTime()));
      const minutes = (next.getTime() - current.getTime()) / 60000;
      const hour = current.getHours();

      const dateStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
      const isHoliday = feiertageSet2025.has(dateStr);
      const isSunday = current.getDay() === 0;

      if (isHoliday) {
        holiday += minutes / 60;
      } else if (isSunday) {
        sunday += minutes / 60;
      } else if (hour >= 22 || hour < 6) {
        night += minutes / 60;
      } else {
        normal += minutes / 60;
      }

      current = next;
    }

    const totalGrossHours = totalGrossMinutes / 60;
    const totalNetHours = totalNetMinutes / 60;

    if (totalGrossHours > 0 && pauseMinutes > 0) {
      const factor = totalNetHours / totalGrossHours;
      normal *= factor;
      night *= factor;
      sunday *= factor;
      holiday *= factor;
    }

    return { normal, night, sunday, holiday };
  };

  // VVS Bonus Calculation System
  const calculateVVSBonus = () => {
    const isVVSEmployee =
      employee.department === 'VVS' ||
      employee.department === 'VS GmbH und Co. KG' ||
      employee.department?.toLowerCase().includes('vs ') ||
      employee.department?.toLowerCase().includes('vvs');

    if (!isVVSEmployee) return null;

    const baseHourlyRate = 15.0;
    const entries = timeEntries.filter(entry => !entry.is_vacation && !entry.is_sick);

    let totalRegularHours = 0;
    let totalOvertimeHours = 0;
    let totalLateShiftHours = 0;
    let totalNightShiftHours = 0;
    let totalSundayNightBonus = 0;
    let totalSaturdayHours = 0;
    let totalSundayHours = 0;
    let totalHolidayHours = 0;

    const holidays2025 = [
      '2025-01-01', '2025-01-06', '2025-04-18', '2025-04-21', '2025-05-01',
      '2025-05-29', '2025-06-09', '2025-06-19', '2025-10-03', '2025-11-01',
      '2025-12-25', '2025-12-26'
    ];

    const weeklyHours: { [week: string]: number } = {};

    entries.forEach(entry => {
      if (!entry.start_time || !entry.end_time) return;

      const entryDate = new Date(entry.entry_date + 'T12:00:00');
      const dayOfWeek = entryDate.getDay();
      const isHoliday = holidays2025.includes(entry.entry_date);

      const weekStart = new Date(entryDate);
      weekStart.setDate(entryDate.getDate() - ((entryDate.getDay() + 6) % 7));
      const weekKey = formatLocalYMD(weekStart);

      const startTime = new Date(`2000-01-01T${entry.start_time}`);
      const endTime = new Date(`2000-01-01T${entry.end_time}`);
      const totalMinutes = (endTime.getTime() - startTime.getTime()) / (1000 * 60) - entry.pause_minutes;
      const totalHours = totalMinutes / 60;

      weeklyHours[weekKey] = (weeklyHours[weekKey] || 0) + totalHours;

      if (dayOfWeek === 6) {
        totalSaturdayHours += totalHours;
        return;
      }

      if (dayOfWeek === 0 || isHoliday) {
        if (isHoliday) {
          totalHolidayHours += totalHours;
        } else {
          totalSundayHours += totalHours;
        }
        return;
      }

      let currentTime = new Date(startTime);
      const endTimeMs = endTime.getTime();

      while (currentTime.getTime() < endTimeMs) {
        const nextHour = new Date(currentTime);
        nextHour.setHours(currentTime.getHours() + 1, 0, 0, 0);
        const segmentEnd = nextHour.getTime() > endTimeMs ? endTime : nextHour;
        const segmentHours = (segmentEnd.getTime() - currentTime.getTime()) / (1000 * 60 * 60);

        const hour = currentTime.getHours();

        if (hour >= 22 || hour < 6) {
          totalNightShiftHours += segmentHours;

          if (dayOfWeek === 0 && hour >= 22 && hour < 24) {
            totalSundayNightBonus += segmentHours;
          }
        } else if (hour >= 18 && (hour < 22 || (hour === 22 && currentTime.getMinutes() <= 30))) {
          if (hour === 18 && currentTime.getMinutes() < 20) {
            const breakEnd = new Date(currentTime);
            breakEnd.setHours(18, 20, 0, 0);
            const afterBreak = breakEnd.getTime() > segmentEnd.getTime() ? segmentEnd : breakEnd;
            const workingSegment = (segmentEnd.getTime() - afterBreak.getTime()) / (1000 * 60 * 60);
            totalLateShiftHours += Math.max(0, workingSegment);
          } else {
            totalLateShiftHours += segmentHours;
          }
        } else {
          totalRegularHours += segmentHours;
        }

        currentTime = nextHour;
      }
    });

    Object.values(weeklyHours).forEach(weekHours => {
      if (weekHours > 38) {
        totalOvertimeHours += weekHours - 38;
        totalRegularHours -= weekHours - 38;
      }
    });

    const regularNightShiftHours = totalNightShiftHours - totalSundayNightBonus;

    const regularPay = totalRegularHours * baseHourlyRate;
    const overtimePay = totalOvertimeHours * baseHourlyRate * 1.25;
    const lateShiftPay = totalLateShiftHours * baseHourlyRate * 1.15;
    const nightShiftPay = regularNightShiftHours * baseHourlyRate * 1.30;
    const sundayNightPay = totalSundayNightBonus * baseHourlyRate * 1.50;
    const saturdayPay = totalSaturdayHours * baseHourlyRate * 1.30;
    const sundayPay = totalSundayHours * baseHourlyRate * 1.50;
    const holidayPay = totalHolidayHours * baseHourlyRate * 1.50;

    const totalPay = regularPay + overtimePay + lateShiftPay + nightShiftPay +
      sundayNightPay + saturdayPay + sundayPay + holidayPay;

    return {
      baseHourlyRate,
      totalRegularHours,
      totalOvertimeHours,
      totalLateShiftHours,
      regularNightShiftHours,
      totalSundayNightBonus,
      totalSaturdayHours,
      totalSundayHours,
      totalHolidayHours,
      regularPay,
      overtimePay,
      lateShiftPay,
      nightShiftPay,
      sundayNightPay,
      saturdayPay,
      sundayPay,
      holidayPay,
      totalPay
    };
  };

  const totalHours = timeEntries.reduce((sum, entry) => sum + entry.total_hours, 0);
  const bonusCalculation = calculateVVSBonus();

  const formatHours = (hours: number): string => {
    const totalMinutes = Math.round(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}:${m.toString().padStart(2, '0')}`;
  };

  const exportToTxt = () => {
    const baseDailyHours = employee.daily_hours || 8;

    const [yearStr, monthStr] = selectedMonth.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const daysInMonth = new Date(year, month, 0).getDate();

    // Harter Filter: nur Einträge aus dem ausgewählten Monat
    const monthPrefix = `${yearStr}-${monthStr}-`;
    const filteredEntries = timeEntries.filter(e =>
      e.entry_date.startsWith(monthPrefix)
    );

    // Gruppiere alle Einträge nach Datum (Array pro Datum für mehrere Schichten)
    const entriesByDate = new Map<string, EmployeeTimeEntry[]>();
    filteredEntries.forEach(e => {
      const existing = entriesByDate.get(e.entry_date) || [];
      existing.push(e);
      entriesByDate.set(e.entry_date, existing);
    });

    const rows: string[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dd = String(day).padStart(2, "0");
      const dateStr = `${yearStr}-${monthStr}-${dd}`;

      const dayEntries = entriesByDate.get(dateStr) || [];

      let totalHours = 0;
      let totalNight = 0;
      let totalSunday = 0;
      let totalHoliday = 0;

      // Summiere alle Schichten des Tages
      dayEntries.forEach(entry => {
        if (entry.start_time && entry.end_time && !entry.is_vacation && !entry.is_sick) {
          const { night, sunday, holiday } = splitWorkHours(entry);
          totalHours += entry.total_hours || 0;
          totalNight += night;
          totalSunday += sunday;
          totalHoliday += holiday;
        }
      });

      const overtime = Math.max(0, totalHours - baseDailyHours);
      const excelDate = `${dd}.${monthStr}.${yearStr}`;

      rows.push(
        [
          employee.employee_id,
          excelDate,
          totalHours.toFixed(2),
          overtime.toFixed(2),
          totalSunday.toFixed(2),
          totalNight.toFixed(2),
          totalHoliday.toFixed(2),
          112,
          128,
          124,
          132,
        ].join("\t")
      );
    }

    const content = rows.join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Export_${employee.full_name.replace(/\s+/g, "_")}_${selectedMonth}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Zurück zur Suche
          </button>

          <button
            onClick={() => setShowOverview(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Clock className="w-4 h-4" />
            Gesamtübersicht
          </button>

          <button
            onClick={exportToTxt}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            TXT Export
          </button>

          {bonusCalculation && (
            <button
              onClick={() => setShowBonusCalculation(!showBonusCalculation)}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Calculator className="w-4 h-4" />
              VS/VVS Bonus berechnen
            </button>
          )}
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{employee.full_name}</h2>
            <p className="text-gray-600">ID: {employee.employee_id} • {employee.department}</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-gray-600">Sollstunden/Monat</p>
              <p className="text-lg font-semibold text-gray-800">{employee.daily_hours * 23}h</p>
            </div>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {Array.from({ length: 12 }, (_, i) => {
                const date = new Date();
                date.setMonth(date.getMonth() - i);
                const value = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
                const label = date.toLocaleDateString('de-DE', { year: 'numeric', month: 'long' });
                return (
                  <option key={value} value={value}>{label}</option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      {/* VVS Bonus Calculation Modal */}
      {showBonusCalculation && bonusCalculation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gray-800">VS/VVS Bonusberechnung - {employee.full_name}</h3>
                <button
                  onClick={() => setShowBonusCalculation(false)}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>
              <p className="text-gray-600 mt-2">
                Abrechnungszeitraum: {new Date(selectedMonth + '-01').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}
              </p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Stunden-Aufschlüsselung
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Reguläre Stunden:</span>
                      <span className="font-medium">{bonusCalculation.totalRegularHours.toFixed(2)}h</span>
                    </div>
                    <div className="flex justify-between text-orange-600">
                      <span>Überstunden (&gt;38h/Woche):</span>
                      <span className="font-medium">{bonusCalculation.totalOvertimeHours.toFixed(2)}h</span>
                    </div>
                    <div className="flex justify-between text-blue-600">
                      <span>Spätschicht (18:00-22:30):</span>
                      <span className="font-medium">{bonusCalculation.totalLateShiftHours.toFixed(2)}h</span>
                    </div>
                    <div className="flex justify-between text-purple-600">
                      <span>Nachtschicht (22:00-06:00):</span>
                      <span className="font-medium">{bonusCalculation.regularNightShiftHours.toFixed(2)}h</span>
                    </div>
                    <div className="flex justify-between text-red-600">
                      <span>Sonntag Nacht (22:00-00:00):</span>
                      <span className="font-medium">{bonusCalculation.totalSundayNightBonus.toFixed(2)}h</span>
                    </div>
                    <div className="flex justify-between text-indigo-600">
                      <span>Samstag:</span>
                      <span className="font-medium">{bonusCalculation.totalSaturdayHours.toFixed(2)}h</span>
                    </div>
                    <div className="flex justify-between text-green-600">
                      <span>Sonntag:</span>
                      <span className="font-medium">{bonusCalculation.totalSundayHours.toFixed(2)}h</span>
                    </div>
                    <div className="flex justify-between text-red-700">
                      <span>Feiertag:</span>
                      <span className="font-medium">{bonusCalculation.totalHolidayHours.toFixed(2)}h</span>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <Euro className="w-5 h-5" />
                    Lohn-Berechnung
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Grundlohn (€{bonusCalculation.baseHourlyRate}/h):</span>
                      <span className="font-medium">€{bonusCalculation.regularPay.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-orange-600">
                      <span>Überstunden (+25%):</span>
                      <span className="font-medium">€{bonusCalculation.overtimePay.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-blue-600">
                      <span>Spätschicht (+15%):</span>
                      <span className="font-medium">€{bonusCalculation.lateShiftPay.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-purple-600">
                      <span>Nachtschicht (+30%):</span>
                      <span className="font-medium">€{bonusCalculation.nightShiftPay.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-red-600">
                      <span>Sonntag Nacht (+50%):</span>
                      <span className="font-medium">€{bonusCalculation.sundayNightPay.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-indigo-600">
                      <span>Samstag (+30%):</span>
                      <span className="font-medium">€{bonusCalculation.saturdayPay.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-green-600">
                      <span>Sonntag (+50%):</span>
                      <span className="font-medium">€{bonusCalculation.sundayPay.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-red-700">
                      <span>Feiertag (+50%):</span>
                      <span className="font-medium">€{bonusCalculation.holidayPay.toFixed(2)}</span>
                    </div>
                    <div className="border-t-2 border-gray-300 pt-3 mt-4">
                      <div className="flex justify-between text-xl font-bold text-green-700">
                        <span>Gesamtlohn:</span>
                        <span>€{bonusCalculation.totalPay.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 bg-blue-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-blue-800 mb-3">VS/VVS Bonusregelungen</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-700">
                  <div>
                    <p><strong>Überstundenbonus:</strong> +25% für Stunden über 38h/Woche</p>
                    <p><strong>Spätschichtbonus:</strong> +15% für 18:00-22:30 Uhr</p>
                    <p><strong>Nachtschichtbonus:</strong> +30% für 22:00-06:00 Uhr</p>
                  </div>
                  <div>
                    <p><strong>Samstagszuschlag:</strong> +30% für alle Samstag-Stunden</p>
                    <p><strong>Sonn-/Feiertagszuschlag:</strong> +50% für Sonntag/Feiertag</p>
                    <p><strong>Sonntag Nacht Special:</strong> +50% für So 22:00-00:00</p>
                  </div>
                </div>
                <p className="text-xs text-blue-600 mt-3">
                  * Pause 18:00-18:20 wird automatisch abgezogen • Grundlohn: €15/Stunde
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Time Entries Table */}
      <div className="p-6">
        {loading ? (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Lade Zeiteinträge...</p>
          </div>
        ) : timeEntries.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Keine Zeiteinträge für diesen Monat</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Datum</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Zuschläge</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Von</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Bis</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Pause</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Stunden</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Speichern</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {generateMonthDays().map((date) => {
                  const existingEntries = getTimeEntriesForDate(date);
                  const entries = existingEntries.length > 0 ? existingEntries : [createEmptyEntry(date)];
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6;

                  return entries.map((entry, index) => {
                    const isTemporary = entry.id.startsWith('temp-');
                    const editingData = getEditingEntry(entry);
                    const showSaveButton = hasUnsavedChanges(entry);

                    let displayHours = 0;
                    if (editingData.is_vacation || editingData.is_sick) {
                      displayHours = employee.daily_hours || 8.0;
                    } else if (editingData.start_time && editingData.end_time) {
                      displayHours = calculateTotalHours(editingData.start_time, editingData.end_time, editingData.pause_minutes || 0);
                    } else if (entry.total_hours) {
                      displayHours = entry.total_hours;
                    }

                    return (
                      <tr
                        key={entry.id}
                        className={`hover:bg-gray-50 ${editingEntries[entry.id] ? 'bg-yellow-50' : ''} ${isWeekend ? 'bg-blue-50' : ''} ${isTemporary ? 'opacity-60' : ''}`}
                      >
                        <td className="py-3 px-4 font-medium text-gray-800">
                          {index === 0 ? (
                            <div className="flex flex-col">
                              <span>{date.toLocaleDateString('de-DE', { weekday: 'short' })}</span>
                              <span className="text-sm text-gray-500">{date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</span>
                            </div>
                          ) : (
                            <div className="flex flex-col">
                              <span className="text-xs text-gray-500">Schicht {index + 1}</span>
                            </div>
                          )}
                          {isTemporary && <span className="text-xs text-orange-500">Neu</span>}
                        </td>
                      <td className="py-3 px-4">
                        <select
                          value={getEditingEntry(entry).surcharge_type}
                          onChange={(e) => updateEditingEntry(entry.id, 'surcharge_type', e.target.value)}
                          className="px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500"
                          disabled={getEditingEntry(entry).is_vacation || getEditingEntry(entry).is_sick}
                        >
                          <option value="none">Normal</option>
                          <option value="night">Nacht</option>
                          <option value="sunday">Sonntag</option>
                          <option value="holiday">Feiertag</option>
                        </select>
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
                          className="px-2 py-1 border-2 border-gray-400 rounded text-sm focus:ring-1 focus:ring-blue-500 font-mono"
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
                          className="px-2 py-1 border-2 border-gray-400 rounded text-sm focus:ring-1 focus:ring-blue-500 font-mono"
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
                          className="w-16 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500"
                          disabled={getEditingEntry(entry).is_vacation || getEditingEntry(entry).is_sick}
                        />
                      </td>
                      <td className="py-3 px-4 font-medium text-green-600">
                        {displayHours > 0 ? formatHours(displayHours) : '-'}
                        {editingData.is_vacation && ' (Urlaub)'}
                        {editingData.is_sick && ' (Krank)'}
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
                            disabled={savingEntries.has(entry.id)}
                            className="flex items-center justify-center w-10 h-8 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                            title="Speichern"
                          >
                            {savingEntries.has(entry.id) ? (
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <Save className="w-4 h-4" />
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                    );
                  });
                })}
              </tbody>
              <tfoot className="bg-gray-50 border-t border-gray-200">
                <tr>
                  <td colSpan={6} className="py-3 px-4 font-semibold text-gray-700 text-right">
                    Gesamtstunden:
                  </td>
                  <td className="py-3 px-4 font-bold text-green-600 text-lg">
                    {formatHours(totalHours)}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-sm font-medium ${
                      totalHours >= employee.monthly_hours ? 'text-green-600' : 'text-orange-600'
                    }`}>
                      {totalHours >= employee.monthly_hours ? 'Erfüllt' : 'Offen'}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {showOverview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-800">Gesamtübersicht</h3>
              <button
                onClick={() => setShowOverview(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            {(() => {
              const totals = generateMonthDays().reduce(
                (acc, date) => {
                  const entries = getTimeEntriesForDate(date);
                  const entriesToProcess = entries.length > 0 ? entries : [createEmptyEntry(date)];

                  entriesToProcess.forEach(entry => {
                    const { normal, night, sunday, holiday } = splitWorkHours(entry);
                    acc.normal += normal;
                    acc.night += night;
                    acc.sunday += sunday;
                    acc.holiday += holiday;
                  });

                  return acc;
                },
                { normal: 0, night: 0, sunday: 0, holiday: 0 }
              );

              return (
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg border">
                    <p className="text-sm text-gray-600">Normale Stunden</p>
                    <p className="text-2xl font-bold text-gray-800">{totals.normal.toFixed(2)}h</p>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg border">
                    <p className="text-sm text-gray-600">Nachtschicht (22–06)</p>
                    <p className="text-2xl font-bold text-purple-700">{totals.night.toFixed(2)}h</p>
                  </div>
                  <div className="bg-blue-50 p-4 rounded-lg border">
                    <p className="text-sm text-gray-600">Sonntagsstunden</p>
                    <p className="text-2xl font-bold text-blue-700">{totals.sunday.toFixed(2)}h</p>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg border">
                    <p className="text-sm text-gray-600">Feiertagsstunden</p>
                    <p className="text-2xl font-bold text-red-700">{totals.holiday.toFixed(2)}h</p>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
