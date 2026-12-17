const commModel = require('../models/administration/communication.model')
exports.createAnnouncement = async (p) =>
  commModel.create(
    p.schoolId,
    p.userId,
    {
      title: p.title,
      message: p.message,
      category: p.category,
      audience: p.audience,
      grade: p.grade,
      class_id: p.class_id,
    },
    p.recipients || [],
  )
exports.list = async ({ schoolId }) => commModel.list(schoolId)
exports.markOpened = async ({ schoolId, id }) => commModel.markOpened(schoolId, id)
