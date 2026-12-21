// CEREVYON - Upload Question / Paper Card
// Light green, responsive, react-icons ONLY.

import { FiUpload, FiImage, FiFileText, FiCamera, FiTrash2 } from 'react-icons/fi'
import { useAILearning } from '../../../context/AILearningContext'

const UploadCard = () => {
  const {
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
    generateMarkingScheme,
    loadExample,
    loading,
    error,
  } = useAILearning()

  return (
    <div className="ai-card upload-card">
      <h3 className="ai-card-title">
        <FiUpload /> Upload Question / Paper
      </h3>

      <p className="ai-muted">
        Upload a photo or PDF. AI gives you Marking Scheme, Formulas and Methods.
      </p>

      {/* Drop area */}
      <label className="ai-drop">
        <FiImage className="ai-drop-icon" />
        <strong>Drag & drop your question here</strong>
        <span>or click to choose file</span>
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.pdf"
          hidden
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </label>

      {/* Upload buttons */}
      <div className="ai-upload-btns">
        <label className="ai-btn ai-btn-outline">
          <FiImage /> Photo
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => handleFile(e.target.files[0])}
          />
        </label>

        <label className="ai-btn ai-btn-outline">
          <FiFileText /> PDF
          <input type="file" accept=".pdf" hidden onChange={(e) => handleFile(e.target.files[0])} />
        </label>

        <label className="ai-btn ai-btn-outline">
          <FiCamera /> Camera
          <input
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => handleFile(e.target.files[0])}
          />
        </label>
      </div>

      {/* Preview */}
      {uploadedFile && (
        <div className="ai-preview">
          {previewUrl && <img src={previewUrl} alt="Question preview" />}
          <div>
            <strong>{uploadedFile.name}</strong>
            <p>{(uploadedFile.size / 1024).toFixed(0)} KB</p>
          </div>
          <button className="ai-icon-btn" onClick={resetUpload}>
            <FiTrash2 />
          </button>
        </div>
      )}

      {/* Selects */}
      <div className="ai-grid-2">
        <div className="ai-field">
          <label>Subject</label>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option>Chemistry</option>
            <option>Biology</option>
            <option>Physics</option>
            <option>Mathematics</option>
            <option>English</option>
            <option>Kiswahili</option>
            <option>CSL</option>
          </select>
        </div>

        <div className="ai-field">
          <label>Paper Type</label>
          <select value={paperType} onChange={(e) => setPaperType(e.target.value)}>
            <option>Single Question</option>
            <option>Full Paper</option>
            <option>Mock</option>
            <option>CAT</option>
          </select>
        </div>
      </div>

      {/* Question text - the AI marks what you type here */}
      <div className="ai-field">
        <label>Question / Paper Text (what the AI will mark)</label>
        <textarea
          className="ai-question-input"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          rows={4}
          placeholder="Type or paste the question, e.g. Calculate the number of moles in 8g of NaOH..."
        />
      </div>

      {error && <p className="ai-muted" style={{ color: 'var(--warning-700, #b45309)' }}>{error}</p>}

      {/* Actions */}
      <div className="ai-actions">
        <button
          className="ai-btn ai-btn-primary"
          onClick={generateMarkingScheme}
          disabled={loading}
        >
          {loading ? 'Generating...' : 'Generate Marking Scheme'}
        </button>

        <button className="ai-btn ai-btn-outline" onClick={loadExample}>
          Try Example
        </button>
      </div>
    </div>
  )
}

export default UploadCard
