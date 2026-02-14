import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Force refresh environment variables on each load
const getEnvVar = (key: string) => {
  // Try multiple ways to get the environment variable
  return import.meta.env[key] || (window as any).__ENV__?.[key] || process.env[key];
};

const refreshedUrl = getEnvVar('VITE_SUPABASE_URL');
const refreshedKey = getEnvVar('VITE_SUPABASE_ANON_KEY');

console.log('🔍 Supabase Environment Check:', {
  originalUrl: supabaseUrl || 'NOT SET',
  refreshedUrl: refreshedUrl || 'NOT SET',
  originalKey: supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : 'NOT SET',
  refreshedKey: refreshedKey ? `${refreshedKey.substring(0, 20)}...` : 'NOT SET',
  urlValid: (refreshedUrl || supabaseUrl) && (refreshedUrl || supabaseUrl).startsWith('https://'),
  keyValid: (refreshedKey || supabaseAnonKey) && (refreshedKey || supabaseAnonKey).length > 20
});

// Use refreshed values if available
const finalUrl = refreshedUrl || supabaseUrl;
const finalKey = refreshedKey || supabaseAnonKey;

// Validate Supabase configuration
const validateSupabaseConfig = () => {
  console.log('🔧 Validating Supabase config...');
  
  if (!finalUrl || !finalKey) {
    console.log('❌ Missing environment variables:', {
      hasUrl: !!finalUrl,
      hasKey: !!finalKey,
      originalUrl: !!supabaseUrl,
      originalKey: !!supabaseAnonKey,
      refreshedUrl: !!refreshedUrl,
      refreshedKey: !!refreshedKey
    });
    return false;
  }
  
  if (finalUrl.trim() === '' || finalKey.trim() === '') {
    console.log('❌ Empty environment variables');
    return false;
  }
  
  // More flexible URL validation
  if (!finalUrl.startsWith('https://')) {
    console.error('❌ Supabase URL must start with https://');
    return false;
  }
  
  // Check if it's a valid Supabase URL pattern
  const supabaseUrlPattern = /^https:\/\/[a-zA-Z0-9-]+\.supabase\.co$/;
  if (!supabaseUrlPattern.test(finalUrl) && !finalUrl.includes('localhost')) {
    console.error('❌ Invalid Supabase URL format. Expected: https://your-project.supabase.co');
    console.error('❌ Received:', finalUrl);
    return false;
  }
  
  // Validate anon key format (JWT)
  if (!finalKey.startsWith('eyJ')) {
    console.error('❌ Invalid anon key format. Should be a JWT token starting with "eyJ"');
    return false;
  }
  
  console.log('✅ Supabase config validation passed');
  return true;
};

// Clear any cached Supabase client on reconnection
let supabaseClient = null;

// Function to force recreate client
export const recreateSupabaseClient = () => {
  console.log('🔄 Recreating Supabase client...');
  supabaseClient = null;
  
  if (validateSupabaseConfig()) {
    try {
      supabaseClient = createClient(finalUrl, finalKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      });
      console.log('✅ Supabase client recreated successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to recreate Supabase client:', error);
      supabaseClient = null;
      return false;
    }
  }
  return false;
};

// Create Supabase client or null if not configured

if (validateSupabaseConfig()) {
  try {
    supabaseClient = createClient(finalUrl, finalKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    console.log('✅ Supabase client created successfully');
  } catch (error) {
    console.error('❌ Failed to create Supabase client:', error);
    supabaseClient = null;
  }
} else {
  console.log('⚠️ Supabase client not created - configuration invalid');
}

export const supabase = supabaseClient;

// Helper function to check if Supabase is configured
export const isSupabaseConfigured = () => {
  return validateSupabaseConfig();
};

// Helper function to test Supabase connection with better error handling
export const testSupabaseConnection = async (): Promise<{ success: boolean; error?: string }> => {
  // Try to recreate client if it doesn't exist
  if (!supabase && !recreateSupabaseClient()) {
    return { success: false, error: 'Supabase client not initialized' };
  }
  
  const clientToTest = supabase || supabaseClient;
  if (!clientToTest) {
    return { success: false, error: 'No Supabase client available' };
  }
  
  try {
    console.log('🔍 Testing Supabase connection...');
    
    // Test with a simple query
    const { data, error } = await clientToTest
      .from('hr_users')
      .select('id')
      .limit(1);
    
    if (error) {
      // If hr_users fails, try a simpler test
      console.log('⚠️ hr_users query failed, trying simpler test...');
      
      try {
        const { error: simpleError } = await clientToTest
          .from('employees')
          .select('id')
          .limit(1);
          
        if (simpleError) {
          console.error('❌ Simple connection test also failed:', simpleError);
          return { success: false, error: `Connection failed: ${simpleError.message}` };
        }
      } catch (simpleTestError) {
        console.error('❌ Simple connection test threw exception:', simpleTestError);
        return { success: false, error: `Connection exception: ${(simpleTestError as Error).message}` };
      }
    }
    
    console.log('✅ Supabase connection test successful');
    return { success: true };
  } catch (error) {
    console.error('❌ Supabase connection test failed with exception:', error);
    
    // Check if it's a CORS error
    if ((error as Error).message.includes('Failed to fetch')) {
      return { 
        success: false, 
        error: 'CORS or network error. Check Supabase CORS settings and add your domain to allowed origins.' 
      };
    }
    
    return { success: false, error: `Connection error: ${(error as Error).message}` };
  }
};

// Database Types
export interface HRUser {
  id: string;
  email: string;
  full_name: string;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  employee_id: string;
  full_name: string;
  email?: string;
  department?: string;
  position?: string;
  daily_hours: number;
  hourly_rate: number;
  start_date?: string;
  end_date?: string;
  workplace?: string;
  password_hash?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmployeeTimeEntry {
  id: string;
  employee_id: string;
  entry_date: string;
  surcharge_type: 'none' | 'night' | 'sunday' | 'holiday';
  start_time?: string | null;
  end_time?: string | null;
  pause_minutes: number;
  total_hours: number;
  is_vacation: boolean;
  is_sick: boolean;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Approver {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  company_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApproverPermission {
  id: string;
  approver_id: string;
  department: string;
  workplace_filter?: string | null;
  created_at: string;
}

export interface TimecardSubmission {
  id: string;
  employee_id: string;
  period_month: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  submitted_at?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
  created_at: string;
  updated_at: string;
}