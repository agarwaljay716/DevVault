import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const headers = { 'User-Agent': 'DevVault-open-pdf-catalog' };
const treeUrl = 'https://api.github.com/repos/EbookFoundation/free-programming-books/git/trees/main?recursive=1';
const tree = await fetch(treeUrl, { headers }).then((response) => response.json());
const markdownFiles = tree.tree.filter((entry) => entry.path.endsWith('.md'));
const links = new Set();

for (const file of markdownFiles) {
  const response = await fetch(`https://raw.githubusercontent.com/EbookFoundation/free-programming-books/main/${file.path}`, { headers });
  if (!response.ok) continue;
  const body = await response.text();
  for (const match of body.matchAll(/https?:[^\s)<>]+\.pdf(?:\?[^\s)<>]*)?/gi)) {
    const url = match[0].replace(/[),.;]+$/, '');
    if (url.startsWith('https://')) links.add(url);
  }
}

const pdfs = [...links].slice(0, 500);
if (pdfs.length < 500) throw new Error(`Only found ${pdfs.length} HTTPS PDF links`);

function titleFromUrl(url, index) {
  try {
    const pathname = new URL(url).pathname;
    const filename = decodeURIComponent(pathname.split('/').pop() || '').replace(/\.pdf$/i, '');
    const title = filename.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    return title ? `${title.charAt(0).toUpperCase()}${title.slice(1)}` : `Open Programming PDF ${index + 1}`;
  } catch {
    return `Open Programming PDF ${index + 1}`;
  }
}

const records = pdfs.map((url, index) => ({
  id: `open-pdf-${String(index + 1).padStart(3, '0')}`,
  title: titleFromUrl(url, index),
  subtitle: 'Open programming and computer-science PDF indexed by the Ebook Foundation.',
  description: 'A publicly linked PDF from the Ebook Foundation free programming books index. Open the original source to read it and verify the publisher’s current access and licence terms.',
  category: 'handbook',
  language: 'Multi-Language',
  languages: ['Multi-Language'],
  level: 'All Levels',
  format: 'Open PDF · External source',
  url,
  badge: 'OPEN PDF',
  metric: 'External PDF',
  tags: ['Books', 'PDF', 'Open Resource', 'Programming'],
  highlights: ['Opens the original external source', 'Indexed from a public free-books catalogue', 'Verify access and licence terms at the source'],
  featured: index < 12,
  accentBg: 'bg-[#F3F4F6]',
  accentText: 'text-[#2A2F36]',
  author: 'See source',
  publisher: 'Ebook Foundation index',
  license: 'Verify at source',
  downloadable: false,
}));

const output = `import { DevResource } from '../types/devvault';\n\n// Snapshot generated from the Ebook Foundation free programming books index.\n// These records link to external PDFs; DevVault does not re-host or redistribute them.\nexport const OPEN_PDF_BOOKS: DevResource[] = ${JSON.stringify(records, null, 2)};\n`;
const outputPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/openPdfBooks.ts');
fs.writeFileSync(outputPath, output);
console.log(`Generated ${records.length} open PDF records at ${outputPath}`);
