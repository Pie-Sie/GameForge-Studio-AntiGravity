import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

interface MdFileInfo {
  path: string;
  title: string | null;
  links: Array<{ raw: string; target: string; exists: boolean }>;
}

interface InventoryReport {
  generatedAt: string;
  root: string;
  totalFiles: number;
  files: MdFileInfo[];
  duplicatesByTitle: Array<{ title: string; files: string[] }>;
  orphanCandidates: string[];
  brokenLinks: Array<{ from: string; target: string; raw: string }>;
}

function walk(dir: string, acc: string[] = []): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      // Skip node_modules, .git, dist, build
      if (/node_modules|\.git|dist|build/.test(p)) continue;
      walk(p, acc);
    } else if (e.isFile() && e.name.toLowerCase().endsWith('.md')) {
      acc.push(p);
    }
  }
  return acc;
}

function readTitle(filePath: string): string | null {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/);
    for (const line of lines) {
      const m = /^#\s+(.+)/.exec(line.trim());
      if (m) return m[1].trim();
    }
    return null;
  } catch {
    return null;
  }
}

const mdLinkRegex = /\[[^\]]*\]\(([^)]+)\)/g; // captures target inside ()

function extractLinks(filePath: string): Array<{ raw: string; target: string; exists: boolean }> {
  const content = fs.readFileSync(filePath, 'utf8');
  const links: Array<{ raw: string; target: string; exists: boolean }> = [];
  let m: RegExpExecArray | null;
  while ((m = mdLinkRegex.exec(content)) !== null) {
    const rawTarget = m[1].trim();
    // Ignore URLs with schemes (http, https, mailto)
    if (/^[a-zA-Z]+:/.test(rawTarget)) {
      links.push({ raw: m[0], target: rawTarget, exists: true });
      continue;
    }
    // Remove anchors
    const [noHash] = rawTarget.split('#');
    const resolved = path.resolve(path.dirname(filePath), noHash);
    let exists = true;
    try {
      // If target is a folder, treat as non-md link → mark exists true
      if (noHash && !path.extname(noHash)) {
        exists = fs.existsSync(resolved) || fs.existsSync(`${resolved}.md`);
      } else {
        exists = fs.existsSync(resolved);
      }
    } catch {
      exists = false;
    }
    links.push({ raw: m[0], target: rawTarget, exists });
  }
  return links;
}

function normalizeTitle(t: string | null): string | null {
  if (!t) return null;
  return t.trim().toLowerCase().replace(/\s+/g, ' ');
}

function main() {
  const allMd = walk(repoRoot);

  const files: MdFileInfo[] = allMd.map((p) => {
    const t = readTitle(p);
    const links = extractLinks(p);
    return { path: path.relative(repoRoot, p).replace(/\\/g, '/'), title: t, links };
  });

  // Build backlinks
  const backlinks = new Map<string, Set<string>>();
  for (const f of files) {
    for (const l of f.links) {
      const [noHash] = l.target.split('#');
      if (/^[a-zA-Z]+:/.test(noHash)) continue; // skip external
      // Resolve rel target to repo-relative to match files[].path
      const absFrom = path.resolve(repoRoot, f.path);
      const absTarget = path.resolve(path.dirname(absFrom), noHash);
      let targetRel = path.relative(repoRoot, absTarget).replace(/\\/g, '/');
      if (!path.extname(targetRel)) targetRel = `${targetRel}.md`;
      if (!backlinks.has(targetRel)) backlinks.set(targetRel, new Set());
      backlinks.get(targetRel)!.add(f.path);
    }
  }

  // Duplicates by normalized title
  const byTitle = new Map<string, string[]>();
  for (const f of files) {
    const nt = normalizeTitle(f.title);
    if (!nt) continue;
    if (!byTitle.has(nt)) byTitle.set(nt, []);
    byTitle.get(nt)!.push(f.path);
  }
  const duplicatesByTitle = Array.from(byTitle.entries())
    .filter(([, arr]) => arr.length > 1)
    .map(([title, arr]) => ({ title, files: arr.sort() }));

  // Orphan candidates (no backlinks), only for docs/ (excluding archive)
  const orphanCandidates = files
    .filter((f) => f.path.startsWith('docs/') && !f.path.includes('/archive/'))
    .filter((f) => (backlinks.get(f.path)?.size ?? 0) === 0)
    .map((f) => f.path)
    .sort();

  // Broken links
  const brokenLinks: Array<{ from: string; target: string; raw: string }> = [];
  for (const f of files) {
    for (const l of f.links) {
      if (/^[a-zA-Z]+:/.test(l.target)) continue;
      const [noHash] = l.target.split('#');
      const absFrom = path.resolve(repoRoot, f.path);
      const absTarget = path.resolve(path.dirname(absFrom), noHash);
      let targetRel = path.relative(repoRoot, absTarget).replace(/\\/g, '/');
      if (!path.extname(targetRel) && !targetRel.endsWith('.md')) targetRel = `${targetRel}.md`;
      const exists = fs.existsSync(path.resolve(repoRoot, targetRel));
      if (!exists) brokenLinks.push({ from: f.path, target: targetRel, raw: l.raw });
    }
  }

  const report: InventoryReport = {
    generatedAt: new Date().toISOString(),
    root: repoRoot,
    totalFiles: files.length,
    files,
    duplicatesByTitle,
    orphanCandidates,
    brokenLinks,
  };

  const outDir = path.join(repoRoot, 'docs', 'reports');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'md-inventory.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
  console.log('✅ Markdown Inventory generated at:', path.relative(repoRoot, outPath));
  console.log(`   Files: ${files.length}`);
  console.log(`   Duplicates by title: ${duplicatesByTitle.length}`);
  console.log(`   Orphan candidates: ${orphanCandidates.length}`);
  console.log(`   Broken links (re-evaluated): ${brokenLinks.length}`);
}

main();
