// src/components/academics/ai-learning/LearningPathCard.jsx
// CEREVYON - Learning Path Card
// By Subject + Topic ONLY - no learner marks from Analytics.

import { FiTarget, FiArrowRight } from 'react-icons/fi';

const LearningPathCard = ({ item }) => {
  return (
    <div className="ai-path-card">
      <div className="ai-path-top">
        <span className="ai-pill">{item.subject}</span>
        <span className={`ai-pill ${item.level === 'Weak' ? 'ai-pill-red' : item.level === 'Improving' ? 'ai-pill-yellow' : 'ai-pill-green'}`}>
          {item.level} - {item.score}%
        </span>
      </div>

      <h4><FiTarget /> {item.topic}</h4>

      <div className="ai-progress">
        <div className="ai-progress-fill" style={{ width: `${item.progress}%` }} />
      </div>
      <p className="ai-muted">{item.progress}% complete</p>

      <button className="ai-btn ai-btn-primary">
        {item.action} <FiArrowRight />
      </button>
    </div>
  );
};

export default LearningPathCard;
