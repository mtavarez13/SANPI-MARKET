export const MAX_SETTLEMENT_RECEIPT_CHARS = 500_000;

export function isValidSettlementReceiptDataUrl(value: unknown): value is string {
  return typeof value === 'string' && value.length > 100 && value.length <= MAX_SETTLEMENT_RECEIPT_CHARS &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

/** Shrink a photographed payment receipt before storing one private copy per settlement. */
export async function prepareSettlementReceipt(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Selecciona una imagen JPG, PNG o WebP de hasta 10 MB.');
  }
  const source = URL.createObjectURL(file);
  let bitmap: ImageBitmap | null = null;
  try {
    const image = new Image();
    const loaded = new Promise<HTMLImageElement>((resolve, reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('No se pudo leer la foto.'));
    });
    image.src = source;
    let drawable: CanvasImageSource;
    let width: number;
    let height: number;
    try {
      await loaded;
      drawable = image;
      width = image.naturalWidth;
      height = image.naturalHeight;
    } catch {
      try {
        if (typeof createImageBitmap !== 'function') throw new Error('Decodificador no disponible.');
        bitmap = await createImageBitmap(file);
        drawable = bitmap;
        width = bitmap.width;
        height = bitmap.height;
      } catch {
        throw new Error('No se pudo leer esta imagen. Guárdala como JPG o PNG e inténtalo de nuevo.');
      }
    }
    if (!width || !height) throw new Error('La imagen está vacía. Selecciona otra foto del comprobante.');
    let scale = Math.min(1, 1400 / Math.max(width, height));
    for (const quality of [0.82, 0.68, 0.55, 0.42]) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No se pudo preparar el comprobante.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(drawable, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (isValidSettlementReceiptDataUrl(dataUrl)) return dataUrl;
      scale *= 0.8;
    }
    throw new Error('La imagen es demasiado grande. Prueba con una foto de menor resolución.');
  } finally {
    bitmap?.close();
    URL.revokeObjectURL(source);
  }
}
