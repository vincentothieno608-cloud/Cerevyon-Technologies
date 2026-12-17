require('dotenv').config()

function required(name, fallback) {
  const v = process.env[name] || fallback
  if (!v) throw new Error(`Missing env var: ${name} — add it to backend/.env`)
  return v
}

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 3001),
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  COMPANY_BOOTSTRAP_CODE_HASH: process.env.COMPANY_BOOTSTRAP_CODE_HASH || '',
  SUPABASE_URL: required('SUPABASE_URL'),
  SUPABASE_ANON_KEY: required('SUPABASE_ANON_KEY'),
  SUPABASE_SERVICE_ROLE_KEY: required('SUPABASE_SERVICE_ROLE_KEY'),
  supabase: {
    url: required('SUPABASE_URL'),
    serviceKey: required('SUPABASE_SERVICE_ROLE_KEY'),
  },
  daraja: {
    key: process.env.DARAJA_CONSUMER_KEY,
    secret: process.env.DARAJA_CONSUMER_SECRET,
    shortcode: process.env.DARAJA_SHORTCODE,
    passkey: process.env.DARAJA_PASSKEY,
    callback: process.env.DARAJA_CALLBACK_URL,
  },
  whatsapp: {
    token: process.env.WHATSAPP_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
  },
}

module.exports = { ...env, env }
