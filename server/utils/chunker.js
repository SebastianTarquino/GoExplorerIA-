/**
 * Divide texto en fragmentos con solapamiento respetando saltos de párrafo o línea.
 * @param {string} text
 * @param {{ chunkSize?: number, overlap?: number }} options
 * @returns {string[]}
 */
export function chunkText(text, { chunkSize = 900, overlap = 150 } = {}) {
  const clean = (text || '').trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) return [clean];

  const chunks = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + chunkSize, clean.length);

    if (end < clean.length) {
      const breakSlice = clean.slice(start, end);
      const lastParagraph = breakSlice.lastIndexOf('\n\n');
      const lastLine = breakSlice.lastIndexOf('\n');
      const lastSpace = breakSlice.lastIndexOf(' ');

      if (lastParagraph > chunkSize * 0.5) {
        end = start + lastParagraph;
      } else if (lastLine > chunkSize * 0.5) {
        end = start + lastLine;
      } else if (lastSpace > chunkSize * 0.5) {
        end = start + lastSpace;
      }
    }

    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);

    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}
