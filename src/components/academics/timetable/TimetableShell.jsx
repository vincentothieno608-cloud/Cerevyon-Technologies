import '../../../assets/academics/timetable/timetable.css';
import TimetableHeader from './TimetableHeader';
import TimetableSidebar from './TimetableSidebar';
import TimetablePage from '../../../pages/academics/timetable/TimetablePage';
import { TimetableProvider } from '../../../context/academics/timetable/TimetableContext';

export default function TimetableShell() {
  return (
    <TimetableProvider>
      <div className="tt-app">
        <TimetableHeader />
        <div className="tt-layout">
          <TimetableSidebar />
          <main className="tt-main">
            <TimetablePage />
            <footer className="tt-footer">
              <span>Cerevyon Timetables · Term 1 / 2026 · CBE ONLY • Grades 10–12</span>
              <span>Storage limit: 1,000 records across the app · 16 KiB per record</span>
            </footer>
          </main>
        </div>
      </div>
    </TimetableProvider>
  );
}