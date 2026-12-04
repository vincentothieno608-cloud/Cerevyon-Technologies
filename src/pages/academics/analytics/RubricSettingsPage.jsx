// src/pages/academics/analytics/RubricSettingsPage.jsx
// CEREVYON TECHNOLOGIES - Rubric Settings Page
// FILE 19 in Analytics-Only list
// Default CBE (locked) + Admin Custom Rubrics (separate)
// Icons: react-icons ONLY - no emojis
import { useState } from 'react';
import { FaCog, FaLock, FaCheckCircle, FaInfoCircle } from 'react-icons/fa';
import RubricSettingsTable, { DEFAULT_RUBRICS } from '../../../components/academics/analytics/RubricSettingsTable';
import CustomRubricForm from '../../../components/academics/analytics/CustomRubricForm';
import { useRubric } from '../../../context/academics/analytics/RubricContext';
import { useSchool } from '../../../context/academics/analytics/SchoolContext';

export default function RubricSettingsPage() {
  const { currentSchool } = useSchool();
  const {
    customRubrics, addCustomRubric, updateCustomRubric, deleteCustomRubric,
    activeRubricSet, setActiveRubricSet,
  } = useRubric();

  const [savedMsg, setSavedMsg] = useState('');

  const handleSaveCustom = (rubric) => {
    const exists = customRubrics.find((r) => r.id === rubric.id);
    if (exists) updateCustomRubric(rubric);
    else addCustomRubric(rubric);
    setSavedMsg(`Custom rubric "${rubric.code}" saved. Default CBE not affected.`);
  };

  const handleDeleteCustom = (id) => {
    deleteCustomRubric(id);
    setSavedMsg('Custom rubric deleted. Default CBE not affected.');
  };

  const handleSetActiveCustom = (id) => {
    // Mark this one active, others inactive, set set to 'custom'
    customRubrics.forEach((r) => {
      if (r.id === id && !r.isActive) updateCustomRubric({ ...r, isActive: true });
      if (r.id !== id && r.isActive) updateCustomRubric({ ...r, isActive: false });
    });
    setActiveRubricSet('custom');
    setSavedMsg('Custom rubric set is now active. Default CBE is still available to fall back to.');
  };

  return (
    <div className="page rubric-settings-page">
      <div className="page-header">
        <div className="header-left">
          <span className="header-icon"><FaCog /></span>
          <div>
            <h1>Rubric Settings</h1>
            <p>{currentSchool?.name || 'Greenwood High School'} • Default CBE (locked) + Admin Custom</p>
          </div>
        </div>
        <div className="header-right">
          <span className="active-set-pill">
            Active Set: <strong>{activeRubricSet === 'default' ? 'Default CBE' : 'Custom'}</strong>
          </span>
        </div>
      </div>

      <div className="card rubric-explainer">
        <FaInfoCircle />
        <div>
          <strong>How Rubrics Work in CEREVYON</strong>
          <p>
            <FaLock /> <strong>Default CBE (EE1-BE2)</strong> is locked — it is the official base for every learner.
            Admin custom rubrics are <strong>separate</strong> and apply <strong>below / above</strong> the default.
            They never replace the default. You can switch back to Default CBE at any time.
          </p>
          <p>
            Marks (%) → Rubric Code → Points → AL. Mean Score = midpoint % of rubric.
            Mean AL = Total AL ÷ 7 (Rows 1-7 only).
          </p>
        </div>
      </div>

      {savedMsg && (
        <div className="alert alert-success"><FaCheckCircle /> {savedMsg}</div>
      )}

      {/* ACTIVE SET SWITCH */}
      <div className="card active-set-card">
        <span>Which rubric set should Result Entry / Report Card use?</span>
        <div className="toggle large">
          <button
            className={activeRubricSet === 'default' ? 'active' : ''}
            onClick={() => { setActiveRubricSet('default'); setSavedMsg('Switched to Default CBE.'); }}
          >
            <FaLock /> Default CBE — Locked
          </button>
          <button
            className={activeRubricSet === 'custom' ? 'active' : ''}
            onClick={() => { setActiveRubricSet('custom'); setSavedMsg('Switched to Custom Rubrics. Default CBE still available.'); }}
            disabled={customRubrics.length === 0}
          >
            Custom Rubrics ({customRubrics.length})
          </button>
        </div>
        {customRubrics.length === 0 && (
          <small>Add a custom rubric below to enable the Custom set.</small>
        )}
      </div>

      {/* FILE 11 - Default, locked */}
      <div className="card">
        <RubricSettingsTable
          rubrics={DEFAULT_RUBRICS}
          activeRubricSet={activeRubricSet}
          onUseDefault={() => { setActiveRubricSet('default'); setSavedMsg('Switched to Default CBE.'); }}
          showNonExamined
        />
      </div>

      {/* FILE 12 - Custom form + list */}
      <div className="card">
        <CustomRubricForm
          customRubrics={customRubrics}
          onSave={handleSaveCustom}
          onDelete={handleDeleteCustom}
          onSetActive={handleSetActiveCustom}
          activeRubricSet={activeRubricSet}
        />
      </div>

      <p className="page-note">
        School: {currentSchool?.name || 'Greenwood High School'} ({currentSchool?.code || 'GHS'}).
        Rubric settings are per school — each school&apos;s records remain isolated.
      </p>
    </div>
  );
}