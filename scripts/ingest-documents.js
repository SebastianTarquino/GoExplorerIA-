import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ingestDocument } from '../server/services/rag.service.js';
import { prisma } from '../server/lib/prisma.js';

const DOCUMENTS_DIR = path.resolve('documents');

const MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
};

async function collectFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (MIME_BY_EXT[ext]) {
        files.push({
          fullPath,
          filename: entry.name,
          ext,
          category: path.basename(dir),
        });
      }
    }
  }
  return files;
}

async function main() {
  const files = await collectFiles(DOCUMENTS_DIR);
  console.log(`[ingest] Encontrados ${files.length} documento(s) en ${DOCUMENTS_DIR}`);

  for (const file of files) {
    const buffer = await fs.readFile(file.fullPath);
    const { document, duplicated } = await ingestDocument({
      filename: file.filename,
      mimeType: MIME_BY_EXT[file.ext],
      buffer,
      category: file.category,
      uploadedById: null,
    });
    console.log(
      `[ingest] ${file.filename} (${file.category}) -> ${
        duplicated ? 'ya indexado' : `indexado (${document.chunkCount} fragmentos)`
      }`,
    );
  }
}

main()
  .catch((err) => {
    console.error('[ingest] Error:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (prisma) await prisma.$disconnect();
  });
