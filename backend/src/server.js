import express from 'express'
import { env } from './config/environment.js'
import { corsMiddleware } from './config/cors.js'
import { supabase } from './database/supabase.js'
import schoolsRouter from './routes/schools.js'
import administrationRoutes from './routes/administration.routes.js'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'

const app = express()

app.use(corsMiddleware)
app.use(express.json({ limit: '5mb' }))

app.get('/api/health', (_request, response) => {
  response.json({
    status: 'ok',
    supabaseConfigured: Boolean(supabase),
  })
})

app.use('/api/schools', schoolsRouter)
app.use('/api/admin', administrationRoutes)

app.use(notFound)
app.use(errorHandler)

app.listen(env.PORT, () => {
  console.log(`Backend listening on port ${env.PORT}`)
})
