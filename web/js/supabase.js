import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Supabase calls return { data, error }. This turns an error into a throw so
// views can use one try/catch.
export async function run(query) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}
