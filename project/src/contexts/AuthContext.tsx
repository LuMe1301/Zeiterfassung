import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, HRUser, Employee, Approver, isSupabaseConfigured, testSupabaseConnection, recreateSupabaseClient } from '../lib/supabase';

interface AuthContextType {
  user: Employee | null;
  hrUser: HRUser | null;
  approver: Approver | null;
  login: (email: string, password: string) => Promise<boolean>;
  hrLogin: (email: string, password: string) => Promise<boolean>;
  approverLogin: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  changePassword: (newPassword: string) => Promise<boolean>;
  resetPassword: (email: string) => Promise<{ success: boolean; message: string }>;
  loading: boolean;
  supabaseConfigured: boolean;
  reconnectSupabase: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Employee | null>(null);
  const [hrUser, setHrUser] = useState<HRUser | null>(null);
  const [approver, setApprover] = useState<Approver | null>(null);
  const [loading, setLoading] = useState(true);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);

  const reconnectSupabase = async (): Promise<boolean> => {
    console.log('🔄 Attempting to reconnect to Supabase...');
    setLoading(true);
    
    // Force recreation of client
    const recreated = recreateSupabaseClient();
    if (!recreated) {
      console.log('❌ Failed to recreate Supabase client');
      setSupabaseConfigured(false);
      setLoading(false);
      return false;
    }
    
    // Test the new connection
    const connectionTest = await testSupabaseConnection();
    setSupabaseConfigured(connectionTest.success);
    setLoading(false);
    return connectionTest.success;
  };

  useEffect(() => {
    const initializeAuth = async () => {
      console.log('🚀 Initializing AuthContext...');
      
      // Check environment variables
      const envConfigured = isSupabaseConfigured();
      console.log('🔍 Environment configured:', envConfigured);
      
      // Clear any cached auth data on initialization
      if (!envConfigured) {
        localStorage.removeItem('employee_user');
        localStorage.removeItem('hr_user');
      }
      
      if (!envConfigured) {
        console.log('❌ Supabase environment variables not configured properly');
        console.log('💡 Please click "Connect to Supabase" in the top right corner');
        setSupabaseConfigured(false);
        setLoading(false);
        return;
      }

      console.log('✅ Environment variables configured, checking client...');
      
      if (!supabase) {
        console.log('❌ Supabase client is null - configuration failed');
        setSupabaseConfigured(false);
        setLoading(false);
        return;
      }
      
      console.log('✅ Supabase client exists, testing connection...');
      
      // Test connection
      try {
        const connectionTest = await testSupabaseConnection();
        
        if (connectionTest.success) {
          console.log('✅ Supabase connection successful!');
          setSupabaseConfigured(true);
          
          // Check for existing sessions only if connection works
          const savedUser = localStorage.getItem('employee_user');
          const savedHrUser = localStorage.getItem('hr_user');
          const savedApprover = localStorage.getItem('approver_user');

          if (savedUser) {
            console.log('📱 Restoring saved employee session');
            setUser(JSON.parse(savedUser));
          }

          if (savedHrUser) {
            console.log('📱 Restoring saved HR session');
            setHrUser(JSON.parse(savedHrUser));
          }

          if (savedApprover) {
            console.log('📱 Restoring saved approver session');
            setApprover(JSON.parse(savedApprover));
          }
        } else {
          console.log('❌ Supabase connection failed:', connectionTest.error);
          setSupabaseConfigured(false);
        }
      } catch (error) {
        console.error('❌ Connection test threw exception:', error);
        setSupabaseConfigured(false);
      }

      setLoading(false);
      console.log('🎯 AuthContext initialization complete');
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    if (!supabaseConfigured || !supabase) {
      console.error('❌ Supabase not configured');
      return false;
    }

    try {
      console.log('🔍 Employee login attempt for ID:', email);
      console.log('🔍 Supabase client status:', !!supabase);
      console.log('🔍 Supabase configured:', supabaseConfigured);
      
      // First, let's see what employees exist in the database
      console.log('📋 Checking all employees in database...');
      const { data: allEmployees, error: listError } = await supabase
        .from('employees')
        .select('employee_id, full_name, password_hash, is_active')
        .eq('is_active', true);
      
      if (listError) {
        console.error('❌ Error listing employees:', listError);
      } else {
        console.log('📋 Available employees:', allEmployees?.map(emp => ({
          id: emp.employee_id,
          name: emp.full_name,
          hasPassword: !!emp.password_hash
        })));
      }
      
      // Now try to find the specific employee
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('employee_id', email)
        .eq('is_active', true)
        .limit(1);

      if (error) {
        console.error('❌ Database query error:', error);
        console.error('❌ Error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        return false;
      }

      if (!data || data.length === 0) {
        console.log('❌ Employee not found with ID:', email);
        console.log('💡 Available employee IDs:', allEmployees?.map(emp => emp.employee_id));
        return false;
      }

      const employeeData = data[0];
      console.log('✅ Found employee:', {
        id: employeeData.employee_id,
        name: employeeData.full_name,
        hasPassword: !!employeeData.password_hash,
        isActive: employeeData.is_active
      });
      
      console.log('🔍 Password comparison:');
      console.log('  - Stored password hash:', employeeData.password_hash);
      console.log('  - Provided password:', password);
      console.log('  - Passwords match:', employeeData.password_hash === password);
      
      // Check password (in production, this would be hashed)
      if (employeeData.password_hash === password) {
        console.log('✅ Employee login successful for:', employeeData.full_name);
        
        setUser(employeeData);
        localStorage.setItem('employee_user', JSON.stringify(employeeData));
        return true;
      } else {
        console.log('❌ Password mismatch for employee:', employeeData.full_name);
        console.log('❌ Expected:', employeeData.password_hash);
        console.log('❌ Received:', password);
      }

      return false;
    } catch (error) {
      console.error('❌ Employee login exception:', error);
      console.error('❌ Exception details:', {
        message: (error as Error).message,
        stack: (error as Error).stack
      });
      return false;
    }
  };

  const hrLogin = async (email: string, password: string): Promise<boolean> => {
    if (!supabaseConfigured || !supabase) {
      console.error('❌ Supabase not configured');
      return false;
    }

    try {
      console.log('🔍 HR login attempt for:', email);
      
      // HR users are stored in hr_users table, not in Supabase Auth
      // We'll use RPC function to bypass RLS for HR users
      const { data, error } = await supabase
        .from('hr_users')
        .select('*')
        .eq('email', email)
        .limit(1);

      if (error) {
        console.error('❌ Database error:', error);
        return false;
      }

      if (!data || data.length === 0) {
        console.log('👤 HR user not found');
        return false;
      }

      const hrUserData = data[0];
      
      if (hrUserData.password_hash === password) {
        console.log('✅ HR login successful!');
        
        setHrUser(hrUserData);
        localStorage.setItem('hr_user', JSON.stringify(hrUserData));
        return true;
      }

      console.log('❌ Password mismatch');
      return false;
    } catch (error) {
      console.error('HR login error:', error);
      return false;
    }
  };

  const approverLogin = async (email: string, password: string): Promise<boolean> => {
    if (!supabaseConfigured || !supabase) {
      console.error('❌ Supabase not configured');
      return false;
    }

    try {
      console.log('🔍 Approver login attempt for:', email);

      const { data, error } = await supabase
        .from('approvers')
        .select('*')
        .eq('email', email)
        .eq('is_active', true)
        .limit(1);

      if (error) {
        console.error('❌ Database error:', error);
        return false;
      }

      if (!data || data.length === 0) {
        console.log('👤 Approver not found');
        return false;
      }

      const approverData = data[0];

      if (approverData.password_hash === password) {
        console.log('✅ Approver login successful!');

        setApprover(approverData);
        localStorage.setItem('approver_user', JSON.stringify(approverData));
        return true;
      }

      console.log('❌ Password mismatch');
      return false;
    } catch (error) {
      console.error('Approver login error:', error);
      return false;
    }
  };

  const changePassword = async (newPassword: string): Promise<boolean> => {
    if (!user || !supabaseConfigured || !supabase) {
      return false;
    }

    try {
      const { error } = await supabase
        .from('employees')
        .update({ 
          password_hash: newPassword,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (!error) {
        const updatedUser = { ...user, password_hash: newPassword };
        setUser(updatedUser);
        localStorage.setItem('employee_user', JSON.stringify(updatedUser));
        return true;
      }

      return false;
    } catch (error) {
      console.error('Password change error:', error);
      return false;
    }
  };

  const resetPassword = async (email: string): Promise<{ success: boolean; message: string }> => {
    if (!supabaseConfigured || !supabase) {
      return {
        success: false,
        message: 'Supabase ist nicht konfiguriert.'
      };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        console.error('Password reset error:', error);
        return {
          success: false,
          message: 'Fehler beim Senden der E-Mail. Bitte überprüfen Sie die E-Mail-Adresse.'
        };
      }

      return {
        success: true,
        message: 'Wenn ein Konto mit dieser E-Mail existiert, wurde ein Link zum Zurücksetzen des Passworts gesendet.'
      };
    } catch (error) {
      console.error('Password reset exception:', error);
      return {
        success: false,
        message: 'Ein unerwarteter Fehler ist aufgetreten.'
      };
    }
  };

  const logout = () => {
    console.log('🚪 Logging out user...');
    setUser(null);
    setHrUser(null);
    setApprover(null);
    localStorage.removeItem('employee_user');
    localStorage.removeItem('hr_user');
    localStorage.removeItem('approver_user');
    console.log('✅ Logout complete');
  };

  return (
    <AuthContext.Provider value={{
      user,
      hrUser,
      approver,
      login,
      hrLogin,
      approverLogin,
      logout,
      changePassword,
      resetPassword,
      loading,
      supabaseConfigured,
      reconnectSupabase
    }}>
      {children}
    </AuthContext.Provider>
  );
};