// CEREVYON - Upload Question Page (full page)

import { AILearningProvider } from '../../../context/AILearningContext'
import UploadCard from '../../../components/academics/ai-learning/UploadCard'
import MarkingSchemeView from '../../../components/academics/ai-learning/MarkingSchemeView'
import { AI_BRAND } from '../../../utils/aiBrand'
import '../../../styles/ai-learning.css'

const UploadQuestionPage = () => {
  return (
    <AILearningProvider>
      <div className="ai-page">
        <header className="ai-header">
          <div>
            <p className="ai-breadcrumb">ACADEMICS &gt; AI LEARNING &gt; UPLOAD</p>
            <h1>Upload Question / Paper - {AI_BRAND}</h1>
            <p>Get Marking Scheme, Formulas and Methods in seconds.</p>
          </div>
        </header>

        <div className="ai-main-grid">
          <UploadCard />
          <MarkingSchemeView />
        </div>

        <footer className="ai-footer">Powered by CEREVYON TECHNOLOGIES</footer>
      </div>
    </AILearningProvider>
  )
}

export default UploadQuestionPage
