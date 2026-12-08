import { getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { serverFirestore } from './guestCheckoutServer';
import { reconcileSales } from './accountingReconciliation';
import { allocateStoreExpenses } from './financialAudit';
import { isValidSettlementReceiptDataUrl } from './settlementReceipt';
import { normalizeDeliveryStatus } from './deliveryWorkflow';
import type { Delivery, Expense, Store, Transaction } from '../types';

export class SettlementError extends Error {
  constructor(message: string, public statusCode = 400) { super(message); }
}

export async function authorizeSettlement(idToken: string): Promise<string> {
  if (!idToken) throw new SettlementError('Inicia sesión como administrador.', 401);
  const app = getApps().find(item => item.name === 'sanpi-guest-checkout');
  if (!app) serverFirestore();
  const auth = getAuth(getApps().find(item => item.name === 'sanpi-guest-checkout')!);
  const user = await auth.verifyIdToken(idToken);
  if (user.firebase?.sign_in_provider === 'anonymous') throw new SettlementError('Acceso restringido.', 403);
  const email = String(user.email || '').toLowerCase();
  if (['sanpimarketplace@gmail.com', 'sanpimarkeplace@gmail.com', 'martin.tavarez.gomez@gmail.com'].includes(email) || user.uid === 'jl3RcRbikZWCdw08NLf8kWLOcJB3') return user.uid;
  const db = serverFirestore();
  const byUid = await db.collection('user_role_assignments').doc(user.uid).get();
  const byEmail = email ? await db.collection('user_role_assignments').doc(email).get() : null;
  if (byUid.data()?.role !== 'admin' && byEmail?.data()?.role !== 'admin') throw new SettlementError('Solo un administrador puede liquidar órdenes.', 403);
  return user.uid;
}

export async function settleStoreWithReceipt(input: {
  storeId: string; deliveryIds: string[]; expenseIds: string[]; reference: string; receiptDataUrl: string;
}, adminUid: string) {
  const { storeId, deliveryIds, expenseIds, reference, receiptDataUrl } = input;
  if (!/^[\w-]{1,120}$/.test(storeId) || !Array.isArray(deliveryIds) || !deliveryIds.length || deliveryIds.length > 50 ||
      deliveryIds.some(id => typeof id !== 'string' || !/^[\w-]{1,120}$/.test(id)) || new Set(deliveryIds).size !== deliveryIds.length ||
      !Array.isArray(expenseIds) || expenseIds.length > 100 || expenseIds.some(id => typeof id !== 'string' || !/^[\w-]{1,120}$/.test(id)) ||
      new Set(expenseIds).size !== expenseIds.length || typeof reference !== 'string' || !reference.trim() || reference.length > 100 || !isValidSettlementReceiptDataUrl(receiptDataUrl)) {
    throw new SettlementError('Selecciona guías, referencia e imagen de comprobante válidas.');
  }
  const db = serverFirestore();
  const transactions = await db.collection('transactions').where('storeId', '==', storeId).get();
  const storeSnapshot = await db.collection('stores').doc(storeId).get();
  if (!storeSnapshot.exists) throw new SettlementError('La tienda ya no existe.');
  const store = { id: storeId, ...storeSnapshot.data() } as Store;
  const receiptId = crypto.randomUUID();
  const paidAt = new Date().toISOString();
  return db.runTransaction(async tx => {
    const pendingSnapshot = await tx.get(db.collection('expenses').where('storeId', '==', storeId));
    const pending = pendingSnapshot.docs.filter(doc => doc.data().deductFromStoreSettlement && !doc.data().settledAt);
    if (pending.length !== expenseIds.length || pending.some(doc => !expenseIds.includes(doc.id))) {
      throw new SettlementError('Esta tienda tiene gastos pendientes. Actualiza Contabilidad y liquida allí.');
    }
    const deliveries = [];
    for (const id of deliveryIds) {
      const ref = db.collection('deliveries').doc(id);
      const snap = await tx.get(ref);
      if (!snap.exists) throw new SettlementError(`La guía ${id} ya no existe.`);
      const delivery = { id, ...snap.data() } as Delivery;
      if (delivery.storeId !== storeId || normalizeDeliveryStatus(delivery.status) !== 'entregado' || delivery.storePaidAt) throw new SettlementError(`La guía ${id} ya no está pendiente de liquidar.`);
      deliveries.push({ ref, delivery });
    }
    const linked = [];
    for (const item of deliveries) {
      const aliases = [item.delivery.trackingNumber, item.delivery.externalOrderId, item.delivery.id].filter(Boolean).map(value => String(value).toLowerCase());
      const match = transactions.docs.find(doc => aliases.includes(String(doc.data().trackingNumber || '').toLowerCase()));
      const snap = match ? await tx.get(match.ref) : null;
      linked.push({ ref: match?.ref, value: snap?.exists ? { id: snap.id, ...snap.data() } as Transaction : undefined });
    }
    const expenses = [];
    for (const id of expenseIds) {
      const ref = db.collection('expenses').doc(id);
      const snap = await tx.get(ref);
      const expense = snap.data() as Expense | undefined;
      if (!expense || expense.storeId !== storeId || !expense.deductFromStoreSettlement || expense.settledAt || !Number.isFinite(expense.amount) || expense.amount <= 0) throw new SettlementError('Un gasto cambió o ya fue aplicado.');
      expenses.push({ ref, expense });
    }
    const sales = deliveries.map((item, index) => reconcileSales([item.delivery], linked[index].value ? [linked[index].value!] : [], [store])[0]);
    if (sales.some(sale => sale.storePayable <= 0)) {
      throw new SettlementError('Hay guías sin monto pagadero. Revísalas en Contabilidad.');
    }
    const payables = sales.map(sale => sale.storePayable);
    const expenseTotal = expenses.reduce((sum, item) => sum + item.expense.amount, 0);
    const allocations = allocateStoreExpenses(payables, expenseTotal);
    const gross = allocations.reduce((sum, item) => sum + item.gross, 0);
    const paid = gross - expenseTotal;
    tx.create(db.collection('settlement_receipts').doc(receiptId), { imageDataUrl: receiptDataUrl, storeId, deliveryIds, reference: reference.trim(), amountGross: gross, amountDeducted: expenseTotal, amountNet: paid, createdAt: paidAt, createdBy: adminUid });
    deliveries.forEach((item, index) => {
      const allocation = allocations[index];
      tx.update(item.ref, { storePaidAt: paidAt, storePaidBy: adminUid, storePaidAmount: allocation.paid, storeExpenseDeducted: allocation.deducted, storeSettlementId: receiptId, settlementStatus: 'liquidada', settlementReceiptId: receiptId, storePaymentReference: reference.trim() });
      if (linked[index].ref && linked[index].value) tx.update(linked[index].ref!, { storePaidAt: paidAt, storePaidAmount: allocation.paid, settlementStatus: 'liquidada', settlementReceiptId: receiptId, storePaymentReference: reference.trim() });
    });
    expenses.forEach(item => tx.update(item.ref, { settledAt: paidAt, settlementReference: reference.trim(), settlementGroupId: receiptId }));
    return { receiptId, paidAt, count: deliveryIds.length, gross, expenses: expenseTotal, paid, allocations };
  });
}
