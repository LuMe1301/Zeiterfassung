import React, { useState, useEffect } from 'react';
import { Users, FileSpreadsheet, Search, Download, Plus, LogOut, ClipboardCheck, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Employee } from '../lib/supabase';
import { EmployeeSearch } from './EmployeeSearch';
import { EmployeeTimeView } from './EmployeeTimeView';
import { ExcelUpload } from './ExcelUpload';
import { SubmissionsList } from './SubmissionsList';
import { TimeReporting } from './TimeReporting';

export const HRDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'search' | 'upload' | 'submissions' | 'reporting'>('search');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showWelcome, setShowWelcome] = useState(true);

  useEffect(() => {
    loadEmployees();
    // Hide welcome message after 3 seconds
    const timer = setTimeout(() => setShowWelcome(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const loadEmployees = async () => {
    console.log('🔍 [DEBUG] Starting loadEmployees function...');
    console.log('🔍 [DEBUG] Supabase client exists:', !!supabase);
    
    if (!supabase) {
      console.error('❌ [DEBUG] Supabase client not available - stopping here');
      return;
    }

    try {
      console.log('🔍 [DEBUG] Attempting to load employees directly from table...');
      
      // Load employees directly from table (RLS should allow HR users to see all)
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('is_active', true)
        .order('full_name');

      console.log('📊 [DEBUG] RPC Query Result:', { 
        data: data, 
        dataLength: data?.length || 0,
        error: error,
        errorMessage: error?.message || 'No error'
      });
      
      if (error) {
        console.error('❌ [DEBUG] Query error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
      } else if (data) {
        console.log('✅ [DEBUG] Successfully loaded employees:', {
          count: data.length,
          firstEmployee: data[0] || 'No employees',
          sampleNames: data.slice(0, 3).map(emp => emp.full_name)
        });
        setEmployees(data);
      } else {
        console.log('⚠️ [DEBUG] No error but also no data received');
      }
    } catch (err) {
      console.error('❌ [DEBUG] Exception in loadEmployees:', {
        error: err,
        message: (err as Error).message,
        stack: (err as Error).stack
      });
    }
  };

  const getFirstName = (fullName: string) => {
    return fullName.split(' ')[0];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Welcome Popup */}
      {showWelcome && user && (
        <div className="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-bounce">
          <p className="font-medium">Hallo {getFirstName(user.full_name)}! 👋</p>
        </div>
      )}

      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">HR-Portal</h1>
                <p className="text-gray-600 text-sm">Personalverwaltung & Zeiterfassung</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-medium text-gray-800">{user?.full_name}</p>
                <p className="text-sm text-gray-600">{user?.email}</p>
              </div>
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

      {/* Navigation */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('search')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                activeTab === 'search'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <Search className="w-5 h-5" />
              Mitarbeiter suchen
            </button>
            <button
              onClick={() => setActiveTab('submissions')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                activeTab === 'submissions'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <ClipboardCheck className="w-5 h-5" />
              Zeitkarten-Status
            </button>
            <button
              onClick={() => setActiveTab('reporting')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                activeTab === 'reporting'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <TrendingUp className="w-5 h-5" />
              Reporting
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                activeTab === 'upload'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <FileSpreadsheet className="w-5 h-5" />
              Excel Upload
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-6">
          {activeTab === 'search' && !selectedEmployee && (
            <EmployeeSearch
              employees={employees}
              onSelectEmployee={setSelectedEmployee}
            />
          )}

          {activeTab === 'search' && selectedEmployee && (
            <EmployeeTimeView
              employee={selectedEmployee}
              onBack={() => setSelectedEmployee(null)}
            />
          )}

          {activeTab === 'submissions' && (
            <SubmissionsList />
          )}

          {activeTab === 'reporting' && (
            <TimeReporting />
          )}

          {activeTab === 'upload' && (
            <ExcelUpload onUploadComplete={loadEmployees} />
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{employees.length}</p>
                <p className="text-gray-600">Aktive Mitarbeiter</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <FileSpreadsheet className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">
                  {new Date().toLocaleDateString('de-DE', { month: 'long' })}
                </p>
                <p className="text-gray-600">Aktueller Monat</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className="bg-purple-100 p-3 rounded-lg">
                <Download className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">Excel</p>
                <p className="text-gray-600">Export verfügbar</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};