import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://daenlfkcsdukzvcjrgil.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRhZW5sZmtjc2R1a3p2Y2pyZ2lsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3OTM1OTQsImV4cCI6MjEwMTM2OTU5NH0._vYqLzm0GO5OAGjEQkgpKRPt_WEBzMt0m7FC24uYJfQ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
