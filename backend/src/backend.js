const app = require('./server')
const { env } = require('./config/environment')

app.listen(env.PORT, () => {
  console.log(`Backend listening on port ${env.PORT}`)
})
