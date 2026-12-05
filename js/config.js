/* ===== Connexion Supabase ===== */
const SUPABASE_URL = 'https://dnydcdcaisolhixbqmzn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_8H5FopDOyWpDREm4N3FZ-w_zA76qSIY';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);