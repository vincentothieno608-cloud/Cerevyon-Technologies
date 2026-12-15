import SubjectTable from '../../../../components/academics/timetable/SubjectTable';
import CombinedBlockTool from '../../../../components/academics/timetable/CombinedBlockTool';

export default function SubjectsModule() {
  return <div><SubjectTable /><CombinedBlockTool onCreate={(b) => alert(`Combined Block created: ${b.name}`)} /></div>;
}