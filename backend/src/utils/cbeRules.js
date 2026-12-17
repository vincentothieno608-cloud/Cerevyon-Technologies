// CBE ONLY - Grade 10-12
const CORE = ['ENG', 'KIS', 'MAT', 'CSL']
const PATHWAY_ELECTIVES = {
  STEM: ['BIO', 'CHE', 'PHY'],
  'Social Sciences': ['HIS', 'GEO', 'BUS'],
  'Arts & Sports': ['ART', 'MUS', 'PE'],
}
const NON_EXAMINED = ['PE', 'Life Skills', 'Pastoral']
const LESSONS_PER_WEEK = 40
const LESSONS_PER_DAY = 8
const DOUBLE_ALLOWED = (subject, pathway) => {
  if (['BIO', 'CHE', 'PHY'].includes(subject)) return true
  if (pathway === 'Arts & Sports' && ['ART', 'MUS'].includes(subject)) return true
  return false
}
const isValidGrade = (g) => ['Grade 10', 'Grade 11', 'Grade 12'].includes(g)
module.exports = {
  CORE,
  PATHWAY_ELECTIVES,
  NON_EXAMINED,
  LESSONS_PER_WEEK,
  LESSONS_PER_DAY,
  DOUBLE_ALLOWED,
  isValidGrade,
}
