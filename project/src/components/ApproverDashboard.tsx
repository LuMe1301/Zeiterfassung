import React, { useState, useEffect } from 'react';
import { Building2, LogOut, CheckCircle, XCircle, Clock, Calendar, User, AlertCircle, MessageSquare } from 'lucide-react';
import { supabase, Approver, TimecardSubmission, Employee, EmployeeTimeEntry, ApproverPermission } from '../lib/supabase';

interface ApproverDashboardProps {
  approver: Approver;
  onLogout: () => void;
}

interface SubmissionWithEmployee extends TimecardSubmission {
  employee: Employee;
  timeEntries: EmployeeTimeEntry[];
}

export const ApproverDashboard: React.FC<ApproverDashboardProps> = ({ approver, onLogout }) => {
  const [submissions, setSubmissions] = useState<SubmissionWithEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionWithEmployee | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [permissions, setPermissions] = useState<ApproverPermission[]>([]);

  useEffect(() => {
    loadPermissions();
    loadSubmissions();
  }, [approver.id]);

  const loadPermissions = async () => {
    if (!supabase) return;

    const { data, error } = await supabase
      .from('approver_permissions')
      .select('*')
      .eq('approver_id', approver.id);

    if (!error && data) {
      setPermissions(data);
    }
  };

  const loadSubmissions = async () => {
    if (!supabase) return;

    setLoading(true);
    try {
      const { data: submissionsData, error: submissionsError } = await supabase
        .from('timecard_submissions')
        .select('*')
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: false });

      if (submissionsError) {
        console.error('Error loading submissions:', submissionsError);
        setSubmissions([]);
        return;
      }

      if (!submissionsData || submissionsData.length === 0) {
        setSubmissions([]);
        return;
      }

      const submissionsWithDetails = await Promise.all(
        submissionsData.map(async (submission) => {
          const { data: employee } = await supabase
            .from('employees')
            .select('*')
            .eq('id', submission.employee_id)
            .single();

          const startDate = `${submission.period_month}-01`;
          const endDate = new Date(
            parseInt(submission.period_month.split('-')[0]),
            parseInt(submission.period_month.split('-')[1]),
            0
          ).toISOString().split('T')[0];

          const { data: timeEntries } = await supabase
            .from('employee_time_entries')
            .select('*')
            .eq('employee_id', submission.employee_id)
            .gte('entry_date', startDate)
            .lte('entry_date', endDate)
            .order('entry_date', { ascending: true });

          return {
            ...submission,
            employee: employee || {} as Employee,
            timeEntries: timeEntries || []
          };
        })
      );

      setSubmissions(submissionsWithDetails);
    } catch (error) {
      console.error('Exception loading submissions:', error);
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (submission: SubmissionWithEmployee) => {
    if (!supabase) return;

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('timecard_submissions')
        .update({
          status: 'approved',
          reviewed_by: approver.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', submission.id);

      if (!error) {
        await loadSubmissions();
        setSelectedSubmission(null);
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!supabase || !selectedSubmission) return;

    if (!rejectionReason.trim()) {
      alert('Bitte geben Sie einen Ablehnungsgrund an.');
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('timecard_submissions')
        .update({
          status: 'rejected',
          reviewed_by: approver.id,
          reviewed_at: new Date().toISOString(),
          rejection_reason: rejectionReason
        })
        .eq('id', selectedSubmission.id);

      if (!error) {
        await loadSubmissions();
        setSelectedSubmission(null);
        setShowRejectionModal(false);
        setRejectionReason('');
      }
    } finally {
      setProcessing(false);
    }
  };

  const formatHours = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  const calculateTotalHours = (entries: EmployeeTimeEntry[]) => {
    return entries.reduce((sum, entry) => sum + entry.total_hours, 0);
  };

  const formatPeriodMonth = (periodMonth: string) => {
    const [year, month] = periodMonth.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-orange-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-orange-600 p-2 rounded-lg">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Genehmiger Portal</h1>
                <p className="text-gray-600 text-sm">{approver.full_name} • {approver.company_name}</p>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Abmelden
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Ihre Berechtigungen</h2>
          <div className="flex flex-wrap gap-2">
            {permissions.map((perm) => (
              <div key={perm.id} className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">
                {perm.department}
                {perm.workplace_filter && ` • ${perm.workplace_filter}`}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-800">Eingereichte Zeitkarten</h2>
            <p className="text-gray-600 mt-1">Zeitkarten zur Genehmigung</p>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="text-center py-8">
                <div className="w-8 h-8 border-2 border-orange-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-gray-600">Lade Zeitkarten...</p>
              </div>
            ) : submissions.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Keine eingereichten Zeitkarten vorhanden</p>
              </div>
            ) : (
              <div className="space-y-4">
                {submissions.map((submission) => {
                  const totalHours = calculateTotalHours(submission.timeEntries);
                  return (
                    <div
                      key={submission.id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => setSelectedSubmission(submission)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="bg-blue-100 p-2 rounded-lg">
                              <User className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                              <h3 className="font-bold text-gray-800">{submission.employee.full_name}</h3>
                              <p className="text-sm text-gray-600">
                                ID: {submission.employee.employee_id} • {submission.employee.department}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 mt-3 text-sm">
                            <div className="flex items-center gap-1 text-gray-600">
                              <Calendar className="w-4 h-4" />
                              <span>{formatPeriodMonth(submission.period_month)}</span>
                            </div>
                            <div className="flex items-center gap-1 text-gray-600">
                              <Clock className="w-4 h-4" />
                              <span>{formatHours(totalHours * 60)} Stunden</span>
                            </div>
                          </div>

                          {submission.submitted_at && (
                            <p className="text-xs text-gray-500 mt-2">
                              Eingereicht: {new Date(submission.submitted_at).toLocaleString('de-DE')}
                            </p>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApprove(submission);
                            }}
                            disabled={processing}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                          >
                            <CheckCircle className="w-4 h-4" />
                            Genehmigen
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSubmission(submission);
                              setShowRejectionModal(true);
                            }}
                            disabled={processing}
                            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                            Ablehnen
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedSubmission && !showRejectionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-5xl w-full max-h-[90vh] overflow-auto">
            <div className="p-6 border-b border-gray-200 sticky top-0 bg-white">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">{selectedSubmission.employee.full_name}</h3>
                  <p className="text-gray-600 mt-1">
                    {formatPeriodMonth(selectedSubmission.period_month)} • {selectedSubmission.employee.department}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedSubmission(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Datum</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Von</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Bis</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Pause</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Stunden</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {selectedSubmission.timeEntries.map((entry) => {
                      const date = new Date(entry.entry_date);
                      const isWeekend = date.getDay() === 0 || date.getDay() === 6;

                      return (
                        <tr key={entry.id} className={isWeekend ? 'bg-blue-50' : ''}>
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="font-medium">{date.toLocaleDateString('de-DE', { weekday: 'short' })}</span>
                              <span className="text-sm text-gray-500">{date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono">{entry.start_time ? entry.start_time.substring(0, 5) : '-'}</td>
                          <td className="py-3 px-4 font-mono">{entry.end_time ? entry.end_time.substring(0, 5) : '-'}</td>
                          <td className="py-3 px-4">{entry.pause_minutes} min</td>
                          <td className="py-3 px-4 font-medium text-green-600">
                            {entry.total_hours > 0 ? formatHours(entry.total_hours * 60) : '-'}
                          </td>
                          <td className="py-3 px-4">
                            {entry.is_vacation && (
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">Urlaub</span>
                            )}
                            {entry.is_sick && (
                              <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">Krank</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-gray-50 border-t-2 border-gray-300">
                    <tr>
                      <td colSpan={4} className="py-3 px-4 font-bold text-gray-800">Gesamt</td>
                      <td className="py-3 px-4 font-bold text-green-600">
                        {formatHours(calculateTotalHours(selectedSubmission.timeEntries) * 60)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50 flex gap-3">
              <button
                onClick={() => setSelectedSubmission(null)}
                className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Schließen
              </button>
              <button
                onClick={() => setShowRejectionModal(true)}
                disabled={processing}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <XCircle className="w-5 h-5 inline mr-2" />
                Ablehnen
              </button>
              <button
                onClick={() => handleApprove(selectedSubmission)}
                disabled={processing}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                <CheckCircle className="w-5 h-5 inline mr-2" />
                Genehmigen
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectionModal && selectedSubmission && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-red-100 p-2 rounded-lg">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800">Zeitkarte ablehnen</h3>
            </div>

            <p className="text-gray-600 mb-4">
              Bitte geben Sie einen Grund für die Ablehnung an:
            </p>

            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="z.B. Fehlende Pausenzeiten, Unstimmigkeiten bei den Arbeitszeiten..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 min-h-[100px]"
            />

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowRejectionModal(false);
                  setRejectionReason('');
                }}
                className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Abbrechen
              </button>
              <button
                onClick={handleReject}
                disabled={processing || !rejectionReason.trim()}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <MessageSquare className="w-4 h-4 inline mr-2" />
                Ablehnen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
