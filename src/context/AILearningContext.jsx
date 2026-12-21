// CEREVYON - AI Learning Context
// NO Analytics student data. NO names, NO Adm, NO marks.
// Holds: profile (grade/pathway only), upload, result, chat, timetable.

import { createContext, useContext, useState } from 'react'
import { MOCK_PROFILE, MOCK_MARKING_SCHEME } from '../data/aiLearningMockData'
import {
  requestMarkingScheme,
  askTutor,
  generateTimetable,
} from '../services/aiLearningService'

const AILearningContext = createContext(null)

export const AILearningProvider = ({ children }) => {
  const [profile] = useState(MOCK_PROFILE)
  const [activeTab, setActiveTab] = useState('tutor')
  const [uploadedFile, setUploadedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [subject, setSubject] = useState('Chemistry')
  const [paperType, setPaperType] = useState('Single Question')
  const [questionText, setQuestionText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Timetable state - Grade + Pathway + Focus only
  const [grade, setGrade] = useState('10')
  const [pathway, setPathway] = useState('STEM')
  const [focus, setFocus] = useState('Balanced')
  const [timetableSeed, setTimetableSeed] = useState(0)
  // Backend-generated timetable (days/slots). null = use local seed-based plan.
  const [timetable, setTimetable] = useState(null)
  const [timetableLoading, setTimetableLoading] = useState(false)
  // Tutor chat busy flag
  const [tutorLoading, setTutorLoading] = useState(false)

  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'ai',
      text: 'Hi! I can help with Mole Concept, Forces, Essay Writing and more. Upload a question or ask me anything.',
    },
  ])

  // Real AI via backend /api/ai/marking-scheme. Falls back to the demo
  // scheme if the backend is unreachable so the page never dead-ends.
  const generateMarkingScheme = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await requestMarkingScheme({
        subject,
        paperType,
        grade: profile.grade,
        pathway: profile.pathway,
        questionText: questionText || (uploadedFile?.name ? `Uploaded: ${uploadedFile.name}` : ''),
      })
      setResult(data)
    } catch (err) {
      setError(err.message || 'AI service unavailable - showing example instead.')
      setResult(MOCK_MARKING_SCHEME)
    } finally {
      setLoading(false)
    }
  }

  const loadExample = () => {
    setSubject('Chemistry')
    setPaperType('Single Question')
    setResult(MOCK_MARKING_SCHEME)
  }

  // Real AI via backend /api/ai/tutor. Falls back to a canned study tip
  // if the request fails, so the chat always responds.
  const sendMessage = async (text) => {
    if (!text.trim() || tutorLoading) return
    const userMsg = { id: Date.now(), role: 'user', text }
    setMessages((prev) => [...prev, userMsg])
    setTutorLoading(true)
    try {
      const data = await askTutor(text)
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: 'ai', text: data?.reply || 'Sorry, I could not answer that. Please try again.' },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'ai',
          text: 'Good question! Step 1: Write the formula. Step 2: Put in the numbers you were given. Step 3: Answer + units. Want me to show you with an example?',
        },
      ])
    } finally {
      setTutorLoading(false)
    }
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
    setQuestionText('')
  }

  // Try the backend /api/ai/timetable first; fall back to the local
  // seed-based plan (timetable stays null) when unavailable.
  const regenerateTimetable = async () => {
    setTimetableLoading(true)
    try {
      const data = await generateTimetable({ grade, pathway, focus })
      if (data?.days?.length) {
        setTimetable(data)
        return
      }
      throw new Error('No timetable returned')
    } catch {
      setTimetable(null)
    } finally {
      setTimetableSeed((s) => s + 1)
      setTimetableLoading(false)
    }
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
        questionText,
        setQuestionText,
        result,
        generateMarkingScheme,
        loadExample,
        loading,
        error,
        messages,
        sendMessage,
        tutorLoading,
        grade,
        setGrade,
        pathway,
        setPathway,
        focus,
        setFocus,
        timetableSeed,
        timetable,
        timetableLoading,
        regenerateTimetable,
      }}
    >
      {children}
    </AILearningContext.Provider>
  )
}

export const useAILearning = () => useContext(AILearningContext)
