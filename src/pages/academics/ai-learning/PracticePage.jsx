// src/pages/academics/ai-learning/PracticePage.jsx
// CEREVYON - Practice Page

import { useState } from 'react';
import { AILearningProvider } from '../../../context/AILearningContext';
import QuizCard from '../../../components/academics/ai-learning/QuizCard';
import { MOCK_QUIZ } from '../../../data/aiLearningMockData';
import '../../../styles/ai-learning.css';

const PracticePage = () => {

  const [level, setLevel] = useState('Medium');

  return (
    <AILearningProvider>
      <div className="ai-page">

        <header className="ai-header">
          <div>
            <p className="ai-breadcrumb">ACADEMICS &gt; AI LEARNING &gt; PRACTICE</p>
            <h1>Practice Zone</h1>
            <p>Practice by subject and difficulty. AI picks questions from your weak topics.</p>
          </div>
        </header>

        <div className="ai-difficulty">
          {['Easy', 'Medium', 'Hard'].map((d) => (
            <button
              key={d}
              className={level === d ? 'active' : ''}
              onClick={() => setLevel(d)}
            >
              {d}
            </button>
          ))}
        </div>

        <p className="ai-muted">Showing: {level} level</p>

        <div className="ai-main-grid">
          {MOCK_QUIZ.map((q) => (
            <QuizCard key={q.id} quiz={q} />
          ))}
        </div>

        <footer className="ai-footer">Powered by CEREVYON TECHNOLOGIES</footer>
      </div>
    </AILearningProvider>
  );
};

export default PracticePage;
