const MAX_DIRECT_BYTES = 1.5 * 1024 * 1024;
const MAX_ALLOWED_BYTES = 4 * 1024 * 1024;

/**
 * Reduce imágenes grandes en el navegador antes de subirlas para respetar
 * el límite de cuerpo de Vercel (4.5 MB). Si falla, devuelve el archivo original.
 */
export async function prepareImageForUpload(file) {
  if (!file) return null;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Formato no permitido. Usa JPG, PNG o WebP.');
  }
  if (file.size <= MAX_DIRECT_BYTES) return file;

  const bitmap = await createImageBitmap(file);
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.82),
  );
  if (!blob) return file;

  if (blob.size > MAX_ALLOWED_BYTES) {
    throw new Error('La imagen sigue superando los 4 MB incluso tras comprimirla.');
  }

  return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
}
