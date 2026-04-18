import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://uafcmbrcxanqyoiviqqh.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVhZmNtYnJjeGFucXlvaXZpcXFoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2NTI0NTQsImV4cCI6MjA5MTIyODQ1NH0.cAND0_DYakciPQ7tapX7Bmwdpr3uF7wMJln4jiXZ4O8';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});