// src/components/academics/ai-learning/QuizCard.jsx
// CEREVYON - Practice Quiz Card

import { useState } from 'react';
import { FiClock, FiCheckCircle, FiXCircle } from 'react-icons/fi';

const QuizCard = ({ quiz }) => {

  const [selected, setSelected] = useState(null);

  return (
    <div className="ai-card">

      <div className="ai-card-title">
        {quiz.subject} Quiz
        <span className="ai-muted"><FiClock /> 10:00</span>
      </div>

      <p><strong>{quiz.question}</strong></p>

      <div className="ai-options">
        {quiz.options.map((opt, i) => {

          const isCorrect = selected === i && i === quiz.answer;
          const isWrong = selected === i && i !== quiz.answer;

          return (
            <button
              key={i}
              className={`ai-option ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
              onClick={() => setSelected(i)}
            >
              {opt}
              {isCorrect && <FiCheckCircle />}
              {isWrong && <FiXCircle />}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <p className="ai-muted">
          {selected === quiz.answer
            ? 'Correct! Well done.'
            : 'Not quite. Try again - check the formula.'}
        </p>
      )}

    </div>
  );
};

export default QuizCard;
