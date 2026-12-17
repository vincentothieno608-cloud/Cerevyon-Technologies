// One-off: replace hardcoded hex colors with design tokens (src/styles/tokens.css).
// Idempotent — safe to re-run.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MAP = {
  // Brand greens
  '#052e16': 'var(--brand-950)',
  '#064e3b': 'var(--brand-950)',
  '#1a2e1a': 'var(--brand-ink)',
  '#25352a': 'var(--brand-ink)',
  '#14532d': 'var(--brand-900)',
  '#166534': 'var(--brand-800)',
  '#15803d': 'var(--brand-700)',
  '#167447': 'var(--brand-700)',
  '#1e7a45': 'var(--brand-700)',
  '#238b50': 'var(--brand-700)',
  '#16a34a': 'var(--brand-600)',
  '#22c55e': 'var(--brand-500)',
  '#4ade80': 'var(--brand-400)',
  '#86efac': 'var(--brand-300)',
  '#a7f3d0': 'var(--brand-200)',
  '#bbf7d0': 'var(--brand-200)',
  '#d1fae5': 'var(--brand-100)',
  '#dcfce7': 'var(--brand-50)',
  '#f0fdf4': 'var(--brand-25)',
  '#f1faf3': 'var(--brand-25)',
  '#f8fff9': 'var(--brand-25)',
  '#f0faf3': 'var(--brand-25)',
  '#eef6f0': 'var(--brand-25)',
  '#f2f8f4': 'var(--brand-25)',
  '#edf4ef': 'var(--brand-25)',
  '#edf1ed': 'var(--brand-25)',
  '#e8f8ee': 'var(--brand-25)',
  '#e6f5ec': 'var(--brand-25)',
  '#e5f3e9': 'var(--brand-25)',
  '#f8fdf9': 'var(--brand-25)',
  // Muted sage greens (consolidated)
  '#4d7c5f': 'var(--brand-muted)',
  '#52705e': 'var(--brand-muted)',
  '#52665a': 'var(--brand-muted)',
  '#6b8a75': 'var(--brand-muted)',
  '#718078': 'var(--brand-muted)',
  '#64746a': 'var(--brand-muted)',
  '#53645a': 'var(--brand-muted)',
  '#66756a': 'var(--brand-muted)',
  '#718077': 'var(--brand-muted)',
  '#7b8d82': 'var(--brand-muted)',
  '#3f5146': 'var(--brand-muted)',
  '#486b54': 'var(--brand-muted)',
  // Greenish borders (consolidated)
  '#d7ebdd': 'var(--brand-border)',
  '#b8c9bc': 'var(--brand-border)',
  '#d5e4d8': 'var(--brand-border)',
  '#bfe7cd': 'var(--brand-border)',
  '#bfe8cd': 'var(--brand-border)',
  '#d9f0df': 'var(--brand-border)',
  '#d1f0dc': 'var(--brand-border)',
  '#d1e7d6': 'var(--brand-border)',
  '#dfeee4': 'var(--brand-border)',
  // Neutrals
  '#e5e7eb': 'var(--gray-200)',
  '#d1d5db': 'var(--gray-300)',
  '#9ca3af': 'var(--gray-400)',
  '#6b7280': 'var(--gray-500)',
  '#4b5563': 'var(--gray-600)',
  '#374151': 'var(--gray-700)',
  '#e2e8f0': 'var(--slate-200)',
  '#94a3b8': 'var(--slate-400)',
  '#64748b': 'var(--slate-500)',
  // Warning
  '#fef9c3': 'var(--warning-bg)',
  '#fef3c7': 'var(--warning-bg)',
  '#fde68a': 'var(--warning-border)',
  '#854d0e': 'var(--warning-text)',
  '#92400e': 'var(--warning-text)',
  '#f59e0b': 'var(--warning-strong)',
  '#facc15': 'var(--warning-strong)',
  // Danger
  '#fef2f2': 'var(--danger-bg-soft)',
  '#fee2e2': 'var(--danger-bg)',
  '#fecaca': 'var(--danger-border)',
  '#991b1b': 'var(--danger-text)',
  '#b91c1c': 'var(--danger-text)',
  '#b42318': 'var(--danger-text)',
  '#dc2626': 'var(--danger-accent)',
  '#ef4444': 'var(--danger-accent)',
  // Info
  '#dbeafe': 'var(--info-bg)',
  '#2563eb': 'var(--info-accent)',
  '#1e40af': 'var(--info-text)',
};

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(css|jsx)$/.test(p) && !p.endsWith('tokens.css')) yield p;
  }
}

let totalReplacements = 0;
for (const file of walk('src')) {
  let content = readFileSync(file, 'utf8');
  let changed = false;
  for (const [hex, token] of Object.entries(MAP)) {
    // case-insensitive, not followed by another hex char
    const re = new RegExp(hex.replace('#', '#') + '(?![0-9a-fA-F])', 'gi');
    const next = content.replace(re, token);
    if (next !== content) {
      totalReplacements += (content.match(re) || []).length;
      content = next;
      changed = true;
    }
  }
  if (changed) writeFileSync(file, content);
}

console.log(`Replacements made: ${totalReplacements}`);

// Report what hex colors remain
const remaining = {};
for (const file of walk('src')) {
  const content = readFileSync(file, 'utf8');
  for (const m of content.matchAll(/#[0-9a-fA-F]{3,8}(?![0-9a-fA-F])/g)) {
    const hex = m[0].toLowerCase();
    remaining[hex] = (remaining[hex] || 0) + 1;
  }
}
const sorted = Object.entries(remaining).sort((a, b) => b[1] - a[1]);
console.log('Remaining hex colors:');
for (const [hex, count] of sorted) console.log(`  ${count.toString().padStart(4)}  ${hex}`);