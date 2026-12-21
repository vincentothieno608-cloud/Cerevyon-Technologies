// CEREVYON - AI Tutor Chat

import { useState } from 'react'
import { FiSend, FiCpu } from 'react-icons/fi'
import { useAILearning } from '../../../context/AILearningContext'
import { AI_BRAND, AI_BADGE } from '../../../utils/aiBrand'

const QUICK = ['Explain this topic', 'Give me a quiz', 'Help with homework', 'Summarize notes']

const AITutorChat = () => {
  const { messages, sendMessage, tutorLoading } = useAILearning()
  const [text, setText] = useState('')

  const onSend = () => {
    sendMessage(text)
    setText('')
  }

  return (
    <div className="ai-card chat-card">
      <h3 className="ai-card-title">
        <FiCpu /> {AI_BADGE} Tutor
        <span className="ai-pill ai-pill-green">AI Online</span>
      </h3>

      <div className="ai-chat-box">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`ai-bubble ${m.role === 'ai' ? 'ai-bubble-ai' : 'ai-bubble-user'}`}
          >
            {m.text}
          </div>
        ))}
        {tutorLoading && (
          <div className="ai-bubble ai-bubble-ai ai-muted">CEREVYON AI is thinking…</div>
        )}
      </div>

      <div className="ai-chips">
        {QUICK.map((q) => (
          <button key={q} onClick={() => sendMessage(q)}>
            {q}
          </button>
        ))}
      </div>

      <div className="ai-chat-input">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask AI anything..."
          onKeyDown={(e) => e.key === 'Enter' && onSend()}
        />
        <button className="ai-btn ai-btn-primary" onClick={onSend} disabled={tutorLoading}>
          <FiSend />
        </button>
      </div>
    </div>
  )
}

export default AITutorChat
