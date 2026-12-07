import fs from 'node:fs';
import path from 'node:path';
import AdmZip from 'adm-zip';

const rootDir = process.cwd();
const outZip = path.join(rootDir, 'hostinger-deploy.zip');

const INCLUDE_ROOT_FILES = [
  'package.json',
  'package-lock.json',
  'next.config.ts',
  'tsconfig.json',
  'postcss.config.mjs',
  '.env.example',
  '.gitignore',
  '.dockerignore',
  'Dockerfile',
  'HOSTINGER_DEPLOY.md',
];

const INCLUDE_DIRS = ['src', 'public', 'scripts'];

const EXCLUDED_SEGMENTS = new Set(['node_modules', '.next', '.git', 'data', 'qa', 'samples', 'reference', 'calling-source']);

function shouldExclude(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  if (!normalized) return false;
  const base = path.posix.basename(normalized);
  if (base === '.env' || (base.startsWith('.env.') && base !== '.env.example')) return true;
  if (normalized === 'hostinger-deploy.zip') return true;
  if (normalized.endsWith('.db') || normalized.endsWith('.db-wal') || normalized.endsWith('.db-shm')) return true;
  if (normalized.endsWith('.log') || normalized.endsWith('.bak')) return true;
  const parts = normalized.split('/');
  return parts.some((p) => EXCLUDED_SEGMENTS.has(p));
}

function addDirectoryRecursive(zip, absDir, relBase) {
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = path.join(absDir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (shouldExclude(rel)) continue;
    if (entry.isDirectory()) {
      addDirectoryRecursive(zip, abs, rel);
    } else if (entry.isFile()) {
      const zipFolder = path.posix.dirname(rel);
      zip.addLocalFile(abs, zipFolder === '.' ? '' : zipFolder);
    }
  }
}

function main() {
  if (fs.existsSync(outZip)) {
    fs.unlinkSync(outZip);
  }
  const zip = new AdmZip();

  for (const f of INCLUDE_ROOT_FILES) {
    const abs = path.join(rootDir, f);
    if (fs.existsSync(abs) && !shouldExclude(f)) {
      zip.addLocalFile(abs, '');
    }
  }

  for (const d of INCLUDE_DIRS) {
    const abs = path.join(rootDir, d);
    if (fs.existsSync(abs)) {
      addDirectoryRecursive(zip, abs, d);
    }
  }

  zip.writeZip(outZip);
  const sizeKB = Math.round(fs.statSync(outZip).size / 1024);
  const entryCount = zip.getEntries().length;
  console.log(`Created ${outZip} (${entryCount} entries, ${sizeKB} KB)`);
}

main();
