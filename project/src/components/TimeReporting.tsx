import React, { useState, useEffect } from 'react';
import { Calendar, Download, TrendingUp, Clock, Users, FileText, User, Building2, FileSpreadsheet } from 'lucide-react';
import { supabase, Employee, EmployeeTimeEntry } from '../lib/supabase';
import * as XLSX from 'xlsx';

interface TimeStats {
  totalHours: number;
  normalHours: number;
  overtimeHours: number;
  vacationDays: number;
  sickDays: number;
  employeeCount: number;
}

interface EmployeeStats {
  employee: Employee;
  totalHours: number;
  vacationDays: number;
  sickDays: number;
  expectedHours: number;
  fulfillmentPercentage: number;
}

export const TimeReporting: React.FC = () => {
  const [viewMode, setViewMode] = useState<'company' | 'employee'>('company');
  const [reportType, setReportType] = useState<'custom' | 'month' | 'quarter' | 'year'>('month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
  });
  const [selectedQuarter, setSelectedQuarter] = useState(() => {
    const now = new Date();
    const quarter = Math.floor(now.getMonth() / 3) + 1;
    return `${now.getFullYear()}-Q${quarter}`;
  });
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<TimeStats | null>(null);
  const [employeeStats, setEmployeeStats] = useState<EmployeeStats[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [selectedEmployeeStats, setSelectedEmployeeStats] = useState<EmployeeStats | null>(null);

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    loadReport();
  }, [reportType, selectedMonth, selectedQuarter, selectedYear, viewMode, selectedEmployeeId]);

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('is_active', true)
        .order('full_name');

      if (error) throw error;
      if (data) {
        setEmployees(data);
        if (data.length > 0 && !selectedEmployeeId) {
          setSelectedEmployeeId(data[0].id);
        }
      }
    } catch (error) {
      console.error('Error loading employees:', error);
    }
  };

  const getDateRange = (): { start: string; end: string; label: string } => {
    const now = new Date();

    switch (reportType) {
      case 'month': {
        const [year, month] = selectedMonth.split('-');
        const start = `${year}-${month}-01`;
        const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
        const end = `${year}-${month}-${String(lastDay).padStart(2, '0')}`;
        const date = new Date(parseInt(year), parseInt(month) - 1);
        return {
          start,
          end,
          label: date.toLocaleDateString('de-DE', { year: 'numeric', month: 'long' })
        };
      }
      case 'quarter': {
        const [year, q] = selectedQuarter.split('-Q');
        const quarter = parseInt(q);
        const startMonth = (quarter - 1) * 3 + 1;
        const endMonth = startMonth + 2;
        const start = `${year}-${String(startMonth).padStart(2, '0')}-01`;
        const lastDay = new Date(parseInt(year), endMonth + 1, 0).getDate();
        const end = `${year}-${String(endMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
        return {
          start,
          end,
          label: `${year} - Quartal ${quarter}`
        };
      }
      case 'year': {
        const start = `${selectedYear}-01-01`;
        const end = `${selectedYear}-12-31`;
        return {
          start,
          end,
          label: `Jahr ${selectedYear}`
        };
      }
      case 'custom': {
        return {
          start: startDate,
          end: endDate,
          label: `${startDate} bis ${endDate}`
        };
      }
      default:
        return { start: '', end: '', label: '' };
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

  const loadReport = async () => {
    if (reportType === 'custom' && (!startDate || !endDate)) {
      return;
    }

    if (viewMode === 'employee' && !selectedEmployeeId) {
      return;
    }

    setLoading(true);
    try {
      const dateRange = getDateRange();

      // Load all time entries for the date range
      let entriesQuery = supabase
        .from('employee_time_entries')
        .select('*')
        .gte('entry_date', dateRange.start)
        .lte('entry_date', dateRange.end);

      // Filter by employee if in employee view mode
      if (viewMode === 'employee' && selectedEmployeeId) {
        entriesQuery = entriesQuery.eq('employee_id', selectedEmployeeId);
      }

      const { data: entries, error: entriesError } = await entriesQuery;

      if (entriesError) throw entriesError;

      // Calculate overall statistics
      let totalHours = 0;
      let normalHours = 0;
      let overtimeHours = 0;
      let vacationDays = 0;
      let sickDays = 0;

      const startDateObj = new Date(dateRange.start + 'T00:00:00');
      const endDateObj = new Date(dateRange.end + 'T00:00:00');
      const workdays = calculateWorkdays(startDateObj, endDateObj);

      const employeeStatsMap = new Map<string, EmployeeStats>();

      // Determine which employees to process
      const relevantEmployees = viewMode === 'employee' && selectedEmployeeId
        ? employees.filter(e => e.id === selectedEmployeeId)
        : employees;

      entries?.forEach(entry => {
        totalHours += entry.total_hours || 0;

        if (entry.is_vacation) {
          vacationDays++;
        } else if (entry.is_sick) {
          sickDays++;
        } else {
          normalHours += entry.total_hours || 0;
        }

        // Per employee stats
        const employee = relevantEmployees?.find(e => e.id === entry.employee_id);
        if (employee) {
          if (!employeeStatsMap.has(employee.id)) {
            const expectedHours = employee.daily_hours * workdays;
            employeeStatsMap.set(employee.id, {
              employee,
              totalHours: 0,
              vacationDays: 0,
              sickDays: 0,
              expectedHours,
              fulfillmentPercentage: 0
            });
          }

          const empStats = employeeStatsMap.get(employee.id)!;
          empStats.totalHours += entry.total_hours || 0;
          if (entry.is_vacation) empStats.vacationDays++;
          if (entry.is_sick) empStats.sickDays++;
          empStats.fulfillmentPercentage = (empStats.totalHours / empStats.expectedHours) * 100;
        }
      });

      // Calculate overtime (simplified: hours beyond expected for relevant employees)
      const totalExpectedHours = (relevantEmployees?.length || 0) * 8 * workdays;
      overtimeHours = Math.max(0, normalHours - totalExpectedHours);

      setStats({
        totalHours,
        normalHours,
        overtimeHours,
        vacationDays,
        sickDays,
        employeeCount: relevantEmployees?.length || 0
      });

      const statsArray = Array.from(employeeStatsMap.values()).sort((a, b) =>
        b.totalHours - a.totalHours
      );

      setEmployeeStats(statsArray);

      // Set single employee stats if in employee view
      if (viewMode === 'employee' && statsArray.length > 0) {
        setSelectedEmployeeStats(statsArray[0]);
      } else {
        setSelectedEmployeeStats(null);
      }

    } catch (error) {
      console.error('Error loading report:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = async () => {
    const dateRange = getDateRange();

    try {
      const startDateObj = new Date(dateRange.start + 'T00:00:00');
      const endDateObj = new Date(dateRange.end + 'T00:00:00');

      const daysInRange: string[] = [];
      const currentDate = new Date(startDateObj);

      while (currentDate <= endDateObj) {
        daysInRange.push(currentDate.toISOString().split('T')[0]);
        currentDate.setDate(currentDate.getDate() + 1);
      }

      let entriesQuery = supabase
        .from('employee_time_entries')
        .select('*')
        .gte('entry_date', dateRange.start)
        .lte('entry_date', dateRange.end);

      if (viewMode === 'employee' && selectedEmployeeId) {
        entriesQuery = entriesQuery.eq('employee_id', selectedEmployeeId);
      }

      const { data: entries } = await entriesQuery;

      const relevantEmployees = viewMode === 'employee' && selectedEmployeeId
        ? employees.filter(e => e.id === selectedEmployeeId)
        : employees;

      const entriesByEmployeeAndDate = new Map<string, Map<string, EmployeeTimeEntry>>();

      entries?.forEach(entry => {
        if (!entriesByEmployeeAndDate.has(entry.employee_id)) {
          entriesByEmployeeAndDate.set(entry.employee_id, new Map());
        }
        entriesByEmployeeAndDate.get(entry.employee_id)!.set(entry.entry_date, entry);
      });

      const headers = ['Mitarbeiter', 'ID', 'Abteilung', ...daysInRange.map(date => {
        const d = new Date(date + 'T00:00:00');
        return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
      }), 'Gesamt', 'Soll', 'Differenz', 'Urlaub', 'Krank'];

      const rows = relevantEmployees.map(emp => {
        const employeeEntries = entriesByEmployeeAndDate.get(emp.id) || new Map();
        let totalHours = 0;
        let vacationDays = 0;
        let sickDays = 0;

        const dailyHours = daysInRange.map(date => {
          const entry = employeeEntries.get(date);
          if (entry) {
            totalHours += entry.total_hours || 0;
            if (entry.is_vacation) {
              vacationDays++;
              return 'Urlaub';
            }
            if (entry.is_sick) {
              sickDays++;
              return 'Krank';
            }
            return entry.total_hours || 0;
          }
          return 0;
        });

        const workdaysInRange = daysInRange.filter(date => {
          const d = new Date(date + 'T00:00:00');
          const day = d.getDay();
          return day >= 1 && day <= 5;
        }).length;

        const expectedHours = emp.daily_hours * workdaysInRange;
        const difference = totalHours - expectedHours;

        return [
          emp.full_name,
          emp.employee_id,
          emp.department,
          ...dailyHours,
          totalHours.toFixed(2),
          expectedHours.toFixed(2),
          difference.toFixed(2),
          vacationDays,
          sickDays
        ];
      });

      const worksheetData = [headers, ...rows];
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

      const columnWidths = [
        { wch: 25 },
        { wch: 10 },
        { wch: 20 },
        ...daysInRange.map(() => ({ wch: 12 })),
        { wch: 10 },
        { wch: 10 },
        { wch: 10 },
        { wch: 10 },
        { wch: 10 }
      ];
      worksheet['!cols'] = columnWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Zeiterfassung');

      const prefix = viewMode === 'employee' ? 'Mitarbeiter_' : 'Firma_';
      XLSX.writeFile(workbook, `${prefix}Zeitkarten_${dateRange.label.replace(/\s+/g, '_')}.xlsx`);

    } catch (error) {
      console.error('Error exporting to Excel:', error);
    }
  };

  const exportToCSV = () => {
    const dateRange = getDateRange();
    const headers = ['Mitarbeiter', 'ID', 'Abteilung', 'Gesamt Stunden', 'Soll-Stunden', 'Erfüllung %', 'Urlaubstage', 'Krankheitstage'];

    const statsToExport = viewMode === 'employee' && selectedEmployeeStats
      ? [selectedEmployeeStats]
      : employeeStats;

    const rows = statsToExport.map(stat => [
      stat.employee.full_name,
      stat.employee.employee_id,
      stat.employee.department,
      stat.totalHours.toFixed(2),
      stat.expectedHours.toFixed(2),
      stat.fulfillmentPercentage.toFixed(1),
      stat.vacationDays,
      stat.sickDays
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    const prefix = viewMode === 'employee' ? 'Mitarbeiter_' : 'Firma_';
    link.download = `${prefix}Zeitbericht_${dateRange.label.replace(/\s+/g, '_')}.csv`;
    link.click();
  };

  const dateRange = getDateRange();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-purple-100 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Zeiterfassungs-Reporting</h2>
              <p className="text-gray-600">Auswertungen für verschiedene Zeiträume</p>
            </div>
          </div>
          {stats && (
            <div className="flex gap-2">
              <button
                onClick={exportToExcel}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Excel Export
              </button>
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                CSV Export
              </button>
            </div>
          )}
        </div>

        {/* View Mode Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => setViewMode('company')}
            className={`p-4 rounded-lg border-2 transition-colors flex items-center gap-3 ${
              viewMode === 'company'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <Building2 className="w-6 h-6" />
            <div className="text-left">
              <p className="font-medium">Firmen-Übersicht</p>
              <p className="text-sm opacity-75">Alle Mitarbeiter</p>
            </div>
          </button>
          <button
            onClick={() => setViewMode('employee')}
            className={`p-4 rounded-lg border-2 transition-colors flex items-center gap-3 ${
              viewMode === 'employee'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <User className="w-6 h-6" />
            <div className="text-left">
              <p className="font-medium">Einzelner Mitarbeiter</p>
              <p className="text-sm opacity-75">Detailansicht</p>
            </div>
          </button>
        </div>

        {/* Employee Selection (only in employee mode) */}
        {viewMode === 'employee' && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Mitarbeiter auswählen</label>
            <select
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} - {emp.employee_id} ({emp.department})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Report Type Selection */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <button
            onClick={() => setReportType('month')}
            className={`p-4 rounded-lg border-2 transition-colors ${
              reportType === 'month'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <Calendar className="w-6 h-6 mb-2 mx-auto" />
            <p className="font-medium">Monat</p>
          </button>
          <button
            onClick={() => setReportType('quarter')}
            className={`p-4 rounded-lg border-2 transition-colors ${
              reportType === 'quarter'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <FileText className="w-6 h-6 mb-2 mx-auto" />
            <p className="font-medium">Quartal</p>
          </button>
          <button
            onClick={() => setReportType('year')}
            className={`p-4 rounded-lg border-2 transition-colors ${
              reportType === 'year'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <Calendar className="w-6 h-6 mb-2 mx-auto" />
            <p className="font-medium">Jahr</p>
          </button>
          <button
            onClick={() => setReportType('custom')}
            className={`p-4 rounded-lg border-2 transition-colors ${
              reportType === 'custom'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <Calendar className="w-6 h-6 mb-2 mx-auto" />
            <p className="font-medium">Benutzerdefiniert</p>
          </button>
        </div>

        {/* Date Selection */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {reportType === 'month' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Monat auswählen</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          )}

          {reportType === 'quarter' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Quartal auswählen</label>
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {Array.from({ length: 8 }, (_, i) => {
                  const year = new Date().getFullYear() - Math.floor(i / 4);
                  const quarter = 4 - (i % 4);
                  return (
                    <option key={`${year}-Q${quarter}`} value={`${year}-Q${quarter}`}>
                      {year} - Q{quarter}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {reportType === 'year' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Jahr auswählen</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {Array.from({ length: 5 }, (_, i) => {
                  const year = new Date().getFullYear() - i;
                  return (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {reportType === 'custom' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Von Datum</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bis Datum</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={loadReport}
                  disabled={!startDate || !endDate}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Bericht erstellen
                </button>
              </div>
            </>
          )}
        </div>

        {dateRange.label && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Ausgewählter Zeitraum:</strong> {dateRange.label}
            </p>
          </div>
        )}
      </div>

      {/* Statistics Cards */}
      {loading ? (
        <div className="text-center py-12">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Lade Berichtsdaten...</p>
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-5 h-5 text-blue-600" />
                <p className="text-sm text-gray-600">Mitarbeiter</p>
              </div>
              <p className="text-2xl font-bold text-gray-800">{stats.employeeCount}</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-green-600" />
                <p className="text-sm text-gray-600">Gesamt Stunden</p>
              </div>
              <p className="text-2xl font-bold text-gray-800">{stats.totalHours.toFixed(0)}h</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-gray-600" />
                <p className="text-sm text-gray-600">Normale Stunden</p>
              </div>
              <p className="text-2xl font-bold text-gray-800">{stats.normalHours.toFixed(0)}h</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-orange-600" />
                <p className="text-sm text-gray-600">Überstunden</p>
              </div>
              <p className="text-2xl font-bold text-gray-800">{stats.overtimeHours.toFixed(0)}h</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                <p className="text-sm text-gray-600">Urlaubstage</p>
              </div>
              <p className="text-2xl font-bold text-gray-800">{stats.vacationDays}</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-5 h-5 text-red-600" />
                <p className="text-sm text-gray-600">Krankheitstage</p>
              </div>
              <p className="text-2xl font-bold text-gray-800">{stats.sickDays}</p>
            </div>
          </div>

          {/* Employee Details */}
          {viewMode === 'employee' && selectedEmployeeStats ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-800 mb-2">Mitarbeiter-Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="font-medium text-gray-800">{selectedEmployeeStats.employee.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Mitarbeiter-ID</p>
                    <p className="font-medium text-gray-800">{selectedEmployeeStats.employee.employee_id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Abteilung</p>
                    <p className="font-medium text-gray-800">{selectedEmployeeStats.employee.department}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">E-Mail</p>
                    <p className="font-medium text-gray-800">{selectedEmployeeStats.employee.email}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-700 mb-1">Ist-Stunden</p>
                  <p className="text-2xl font-bold text-green-800">{selectedEmployeeStats.totalHours.toFixed(1)}h</p>
                </div>
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-700 mb-1">Soll-Stunden</p>
                  <p className="text-2xl font-bold text-blue-800">{selectedEmployeeStats.expectedHours.toFixed(0)}h</p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <p className="text-sm text-purple-700 mb-1">Erfüllung</p>
                  <p className={`text-2xl font-bold ${
                    selectedEmployeeStats.fulfillmentPercentage >= 100 ? 'text-green-600' :
                    selectedEmployeeStats.fulfillmentPercentage >= 90 ? 'text-orange-600' :
                    'text-red-600'
                  }`}>
                    {selectedEmployeeStats.fulfillmentPercentage.toFixed(1)}%
                  </p>
                </div>
                <div className="p-4 bg-orange-50 rounded-lg">
                  <p className="text-sm text-orange-700 mb-1">Urlaub / Krank</p>
                  <p className="text-2xl font-bold text-orange-800">
                    {selectedEmployeeStats.vacationDays} / {selectedEmployeeStats.sickDays}
                  </p>
                </div>
              </div>
            </div>
          ) : viewMode === 'company' ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-xl font-bold text-gray-800">Mitarbeiter-Übersicht</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Mitarbeiter</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">ID</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Abteilung</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Ist-Stunden</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Soll-Stunden</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Erfüllung</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Urlaub</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Krank</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {employeeStats.map((stat) => (
                      <tr key={stat.employee.id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-800">{stat.employee.full_name}</td>
                        <td className="py-3 px-4 text-gray-600">{stat.employee.employee_id}</td>
                        <td className="py-3 px-4 text-gray-600">{stat.employee.department}</td>
                        <td className="py-3 px-4 font-medium text-green-600">{stat.totalHours.toFixed(1)}h</td>
                        <td className="py-3 px-4 text-gray-600">{stat.expectedHours.toFixed(0)}h</td>
                        <td className="py-3 px-4">
                          <span className={`font-medium ${
                            stat.fulfillmentPercentage >= 100 ? 'text-green-600' :
                            stat.fulfillmentPercentage >= 90 ? 'text-orange-600' :
                            'text-red-600'
                          }`}>
                            {stat.fulfillmentPercentage.toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-600">{stat.vacationDays} Tage</td>
                        <td className="py-3 px-4 text-gray-600">{stat.sickDays} Tage</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
};
