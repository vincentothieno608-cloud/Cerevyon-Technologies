const express = require('express')
const { env } = require('./config/environment')
const corsMiddleware = require('./config/cors')
const { supabase } = require('./database/supabase')
const schoolsRouter = require('./routes/schools')
const administrationRoutes = require('./routes/administration.routes')
const adminSuccessionRoutes = require('./routes/adminSuccession.routes')
const analyticsRoutes = require('./routes/analytics.routes')
const aiLearningRoutes = require('./routes/aiLearning.routes')
const brainAssistantRoutes = require('./routes/brainAssistant.routes')
const communicationRoutes = require('./routes/communication.routes')
const staffAuthRoutes = require('./routes/staffAuth.routes')
const companyOverviewRoutes = require('./routes/companyOverview.routes')
const companySchoolsRoutes = require('./routes/companySchools.routes')
const companyRequestsRoutes = require('./routes/companyRequests.routes')
const companyBillingRoutes = require('./routes/companyBilling.routes')
const companyPricingRoutes = require('./routes/companyPricing.routes')
const companySupportRoutes = require('./routes/companySupport.routes')
const companySystemRoutes = require('./routes/companySystem.routes')
const companyBrandingRoutes = require('./routes/companyBranding.routes')
const companyTeamRoutes = require('./routes/companyTeam.routes')
const companyBootstrapRoutes = require('./routes/companyBootstrap.routes')
const timetableRoutes = require('./routes/timetable.routes')
const timeSlotRoutes = require('./routes/timeSlot.routes')
const subjectRoutes = require('./routes/subject.routes')
const classRoutes = require('./routes/class.routes')
const teacherRoutes = require('./routes/teacher.routes')
const constraintRoutes = require('./routes/constraint.routes')
const dutyRoutes = require('./routes/duty.routes')
const { startScheduledAnnouncementJob } = require('./jobs/scheduledAnnouncements')
const { errorHandler, notFound } = require('./middleware/errorMiddleware')

const app = express()

app.use(corsMiddleware)
app.use(express.json({ limit: '5mb' }))

app.get(['/health', '/api/health'], (_request, response) => {
  response.json({
    status: 'ok',
    supabaseConfigured: Boolean(supabase),
  })
})

app.use('/api/schools', schoolsRouter)
app.use('/api/admin/administrator-transfers', adminSuccessionRoutes)
app.use('/api/admin', administrationRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/ai', aiLearningRoutes)
app.use('/api/ai-learning', aiLearningRoutes)
app.use('/api/brain', brainAssistantRoutes)
app.use('/api/communication', communicationRoutes)
app.use('/api/staff-auth', staffAuthRoutes)
app.use('/api/company/overview', companyOverviewRoutes)
app.use('/api/company/schools', companySchoolsRoutes)
app.use('/api/company/requests', companyRequestsRoutes)
app.use('/api/company/billing', companyBillingRoutes)
app.use('/api/company/pricing', companyPricingRoutes)
app.use('/api/company/support', companySupportRoutes)
app.use('/api/company/system', companySystemRoutes)
app.use('/api/company/branding', companyBrandingRoutes)
app.use('/api/company/team', companyTeamRoutes)
app.use('/api/company', companyBootstrapRoutes)
app.use('/api/timetables', timetableRoutes)
app.use('/api/time-slots', timeSlotRoutes)
app.use('/api/subjects', subjectRoutes)
app.use('/api/classes', classRoutes)
app.use('/api/teachers', teacherRoutes)
app.use('/api/constraints', constraintRoutes)
app.use('/api/duties', dutyRoutes)

app.use(notFound)
app.use(errorHandler)

if (require.main === module) {
  app.listen(env.PORT, () => {
    console.log(`Backend listening on port ${env.PORT}`)
  })
  // Phase 3: publish due scheduled announcements + send their push.
  startScheduledAnnouncementJob()
}

module.exports = app
