import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginSelection } from './components/LoginSelection';
import { HRLogin } from './components/HRLogin';
import { EmployeeLogin } from './components/EmployeeLogin';
import { ApproverLogin } from './components/ApproverLogin';
import { HRDashboard } from './components/HRDashboard';
import { EmployeeDashboard } from './components/EmployeeDashboard';
import { ApproverDashboard } from './components/ApproverDashboard';

type LoginType = 'selection' | 'hr' | 'employee' | 'approver';

const AppContent: React.FC = () => {
  const { user, hrUser, approver, logout, loading, supabaseConfigured, reconnectSupabase } = useAuth();
  const [loginType, setLoginType] = React.useState<LoginType>('selection');
  const [reconnecting, setReconnecting] = useState(false);

  const handleReconnect = async () => {
    setReconnecting(true);
    const success = await reconnectSupabase();
    setReconnecting(false);
    
    if (success) {
      console.log('✅ Reconnection successful!');
    } else {
      console.log('❌ Reconnection failed');
    }
  };

  // Debug logging for user state
  React.useEffect(() => {
    console.log('🔍 [APP] User state changed:', {
      user: user ? { id: user.id, name: user.full_name, employee_id: user.employee_id } : null,
      hrUser: hrUser ? { id: hrUser.id, name: hrUser.full_name } : null,
      approver: approver ? { id: approver.id, name: approver.full_name } : null,
      loginType,
      loading,
      supabaseConfigured
    });
  }, [user, hrUser, approver, loginType, loading, supabaseConfigured]);
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Lade Anwendung...</p>
        </div>
      </div>
    );
  }

  if (!supabaseConfigured) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="bg-yellow-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Supabase-Verbindung erforderlich</h1>
          <p className="text-gray-600 mb-6">
            Um das Portal zu nutzen, müssen Sie zuerst eine Verbindung zu Supabase herstellen.
          </p>
          <div className="bg-red-50 p-4 rounded-lg border border-red-200 mb-4">
            <p className="text-sm text-red-800 font-medium mb-2">Aktueller Status:</p>
            <p className="text-sm text-red-700">
              Supabase-Umgebungsvariablen sind nicht konfiguriert oder ungültig.
            </p>
          </div>
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 mb-4">
            <p className="text-sm text-blue-800 font-medium mb-2">So verbinden Sie sich:</p>
            <p className="text-sm text-blue-700 mb-2">
              Klicken Sie auf <strong>"Connect to Supabase"</strong> oben rechts in der Bolt-Oberfläche.
            </p>
            <button
              onClick={handleReconnect}
              disabled={reconnecting}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {reconnecting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Verbinde neu...
                </>
              ) : (
                'Erneut versuchen'
              )}
            </button>
            <p className="text-xs text-blue-600">
              Nach der Konfiguration wird die Seite automatisch neu geladen.
            </p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <p className="text-sm text-green-800 font-medium mb-2">Benötigte Werte:</p>
            <div className="text-xs text-green-700 space-y-1">
              <p><strong>Project URL:</strong> https://aipomyklurtsxdaukpzn.supabase.co</p>
              <p><strong>Anon Key:</strong> eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show appropriate dashboard if logged in
  if (hrUser) {
    console.log('✅ [APP] Showing HR Dashboard for:', hrUser.full_name);
    return <HRDashboard />;
  }

  if (approver) {
    console.log('✅ [APP] Showing Approver Dashboard for:', approver.full_name);
    return <ApproverDashboard approver={approver} onLogout={logout} />;
  }

  if (user) {
    console.log('✅ [APP] Showing Employee Dashboard for:', user.full_name);
    return <EmployeeDashboard />;
  }
  // Show login forms
  if (loginType === 'hr') {
    console.log('🔍 [APP] Showing HR Login form');
    return <HRLogin onBack={() => setLoginType('selection')} />;
  }

  if (loginType === 'approver') {
    console.log('🔍 [APP] Showing Approver Login form');
    return <ApproverLogin onBack={() => setLoginType('selection')} />;
  }

  if (loginType === 'employee') {
    console.log('🔍 [APP] Showing Employee Login form');
    return <EmployeeLogin onBack={() => setLoginType('selection')} />;
  }

  console.log('🔍 [APP] No user logged in, showing LoginSelection');
  return <LoginSelection onSelectLogin={setLoginType} />;
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;