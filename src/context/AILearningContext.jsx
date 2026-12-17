// CEREVYON - AI Learning Context
// NO Analytics student data. NO names, NO Adm, NO marks.
// Holds: profile (grade/pathway only), upload, result, chat, timetable.

import { createContext, useContext, useState } from 'react'
import { MOCK_PROFILE, MOCK_MARKING_SCHEME } from '../data/aiLearningMockData'

const AILearningContext = createContext(null)

export const AILearningProvider = ({ children }) => {
  const [profile] = useState(MOCK_PROFILE)
  const [activeTab, setActiveTab] = useState('tutor')
  const [uploadedFile, setUploadedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [subject, setSubject] = useState('Chemistry')
  const [paperType, setPaperType] = useState('Single Question')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  // Timetable state - Grade + Pathway + Focus only
  const [grade, setGrade] = useState('10')
  const [pathway, setPathway] = useState('STEM')
  const [focus, setFocus] = useState('Balanced')
  const [timetableSeed, setTimetableSeed] = useState(0)

  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'ai',
      text: 'Hi! I can help with Mole Concept, Forces, Essay Writing and more. Upload a question or ask me anything.',
    },
  ])

  // Demo only - real AI comes from backend /api/ai/marking-scheme
  const generateMarkingScheme = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 900))
    setResult(MOCK_MARKING_SCHEME)
    setLoading(false)
  }

  const loadExample = () => {
    setSubject('Chemistry')
    setPaperType('Single Question')
    setResult(MOCK_MARKING_SCHEME)
  }

  const sendMessage = (text) => {
    if (!text.trim()) return
    const userMsg = { id: Date.now(), role: 'user', text }
    setMessages((prev) => [...prev, userMsg])
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'ai',
          text: 'Good question! Step 1: Write the formula. Step 2: Put in the numbers you were given. Step 3: Answer + units. Want me to show you with an example?',
        },
      ])
    }, 600)
  }

  const handleFile = (file) => {
    if (!file) return
    setUploadedFile(file)
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file))
    } else {
      setPreviewUrl('')
    }
  }

  const resetUpload = () => {
    setUploadedFile(null)
    setPreviewUrl('')
    setResult(null)
  }

  const regenerateTimetable = () => {
    setTimetableSeed((s) => s + 1)
  }

  return (
    <AILearningContext.Provider
      value={{
        profile,
        activeTab,
        setActiveTab,
        uploadedFile,
        previewUrl,
        handleFile,
        resetUpload,
        subject,
        setSubject,
        paperType,
        setPaperType,
        result,
        generateMarkingScheme,
        loadExample,
        loading,
        messages,
        sendMessage,
        grade,
        setGrade,
        pathway,
        setPathway,
        focus,
        setFocus,
        timetableSeed,
        regenerateTimetable,
      }}
    >
      {children}
    </AILearningContext.Provider>
  )
}

export const useAILearning = () => useContext(AILearningContext)
