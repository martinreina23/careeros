/* =========================================================
   CareerOS · config.js
   The two values of our Supabase project (Settings > API Keys:
   the Project URL and the "publishable" key).
   Both are PUBLIC by design: they only say which project to call.
   What protects the data is Row Level Security in the database:
   every row has a user_id, and a user can only read and change
   rows with their own id (see supabase/schema.sql).
   NEVER put the "service_role" key here: that one is secret.

   If the two values are empty, CareerOS works without accounts
   and keeps everything in this browser.
   ========================================================= */
window.CAREEROS_CONFIG = {
  supabaseUrl: 'https://fmykfrrrawuzwjoxopae.supabase.co',
  supabaseAnonKey: 'sb_publishable_FpXZwZBpAnyIDbPK9AiAKA_sHG0WgJL'
};
