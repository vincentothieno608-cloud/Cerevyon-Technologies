const { supabase } = require('../database/supabase')
const { decodeCompanyLogo } = require('../utils/companyLogo')

const BUCKET = 'company-branding'
const LOGO_PATH = 'company-logo'

exports.getLogo = async () => {
  const { data, error } = await supabase
    .from('company_branding')
    .select('logo_url')
    .eq('singleton', true)
    .maybeSingle()
  if (error) throw error
  return { logoUrl: data?.logo_url || null }
}

exports.uploadLogo = async ({ data, mimeType, staffEmail }) => {
  const image = decodeCompanyLogo({ data, mimeType })
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(LOGO_PATH, image.buffer, {
      cacheControl: '0',
      contentType: image.mimeType,
      upsert: true,
    })
  if (uploadError) throw uploadError

  const { data: publicUrl } = supabase.storage.from(BUCKET).getPublicUrl(LOGO_PATH)
  const logoUrl = `${publicUrl.publicUrl}?v=${Date.now()}`
  const { data: saved, error } = await supabase
    .from('company_branding')
    .upsert(
      {
        singleton: true,
        logo_url: logoUrl,
        updated_at: new Date().toISOString(),
        updated_by: staffEmail || null,
      },
      { onConflict: 'singleton' },
    )
    .select('logo_url')
    .single()
  if (error) throw error
  return { logoUrl: saved.logo_url }
}
