import { createContext, useContext, useState } from 'react'
const Ctx = createContext(null)
export function TimetableProvider({ children }) {
  const [school] = useState({ name: '', code: '' })
  const [term] = useState('Term 1 - 2026')
  const [week] = useState(6)
  const [activeTimetable, setActiveTimetable] = useState(null)
  const [view, setView] = useState('Master')
  const [module, setModule] = useState('Timetables')
  const [showTimetableManager, setShowTimetableManager] = useState(false)
  return (
    <Ctx.Provider
      value={{
        school,
        term,
        week,
        activeTimetable,
        setActiveTimetable,
        view,
        setView,
        module,
        setModule,
        showTimetableManager,
        setShowTimetableManager,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
export const useTimetable = () => useContext(Ctx)
