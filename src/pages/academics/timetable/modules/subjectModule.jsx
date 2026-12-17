import SubjectTable from '../../../../components/academics/timetable/SubjectTable'
import CombinedBlockTool from '../../../../components/academics/timetable/CombinedBlockTool'
import { useToast } from '../../../../context/ToastContext'

export default function SubjectsModule() {
  const toast = useToast()
  return (
    <div>
      <SubjectTable />
      <CombinedBlockTool onCreate={(b) => toast.success(`Combined Block created: ${b.name}`)} />
    </div>
  )
}
