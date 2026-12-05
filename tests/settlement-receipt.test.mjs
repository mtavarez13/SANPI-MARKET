import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidSettlementReceiptDataUrl, MAX_SETTLEMENT_RECEIPT_CHARS } from '../src/lib/settlementReceipt.ts';

test('settlement requires a small JPEG receipt image', () => {
  const valid = `data:image/jpeg;base64,${'A'.repeat(120)}`;
  assert.equal(isValidSettlementReceiptDataUrl(valid), true);
  assert.equal(isValidSettlementReceiptDataUrl(''), false);
  assert.equal(isValidSettlementReceiptDataUrl(`data:image/png;base64,${'A'.repeat(120)}`), false);
  assert.equal(isValidSettlementReceiptDataUrl(`data:image/jpeg;base64,${'A'.repeat(MAX_SETTLEMENT_RECEIPT_CHARS)}`), false);
  assert.equal(isValidSettlementReceiptDataUrl(`data:image/jpeg;base64,${'A'.repeat(119)}!`), false);
});
