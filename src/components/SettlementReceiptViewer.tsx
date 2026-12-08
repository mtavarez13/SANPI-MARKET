import React, { useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isValidSettlementReceiptDataUrl } from '../lib/settlementReceipt';

export const SettlementReceiptViewer: React.FC<{ receiptId: string }> = ({ receiptId }) => {
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const open = async () => {
    setLoading(true); setError('');
    try {
      const snapshot = await getDoc(doc(db, 'settlement_receipts', receiptId));
      const value = snapshot.data()?.imageDataUrl;
      if (!isValidSettlementReceiptDataUrl(value)) throw new Error('Comprobante no disponible.');
      setImage(value);
    } catch { setError('No se pudo abrir el comprobante. Comprueba que tu cuenta tenga acceso a esta tienda.'); }
    finally { setLoading(false); }
  };
  return <>
    <button type="button" onClick={event => { event.stopPropagation(); open(); }} disabled={loading} className="text-xs font-semibold text-violet-700 underline disabled:opacity-50">{loading ? 'Abriendo…' : 'Ver comprobante'}</button>
    {error && <span role="alert" className="block text-xs text-red-700">{error}</span>}
    {image && <div role="dialog" aria-modal="true" aria-label="Comprobante de liquidación" className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4" onClick={event => { event.stopPropagation(); setImage(''); }}><div className="max-h-[95vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-4" onClick={event => event.stopPropagation()}><div className="mb-3 flex justify-between gap-3"><strong>Comprobante de liquidación</strong><button type="button" onClick={() => setImage('')} className="text-sm font-semibold text-violet-700">Cerrar</button></div><img src={image} alt="Comprobante de pago a tienda" className="mx-auto max-h-[78vh] max-w-full object-contain" /></div></div>}
  </>;
};
