// Zero-dependency UI & hygiene audit CLI (mirrors Bleed's `tools/ui-audit`).
// Checks: <img> without alt, .bleed format leaks (Midas must stay .midas), and missing SW registration.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, 'apps', 'studio', 'src');
const issues = [];

function walk(dir) {
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        const st = statSync(full);
        if (st.isDirectory()) walk(full);
        else if (/\.(js|jsx|css)$/.test(entry)) checkFile(full);
    }
}

function checkFile(path) {
    const rel = path.slice(ROOT.length + 1).replace(/\\/g, '/');
    const text = readFileSync(path, 'utf8');
    // Guard: ensure Midas keeps .midas format (never .bleed extension in UI code).
    if (/(?<!not )\.bleed\b/.test(text) && !rel.includes('tahapCModals')) {
        issues.push(`[format-leak] ${rel}: unexpected ".bleed" reference`);
    }
    // Check JSX/HTML <img ...> tags without alt=.
    const imgRe = /<img\b[^>]*>/g;
    let m;
    while ((m = imgRe.exec(text))) {
        if (!/\balt\s*=/.test(m[0])) {
            issues.push(`[img-no-alt] ${rel}: <img> missing alt attribute`);
        }
    }
}

walk(SRC_DIR);
const mainJsx = readFileSync(join(SRC_DIR, 'main.jsx'), 'utf8');
if (!mainJsx.includes("'/sw.js'")) {
    issues.push('[sw-missing] apps/studio/src/main.jsx: offline Service Worker registration missing');
}

if (issues.length) {
    console.error(`ui-audit found ${issues.length} issue(s):`);
    for (const i of issues) console.error('  ' + i);
    process.exit(1);
}
console.log('ui-audit OK: 0 issues found.');
