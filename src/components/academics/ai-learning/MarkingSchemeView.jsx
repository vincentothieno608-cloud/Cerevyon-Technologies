// src/components/academics/ai-learning/MarkingSchemeView.jsx
// CEREVYON - Marking Scheme + Formulas + Methods - Tabs

import { useState } from 'react';
import { FiCheckCircle, FiAlertTriangle, FiBook, FiList, FiAward } from 'react-icons/fi';
import { useAILearning } from '../../../context/AILearningContext';

const MarkingSchemeView = () => {

  const { result } = useAILearning();
  const [tab, setTab] = useState('scheme');

  if (!result) {
    return (
      <div className="ai-card ai-empty">
        <FiBook className="ai-empty-icon" />
        <h3>No marking scheme yet</h3>
        <p>Upload a question or tap Try Example to see Marking Scheme, Formulas and Methods.</p>
      </div>
    );
  }

  return (
    <div className="ai-card">

      <div className="ai-result-head">
        <div>
          <span className="ai-pill">{result.subject} - {result.topic}</span>
          <h3>{result.question}</h3>
          <p className="ai-muted">Total: {result.totalMarks} marks</p>
        </div>
        <span className="ai-pill ai-pill-green">
          <FiAward /> {result.totalMarks} Marks
        </span>
      </div>

      {/* Tabs */}
      <div className="ai-tabs">
        <button className={tab === 'scheme' ? 'active' : ''} onClick={() => setTab('scheme')}>
          <FiCheckCircle /> Marking Scheme
        </button>
        <button className={tab === 'formulas' ? 'active' : ''} onClick={() => setTab('formulas')}>
          <FiBook /> Formulas
        </button>
        <button className={tab === 'methods' ? 'active' : ''} onClick={() => setTab('methods')}>
          <FiList /> Methods
        </button>
      </div>

      {/* Marking Scheme */}
      {tab === 'scheme' && (
        <div>
          <table className="ai-table">
            <thead>
              <tr>
                <th>Step</th>
                <th>Marks</th>
              </tr>
            </thead>
            <tbody>
              {result.markingScheme.map((row, i) => (
                <tr key={i}>
                  <td>{row.step}</td>
                  <td className="ai-center"><strong>{row.marks}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>

          <h4 className="ai-sub-title">
            <FiAlertTriangle /> Common Mistakes - Where Marks Are Lost
          </h4>
          <ul className="ai-list">
            {result.commonMistakes.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Formulas */}
      {tab === 'formulas' && (
        <div className="ai-formula-grid">
          {result.formulas.map((f, i) => (
            <div key={i} className="ai-formula-card">
              <strong>{f.formula}</strong>
              <p>{f.meaning}</p>
            </div>
          ))}
        </div>
      )}

      {/* Methods */}
      {tab === 'methods' && (
        <div>
          <ol className="ai-steps">
            {result.methods.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ol>

          <div className="ai-practice">
            <strong>Try this yourself:</strong>
            <p>{result.practiceQuestion}</p>
          </div>
        </div>
      )}

    </div>
  );
};

export default MarkingSchemeView;
