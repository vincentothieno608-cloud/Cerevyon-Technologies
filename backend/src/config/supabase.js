const { createClient } = require('@supabase/supabase-js');
const { env } = require('./environment');

const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY
);

const supabaseAnon = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY
);

module.exports = { supabase, supabaseAnon };