const branding = require('../services/companyBranding.service');

exports.getLogo = async (_request, response, next) => {
  try {
    response.json({ success: true, data: await branding.getLogo() });
  } catch (error) {
    next(error);
  }
};

exports.uploadLogo = async (request, response, next) => {
  try {
    const data = await branding.uploadLogo({
      data: request.body.data,
      mimeType: request.body.mimeType,
      staffEmail: request.user.email,
    });
    response.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
