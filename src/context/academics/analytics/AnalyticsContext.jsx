// src/context/academics/analytics/AnalyticsContext.jsx
// CEREVYON TECHNOLOGIES - Analytics Context
// FILE 20 in Analytics-Only list
// Holds: Grade, Pathway, Stream, Term, selected learner, filters
// Does NOT hold: School (File 22 SchoolContext) or Rubrics (File 21 RubricContext)
// Icons: none needed - context only
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const AnalyticsContext = createContext(null);

const STORAGE_KEY = 'cerevyon-analytics-filters-v1';
const LEARNER_KEY = 'cerevyon-analytics-learner-v1';

const DEFAULT_FILTERS = {
  grade: '10',
  stream: '10A',
  pathway: 'All', // 'All' | 'STEM' | 'Social Sciences' | 'Arts & Sports Science'
  term: 'Term 2 2026',
  assessmentType: 'CAT',
  subject: 'Biology',
  classLabel: 'Form 4 Science',
  pathwayFilter: 'All',
  academicYear: '2025 - 2026',
  // Result Entry filters (File 9) reuse the same object so pages stay in sync
  school: 'Greenwood High School', // display only - real school id lives in SchoolContext
};

const loadStored = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
};

export function AnalyticsProvider({ children }) {
  const [filters, setFiltersState] = useState(() => loadStored(STORAGE_KEY, DEFAULT_FILTERS));
  const [selectedLearner, setSelectedLearnerState] = useState(() => {
    try {
      const raw = localStorage.getItem(LEARNER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Persist filters
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(filters)); } catch {}
  }, [filters]);

  // Persist selected learner
  useEffect(() => {
    try {
      if (selectedLearner) localStorage.setItem(LEARNER_KEY, JSON.stringify(selectedLearner));
      else localStorage.removeItem(LEARNER_KEY);
    } catch {}
  }, [selectedLearner]);

  const setFilters = (next) => {
    // Accept object OR updater function
    setFiltersState((prev) => {
      const patch = typeof next === 'function' ? next(prev) : next;
      return { ...prev, ...patch };
    });
  };

  const setSelectedLearner = (learner) => {
    setSelectedLearnerState(learner || null);
  };

  const resetFilters = () => {
    setFiltersState(DEFAULT_FILTERS);
    setSelectedLearnerState(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEARNER_KEY);
    } catch {}
  };

  // Convenience setters - used by pages so they don't spread filters everywhere
  const setGrade = (grade) => setFilters({ grade });
  const setStream = (stream) => setFilters({ stream });
  const setPathway = (pathway) => setFilters({ pathway, pathwayFilter: pathway });
  const setTerm = (term) => setFilters({ term });

  const value = useMemo(() => ({
    filters,
    setFilters,
    resetFilters,
    // Convenience
    grade: filters.grade,
    stream: filters.stream,
    pathway: filters.pathway,
    term: filters.term,
    setGrade,
    setStream,
    setPathway,
    setTerm,
    // Selected learner
    selectedLearner,
    setSelectedLearner,
    clearSelectedLearner: () => setSelectedLearnerState(null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [filters, selectedLearner]);

  return (
    <AnalyticsContext.Provider value={value}>
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) {
    throw new Error('useAnalytics must be used inside <AnalyticsProvider>. Wrap Analytics pages in App.jsx.');
  }
  return ctx;
}

export default AnalyticsContext;