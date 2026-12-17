const { env } = require('../config/environment')
const { normalizeKePhone } = require('../utils/phone')

// WhatsApp sender for announcements. Targets the Meta WhatsApp Cloud API;
// if you move to another provider (Twilio, Africa's Talking, ...), swap the
// request inside send() — callers only depend on send({ phone, message }).
//
// Message bodies can be composed with buildWhatsAppText() from utils/whatsapp.js.

const isConfigured = () =>
  Boolean(env.whatsapp.token && env.whatsapp.phoneNumberId)

const send = async ({ phone, message }) => {
  if (!isConfigured())
    throw new Error(
      'WhatsApp API is not configured — set WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID in backend/.env',
    )
  const url = `https://graph.facebook.com/${env.whatsapp.apiVersion}/${env.whatsapp.phoneNumberId}/messages`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.whatsapp.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: normalizeKePhone(phone),
      type: 'text',
      text: { preview_url: false, body: message },
    }),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`WhatsApp send failed (${res.status}): ${detail}`)
  }
  return res.json()
}

module.exports = { isConfigured, send }