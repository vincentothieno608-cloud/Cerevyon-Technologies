// middleware/errorMiddleware.js — One error format for the whole backend
// Frontend reads err.message, so we always send { error: "message" }

function notFound(req, res, next) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` })
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Supabase duplicate email
  if (err.code === '23505' || err.message?.includes('duplicate')) {
    return res
      .status(409)
      .json({ error: 'An account with this email already exists. Please sign in.' })
  }

  const status = err.status || 500
  const message = status === 500 ? 'Something went wrong. Please try again.' : err.message
  if (status === 500) console.error(err)
  res.status(status).json({ error: message })
}

module.exports = { notFound, errorHandler }
