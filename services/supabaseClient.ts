
import { createClient } from '@supabase/supabase-js';

// Hardcoded Supabase credentials provided by the user.
const supabaseUrl = 'https://vrmieybdjqjiqrgmzhzp.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZybWlleWJkanFqaXFyZ216aHpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc1Nzk4NjIsImV4cCI6MjA4MzE1NTg2Mn0.qcZw1cBUP3uBgsfEPBy2gpWXOA2clPVSzgbpqdQym9s';

// A check to see if placeholder values are being used or if the variables are missing.
const isConfigured = 
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('your-project-url') &&
  !supabaseUrl.includes('placeholder.supabase.co');

// Create the Supabase client with the provided credentials.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured = isConfigured;

if (!isConfigured) {
    console.error(`
      --------------------------------------------------
      CRITICAL: SUPABASE IS NOT CONFIGURED
      --------------------------------------------------
      Your Supabase URL or Key is missing or using a placeholder.
      The application will show an error overlay.
      Please set up your environment variables.
      
      SUPABASE_URL: ${supabaseUrl}
      SUPABASE_KEY: ${supabaseAnonKey ? '********' : 'undefined'}
      --------------------------------------------------
    `);
}
