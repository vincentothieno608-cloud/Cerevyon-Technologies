// BrainAssistant - CEREVYON AI floating chat widget.
// Available to every signed-in user (any role). The assistant knows the
// platform itself (flows, billing, CBE, portals) - see backend service.
import React, { useEffect, useRef, useState } from 'react'
import { FaBrain, FaPaperPlane, FaTimes, FaRobot } from 'react-icons/fa'
import { useAuth } from '../context/AuthContext'
import { askBrain } from '../services/brainService'
import { AI_BRAND, AI_BADGE } from '../utils/aiBrand'
import './BrainAssistant.css'

const GREETINGS = {
  school_admin:
    'Karibu! I\'m CEREVYON AI. Ask me how to run your school on the platform - registering students and staff, subscriptions, announcements, anything.',
  parent:
    'Karibu! I\'m CEREVYON AI. Ask me how to connect your child, find results, or use the Family Learning Portal.',
  teacher:
    'Karibu! I\'m CEREVYON AI. Ask me about result entry, CBE grading, timetables or announcements.',
  non_teaching:
    'Karibu! I\'m CEREVYON AI. Ask me about your duties portal and how to use the platform.',
  board_member:
    'Karibu! I\'m CEREVYON AI. Ask me about the Board Portal, documents and performance reports.',
}

const SUGGESTIONS = {
  school_admin: [
    'How do I register a student?',
    'Explain my subscription',
    'How do parents connect to our school?',
    'How do I register a teacher?',
  ],
  parent: ['How do I link my child?', 'Where are published results?', 'What is a school code?'],
  teacher: ['How does result entry work?', 'How do CBE levels work?', 'Where are announcements?'],
  default: ['What can you help me with?', 'How do I connect my school?', 'How do results work?'],
}

export default function BrainAssistant() {
  const { isAuthenticated, loading: authLoading, user } = useAuth()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [provider, setProvider] = useState('')
  const scrollRef = useRef(null)

  const roleKey = user?.role && GREETINGS[user.role] ? user.role : 'default'
  const greeting = GREETINGS[roleKey] || GREETINGS.default
  const suggestions = SUGGESTIONS[roleKey] || SUGGESTIONS.default

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, sending, open])

  if (authLoading || !isAuthenticated) return null

  async function send(text) {
    const message = (text ?? input).trim()
    if (!message || sending) return
    setError('')
    const history = messages.slice(-8)
    setMessages((current) => [...current, { role: 'user', message }])
    setInput('')
    setSending(true)
    try {
      const result = await askBrain(message, history)
      setProvider(result?.provider || '')
      setMessages((current) => [
        ...current,
        { role: 'assistant', message: result?.reply || 'Sorry, I could not answer that. Please try again.' },
      ])
    } catch (sendError) {
      // The user's message stays visible; put it back in the box to retry.
      setError(sendError.message || 'The Brain is unavailable right now. Please try again.')
      setInput(message)
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    send()
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          className="brain-fab"
          onClick={() => setOpen(true)}
          aria-label={`Open the ${AI_BRAND} assistant`}
          title={AI_BRAND}
        >
          <FaBrain />
        </button>
      )}
      {open && (
        <div className="brain-panel" role="dialog" aria-label={`${AI_BRAND} assistant`}>
          <div className="brain-header">
            <div>
              <h3>
                <FaBrain /> {AI_BADGE}
              </h3>
              <span className="brain-header-sub">
                Platform assistant
                {provider === 'demo' ? ' · demo mode (add an AI key for full answers)' : ''}
              </span>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant">
              <FaTimes />
            </button>
          </div>

          <div className="brain-messages" ref={scrollRef}>
            <div className="brain-message assistant">
              <FaRobot className="brain-avatar" />
              <p>{greeting}</p>
            </div>
            {messages.map((item, index) => (
              <div key={index} className={`brain-message ${item.role}`}>
                <p>{item.message}</p>
              </div>
            ))}
            {sending && (
              <div className="brain-message assistant typing">
                <p>Thinking…</p>
              </div>
            )}
            {error && <div className="brain-error">{error}</div>}
          </div>

          {messages.length === 0 && !sending && (
            <div className="brain-suggestions">
              {suggestions.map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => send(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <form className="brain-input" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={`Ask ${AI_BRAND} anything…`}
              maxLength={2000}
              aria-label={`Message ${AI_BRAND}`}
            />
            <button type="submit" disabled={sending || !input.trim()} aria-label="Send">
              <FaPaperPlane />
            </button>
          </form>
        </div>
      )}
    </>
  )
}