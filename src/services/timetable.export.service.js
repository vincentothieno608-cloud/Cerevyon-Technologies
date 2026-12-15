export function exportToCSV(rows, filename = 'cerevyon-timetable.csv') {
  if (!rows.length) throw new Error('Cannot export an empty timetable.');
  const columns = Object.keys(rows[0]);
  const cell = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const head = columns.map(cell).join(',');
  const body = rows.map(row => columns.map(column => cell(row[column])).join(',')).join('\n');
  const blob = new Blob([head + '\n' + body], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
}