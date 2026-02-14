import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Calendar, User, FileText, AlertCircle, ChevronDown, ChevronUp, ArrowLeft, Download } from 'lucide-react';
import { supabase, TimecardSubmission, Employee, EmployeeTimeEntry } from '../lib/supabase';
import { EmployeeTimeView } from './EmployeeTimeView';
import { feiertageNRW2025 } from './feiertageNRW2025';
import JSZip from 'jszip';

interface SubmissionWithEmployee extends TimecardSubmission {
  employee_name?: string;
  employee_id_number?: string;
  department?: string;
}

interface ExpandedRows {
  [key: string]: boolean;
}

export const SubmissionsList: React.FC = () => {
  const [submissions, setSubmissions] = useState<SubmissionWithEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'submitted' | 'approved' | 'rejected'>('all');
  const [expandedRows, setExpandedRows] = useState<ExpandedRows>({});
  const [approvingIds, setApprovingIds] = useState<Set<string>>(new Set());
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionWithEmployee | null>(null);

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    if (!supabase) return;

    setLoading(true);
    try {
      const { data: submissionsData, error } = await supabase
        .from('timecard_submissions')
        .select(`
          *,
          employees:employee_id (
            full_name,
            employee_id,
            department
          )
        `)
        .order('submitted_at', { ascending: false });

      if (error) {
        console.error('Error loading submissions:', error);
      } else if (submissionsData) {
        const formattedSubmissions = submissionsData.map((sub: any) => ({
          ...sub,
          employee_name: sub.employees?.full_name || 'Unbekannt',
          employee_id_number: sub.employees?.employee_id || 'N/A',
          department: sub.employees?.department || 'N/A'
        }));
        setSubmissions(formattedSubmissions);
      }
    } catch (err) {
      console.error('Exception loading submissions:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'submitted':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
            <Clock className="w-4 h-4" />
            Eingereicht
          </div>
        );
      case 'approved':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
            <CheckCircle className="w-4 h-4" />
            Genehmigt
          </div>
        );
      case 'rejected':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
            <XCircle className="w-4 h-4" />
            Abgelehnt
          </div>
        );
      case 'draft':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-medium">
            <FileText className="w-4 h-4" />
            Entwurf
          </div>
        );
      default:
        return (
          <div className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-medium">
            {status}
          </div>
        );
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatPeriod = (periodMonth: string) => {
    const [year, month] = periodMonth.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  };

  const toggleRowExpansion = (submissionId: string) => {
    setExpandedRows(prev => ({
      ...prev,
      [submissionId]: !prev[submissionId]
    }));
  };

  const handleApproveRejected = async (submissionId: string) => {
    if (!supabase) return;

    const confirmed = window.confirm('Möchten Sie diese abgelehnte Zeitkarte als genehmigt markieren?');
    if (!confirmed) return;

    setApprovingIds(prev => new Set(prev).add(submissionId));

    try {
      const { error } = await supabase
        .from('timecard_submissions')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          rejection_reason: null
        })
        .eq('id', submissionId);

      if (error) {
        console.error('Error approving submission:', error);
        alert('Fehler beim Genehmigen: ' + error.message);
      } else {
        await loadSubmissions();
      }
    } catch (err) {
      console.error('Exception approving submission:', err);
      alert('Fehler beim Genehmigen der Zeitkarte.');
    } finally {
      setApprovingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(submissionId);
        return newSet;
      });
    }
  };

  const handleEmployeeClick = async (submission: SubmissionWithEmployee) => {
    if (!supabase) return;

    try {
      const { data: employee, error } = await supabase
        .from('employees')
        .select('*')
        .eq('id', submission.employee_id)
        .maybeSingle();

      if (error) {
        console.error('Error loading employee:', error);
        alert('Fehler beim Laden der Mitarbeiterdaten.');
      } else if (employee) {
        setSelectedEmployee(employee);
        setSelectedSubmission(submission);
      }
    } catch (err) {
      console.error('Exception loading employee:', err);
    }
  };

  const handleBackToList = () => {
    setSelectedEmployee(null);
    setSelectedSubmission(null);
    loadSubmissions();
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

    const getFeiertageList = () => {
      const arr = Array.isArray((feiertageNRW2025 as any))
        ? (feiertageNRW2025 as any)
        : ((feiertageNRW2025 as any)?.feiertage ?? []);
      return new Set(arr.map((f: any) => f.datum));
    };

    const feiertageSet2025 = getFeiertageList();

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

    if (Math.abs(totalGrossHours - (normal + night + sunday + holiday)) > 0.01 && totalGrossHours > 0) {
      const factor = totalNetHours / totalGrossHours;
      normal *= factor;
      night *= factor;
      sunday *= factor;
      holiday *= factor;
    }

    return { normal, night, sunday, holiday };
  };

  const generateEmployeeTxt = async (employee: Employee, periodMonth: string) => {
    const headers = [
      "Datum",
      "Stundenwert",
      "Überstundenwert",
      "Sonntagsstunden",
      "Nachtstunden",
      "Feiertagsstunden",
      "Lohnart Überstunden (112)",
      "Lohnart Sonntagsstunden (128)",
      "Lohnart Nachtstunden (124)",
      "Lohnart Feiertagsstunden (132)"
    ];

    const baseDailyHours = employee.daily_hours || 8;
    const [yearStr, monthStr] = periodMonth.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const daysInMonth = new Date(year, month, 0).getDate();

    const { data: timeEntries, error } = await supabase
      .from('employee_time_entries')
      .select('*')
      .eq('employee_id', employee.id)
      .gte('entry_date', `${yearStr}-${monthStr}-01`)
      .lte('entry_date', `${yearStr}-${monthStr}-${String(daysInMonth).padStart(2, '0')}`)
      .order('entry_date');

    if (error || !timeEntries) {
      console.error('Error loading time entries for employee:', employee.id, error);
      return null;
    }

    const monthPrefix = `${yearStr}-${monthStr}-`;
    const filteredEntries = timeEntries.filter(e => e.entry_date.startsWith(monthPrefix));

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
    return {
      content,
      filename: `Export_${employee.full_name.replace(/\s+/g, "_")}_${periodMonth}.txt`
    };
  };

  const downloadAllApprovedTimecards = async () => {
    const approvedSubmissions = submissions.filter(s => s.status === 'approved');

    if (approvedSubmissions.length === 0) {
      alert('Es gibt keine genehmigten Zeitkarten zum Herunterladen.');
      return;
    }

    const confirmDownload = window.confirm(
      `${approvedSubmissions.length} genehmigte Zeitkarte(n) werden als ZIP-Archiv heruntergeladen. Fortfahren?`
    );

    if (!confirmDownload) return;

    setLoading(true);

    try {
      const zip = new JSZip();
      let filesAdded = 0;

      for (const submission of approvedSubmissions) {
        const { data: employee, error } = await supabase
          .from('employees')
          .select('*')
          .eq('id', submission.employee_id)
          .maybeSingle();

        if (error || !employee) {
          console.error('Error loading employee:', submission.employee_id, error);
          continue;
        }

        const txtData = await generateEmployeeTxt(employee, submission.period_month);

        if (txtData) {
          zip.file(txtData.filename, txtData.content);
          filesAdded++;
        }
      }

      if (filesAdded === 0) {
        alert('Keine Dateien konnten generiert werden.');
        return;
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });

      const currentDate = new Date().toISOString().split('T')[0];
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Zeitkarten_Genehmigt_${currentDate}.zip`;
      link.click();
      URL.revokeObjectURL(url);

      alert(`${filesAdded} TXT-Datei(en) wurden erfolgreich als ZIP-Archiv heruntergeladen.`);
    } catch (err) {
      console.error('Error during bulk download:', err);
      alert('Fehler beim Massendownload der Zeitkarten.');
    } finally {
      setLoading(false);
    }
  };

  const filteredSubmissions = submissions.filter(sub => {
    if (filter === 'all') return true;
    return sub.status === filter;
  });

  const stats = {
    total: submissions.length,
    submitted: submissions.filter(s => s.status === 'submitted').length,
    approved: submissions.filter(s => s.status === 'approved').length,
    rejected: submissions.filter(s => s.status === 'rejected').length
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Lade Zeitkarten...</span>
        </div>
      </div>
    );
  }

  if (selectedEmployee && selectedSubmission) {
    return (
      <div className="space-y-4">
        <button
          onClick={handleBackToList}
          className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Zurück zur Übersicht
        </button>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-blue-900">
                Zeitkarte für {selectedSubmission.employee_name}
              </p>
              <p className="text-sm text-blue-700">
                Status: {selectedSubmission.status === 'approved' ? 'Genehmigt' :
                        selectedSubmission.status === 'rejected' ? 'Abgelehnt' :
                        selectedSubmission.status === 'submitted' ? 'Eingereicht' : 'Entwurf'}
                {' '} | Zeitraum: {formatPeriod(selectedSubmission.period_month)}
              </p>
            </div>
            {selectedSubmission.status !== 'approved' && (
              <div className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium">
                Bearbeitbar
              </div>
            )}
          </div>
        </div>

        <EmployeeTimeView
          employee={selectedEmployee}
          onBack={handleBackToList}
          isHRView={true}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
              <p className="text-sm text-gray-600">Gesamt</p>
            </div>
            <FileText className="w-8 h-8 text-gray-400" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-yellow-600">{stats.submitted}</p>
              <p className="text-sm text-gray-600">Eingereicht</p>
            </div>
            <Clock className="w-8 h-8 text-yellow-400" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
              <p className="text-sm text-gray-600">Genehmigt</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
              <p className="text-sm text-gray-600">Abgelehnt</p>
            </div>
            <XCircle className="w-8 h-8 text-red-400" />
          </div>
        </div>
      </div>

      {/* Filter Buttons */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex gap-2 flex-wrap items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Alle ({stats.total})
            </button>
            <button
              onClick={() => setFilter('submitted')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'submitted'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Eingereicht ({stats.submitted})
            </button>
            <button
              onClick={() => setFilter('approved')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'approved'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Genehmigt ({stats.approved})
            </button>
            <button
              onClick={() => setFilter('rejected')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'rejected'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Abgelehnt ({stats.rejected})
            </button>
          </div>

          <button
            onClick={downloadAllApprovedTimecards}
            disabled={loading || stats.approved === 0}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            title={stats.approved === 0 ? 'Keine genehmigten Zeitkarten vorhanden' : 'Alle genehmigten Zeitkarten als TXT-Dateien herunterladen'}
          >
            <Download className="w-4 h-4" />
            {loading ? 'Wird heruntergeladen...' : `Alle Genehmigten herunterladen (${stats.approved})`}
          </button>
        </div>
      </div>

      {/* Submissions List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mitarbeiter
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Personal-Nr.
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Abteilung
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Zeitraum
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Eingereicht am
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Geprüft am
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    Keine Zeitkarten gefunden
                  </td>
                </tr>
              ) : (
                filteredSubmissions.map((submission) => (
                  <React.Fragment key={submission.id}>
                    <tr className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleEmployeeClick(submission)}
                          className="flex items-center gap-2 text-left hover:text-blue-600 transition-colors group"
                        >
                          <User className="w-4 h-4 text-gray-400 group-hover:text-blue-600" />
                          <span className="font-medium text-gray-900 group-hover:text-blue-600 underline-offset-2 group-hover:underline">
                            {submission.employee_name}
                          </span>
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {submission.employee_id_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {submission.department}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-900">
                            {formatPeriod(submission.period_month)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {formatDate(submission.submitted_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(submission.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {submission.reviewed_at ? formatDate(submission.reviewed_at) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {submission.status === 'rejected' && (
                          <div className="flex items-center gap-2">
                            {submission.rejection_reason && (
                              <button
                                onClick={() => toggleRowExpansion(submission.id)}
                                className="flex items-center gap-1 text-red-600 hover:text-red-800 transition-colors"
                              >
                                {expandedRows[submission.id] ? (
                                  <>
                                    <ChevronUp className="w-4 h-4" />
                                    <span className="text-sm font-medium">Weniger</span>
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-4 h-4" />
                                    <span className="text-sm font-medium">Grund</span>
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              onClick={() => handleApproveRejected(submission.id)}
                              disabled={approvingIds.has(submission.id)}
                              className="flex items-center gap-1 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                            >
                              <CheckCircle className="w-4 h-4" />
                              {approvingIds.has(submission.id) ? 'Wird genehmigt...' : 'Genehmigen'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    {expandedRows[submission.id] && submission.status === 'rejected' && submission.rejection_reason && (
                      <tr className="bg-red-50">
                        <td colSpan={8} className="px-6 py-4">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="font-medium text-red-900 mb-1">Ablehnungsgrund:</p>
                              <p className="text-red-800 whitespace-pre-wrap">{submission.rejection_reason}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredSubmissions.length > 0 && (
        <div className="text-sm text-gray-600 text-center">
          {filteredSubmissions.length} Zeitkarte(n) angezeigt
        </div>
      )}
    </div>
  );
};
