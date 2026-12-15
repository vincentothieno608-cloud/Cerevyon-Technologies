import { useTimetable } from '../../../context/academics/timetable/TimetableContext';
import TimetablesModule from './modules/TimetableModule';
import TimeSlotsModule from './modules/TimeSlotModule';
import SubjectsModule from './modules/subjectModule';
import ClassesModule from './modules/classesModule';
import TeachersModule from './modules/TeachersModule';
import ConstraintsModule from './modules/constraintsModule';
import StaffDutiesModule from './modules/staffDutiesModule';
import WeekendModule from './modules/weekendModule';
import ParentViewModule from './modules/parentViewModule';
import BrainMixModule from './modules/BrainMixModule';
import SellModule from './modules/sellModule';

export default function TimetablePage() {
  const { module } = useTimetable();

  if (module === 'Time Slots') return <TimeSlotsModule />;
  if (module === 'Subjects') return <SubjectsModule />;
  if (module === 'Classes') return <ClassesModule />;
  if (module === 'Teachers') return <TeachersModule />;
  if (module === 'Constraints') return <ConstraintsModule />;
  if (module === 'Staff Duties') return <StaffDutiesModule />;
  if (module === 'Weekend Timetable') return <WeekendModule />;
  if (module === 'Parent View') return <ParentViewModule />;
  if (module === 'Brain Mix Score') return <BrainMixModule />;
  if (module === 'Sell Cerevyon') return <SellModule />;

  return <TimetablesModule />;
}
