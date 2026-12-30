// Generate code hands the component's files out as one .zip: the system's unzip reads back the same names and text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { zipOf } from '../src/engine/zip.js';

test('a zip holds every file with its text', () => {
    const files = [{ name: 'Button.tsx', text: 'export const label = "Tombol ✓";\n'.repeat(500) }, { name: 'Button.css', text: '.button {}\n' }, { name: 'empty.ts', text: '' }];
    const dir = mkdtempSync(path.join(os.tmpdir(), 'midas-zip-'));
    try {
        const zip = path.join(dir, 'out.zip');
        writeFileSync(zip, zipOf(files));
        execFileSync('unzip', ['-q', zip, '-d', dir]); // fails on a bad CRC or a broken directory
        assert.deepEqual(files.map(f => readFileSync(path.join(dir, f.name), 'utf8')), files.map(f => f.text));
    } finally { rmSync(dir, { recursive: true, force: true }); }
});
