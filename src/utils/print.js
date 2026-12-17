// Print the current page with an explicit @page size.
//
// The app has two print targets with different paper sizes (timetables: A3
// landscape, report cards: A4 portrait) and both stylesheets are in one
// bundle, so a static @page rule would be decided by cascade order.
// Injecting the rule at the end of <head> right before printing guarantees
// it wins, then it is removed again.

export function printPage({ size = 'A4 portrait', margin = '10mm' } = {}) {
  const style = document.createElement('style')
  style.textContent = `@page { size: ${size}; margin: ${margin}; }`
  document.head.appendChild(style)
  const remove = () => style.remove()
  window.addEventListener('afterprint', remove, { once: true })
  try {
    window.print()
  } finally {
    remove()
  }
}
