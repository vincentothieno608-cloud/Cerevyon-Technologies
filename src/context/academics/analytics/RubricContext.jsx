// src/context/academics/analytics/RubricContext.jsx
// CEREVYON TECHNOLOGIES - Rubric Context
// FILE 21 in Analytics-Only list
// Holds: Default rubrics (LOCKED) + Admin Custom rubrics + active set
// Does NOT hold: Filters (File 20) or School (File 22)
// Icons: none needed - context only
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Default CBE - LOCKED. Single source: src/utils/cbe.js if you have it,
// otherwise this fallback keeps the app working. Must match File 11 exactly.
export const DEFAULT_RUBRICS = [
  { code: 'EE1', label: 'Exceeding Expectations 1', min: 90, max: 100, points: 8, al: 1 },
  { code: 'EE2', label: 'Exceeding Expectations 2', min: 75, max: 89, points: 7, al: 2 },
  { code: 'ME1', label: 'Meeting Expectations 1', min: 58, max: 74, points: 6, al: 3 },
  { code: 'ME2', label: 'Meeting Expectations 2', min: 41, max: 57, points: 5, al: 4 },
  { code: 'AE1', label: 'Approaching Expectations 1', min: 31, max: 40, points: 4, al: 5 },
  { code: 'AE2', label: 'Approaching Expectations 2', min: 21, max: 30, points: 3, al: 6 },
  { code: 'BE1', label: 'Below Expectations 1', min: 11, max: 20, points: 2, al: 7 },
  { code: 'BE2', label: 'Below Expectations 2', min: 0, max: 10, points: 1, al: 8 },
];

export const DEFAULT_NON_EXAMINED = [
  { code: 'EE', label: 'Exceeding Expectations' },
  { code: 'ME', label: 'Meeting Expectations' },
  { code: 'AE', label: 'Approaching Expectations' },
  { code: 'BE', label: 'Below Expectations' },
];

const RubricContext = createContext(null);

const CUSTOM_KEY = 'cerevyon-custom-rubrics-v1';
const ACTIVE_KEY = 'cerevyon-active-rubric-set-v1';

const loadCustom = () => {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

export function RubricProvider({ children }) {
  const [customRubrics, setCustomRubrics] = useState(loadCustom);
  const [activeRubricSet, setActiveRubricSetState] = useState(() => {
    try { return localStorage.getItem(ACTIVE_KEY) || 'default'; } catch { return 'default'; }
  });

  useEffect(() => {
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(customRubrics)); } catch {}
  }, [customRubrics]);

  useEffect(() => {
    try { localStorage.setItem(ACTIVE_KEY, activeRubricSet); } catch {}
  }, [activeRubricSet]);

  const setActiveRubricSet = (set) => {
    // Only allow 'custom' if at least one custom rubric exists
    if (set === 'custom' && customRubrics.length === 0) return;
    setActiveRubricSetState(set);
  };

  const addCustomRubric = (rubric) => {
    setCustomRubrics((prev) => {
      if (prev.find((r) => r.id === rubric.id)) return prev;
      return [...prev, { ...rubric, isCustom: true }];
    });
  };

  const updateCustomRubric = (rubric) => {
    setCustomRubrics((prev) => prev.map((r) => (r.id === rubric.id ? { ...r, ...rubric } : r)));
  };

  const deleteCustomRubric = (id) => {
    setCustomRubrics((prev) => {
      const next = prev.filter((r) => r.id !== id);
      // If we deleted the last custom rubric, fall back to default
      if (next.length === 0) setActiveRubricSetState('default');
      return next;
    });
  };

  const resetToDefault = () => {
    // Clears custom rubrics ONLY. Default CBE is never touched.
    setCustomRubrics([]);
    setActiveRubricSetState('default');
    try {
      localStorage.removeItem(CUSTOM_KEY);
      localStorage.setItem(ACTIVE_KEY, 'default');
    } catch {}
  };

  // Active rubric list - what Result Entry / Report Card should use
  const activeRubrics = useMemo(() => {
    if (activeRubricSet === 'custom' && customRubrics.length > 0) {
      // Custom sorted by max desc (highest first), like File 12 list
      return [...customRubrics].sort((a, b) => Number(b.max) - Number(a.max));
    }
    return DEFAULT_RUBRICS;
  }, [activeRubricSet, customRubrics]);

  // Get rubric for a marks % using ACTIVE set
  // Returns { code, label, points, al } or null if no match
  const getRubricForMarks = (marks) => {
    if (marks === '' || marks === null || marks === undefined) return null;
    const m = Number(marks);
    if (Number.isNaN(m)) return null;
    const match = activeRubrics.find((r) => m >= Number(r.min) && m <= Number(r.max));
    if (!match) return null;
    // Custom rubrics may not have AL - derive AL from points: AL = 9 - points (8->1, 7->2, ... 1->8)
    return {
      ...match,
      al: match.al ?? Math.max(1, 9 - Number(match.points || 1)),
    };
  };

  // Get rubric for Non-Examined Areas - always 4-level, never custom
  const getNonExaminedRubric = (code) =>
    DEFAULT_NON_EXAMINED.find((r) => r.code === code) || null;

  const value = useMemo(() => ({
    // Locked default
    defaultRubrics: DEFAULT_RUBRICS,
    nonExaminedRubrics: DEFAULT_NON_EXAMINED,
    // Custom
    customRubrics,
    addCustomRubric,
    updateCustomRubric,
    deleteCustomRubric,
    resetToDefault,
    // Active set
    activeRubricSet,
    setActiveRubricSet,
    activeRubrics,
    isDefaultActive: activeRubricSet === 'default',
    isCustomActive: activeRubricSet === 'custom',
    // Helpers
    getRubricForMarks,
    getNonExaminedRubric,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [customRubrics, activeRubricSet, activeRubrics]);

  return (
    <RubricContext.Provider value={value}>
      {children}
    </RubricContext.Provider>
  );
}

export function useRubric() {
  const ctx = useContext(RubricContext);
  if (!ctx) {
    throw new Error('useRubric must be used inside <RubricProvider>. Wrap Analytics pages in App.jsx.');
  }
  return ctx;
}

export default RubricContext;