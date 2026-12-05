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
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    let scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
    for (const quality of [0.82, 0.68, 0.55, 0.42]) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No se pudo preparar el comprobante.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (isValidSettlementReceiptDataUrl(dataUrl)) return dataUrl;
      scale *= 0.8;
    }
    throw new Error('La imagen es demasiado grande. Prueba con una foto de menor resolución.');
  } finally {
    URL.revokeObjectURL(source);
  }
}
