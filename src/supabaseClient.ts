import { createClient } from '@supabase/supabase-js';

// Check multiple possible locations for the URL and KEY
// We check process.env (mapped in vite.config.ts) and import.meta.env
const supabaseUrl = 
  process.env.SUPABASE_URL || 
  import.meta.env.SUPABASE_URL || 
  process.env.URL ||
  import.meta.env.VITE_SUPABASE_URL;

const supabaseKey = 
  process.env.SUPABASE_KEY || 
  import.meta.env.SUPABASE_KEY || 
  process.env.KEY ||
  process.env.Key ||
  process.env.SUPABASE_ANON_KEY || 
  import.meta.env.VITE_SUPABASE_ANON_KEY;

console.log('Supabase Connection Debug:');
console.log('- URL detected:', !!supabaseUrl);
console.log('- Key detected:', !!supabaseKey);

if (!supabaseUrl || !supabaseKey) {
  console.error('CRITICAL: Supabase credentials not found.');
  console.log('Please ensure you have added "URL" and "Key" (or "SUPABASE_URL" and "SUPABASE_KEY") to the Secrets panel.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder-url.supabase.co',
  supabaseKey || 'placeholder-key'
);
