import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareSettlementReceipt } from '../src/lib/settlementReceipt.ts';

test('accepts a photo that loads even when image.decode rejects', async () => {
  const previous = {
    Image: globalThis.Image,
    document: globalThis.document,
    createObjectURL: URL.createObjectURL,
    revokeObjectURL: URL.revokeObjectURL,
  };
  let drawn = false;
  try {
    URL.createObjectURL = () => 'blob:receipt';
    URL.revokeObjectURL = () => {};
    globalThis.Image = class {
      naturalWidth = 800;
      naturalHeight = 1200;
      decode() { return Promise.reject(new Error('The source image cannot be decoded')); }
      set src(_value) { queueMicrotask(() => this.onload()); }
    };
    globalThis.document = {
      createElement: () => ({
        getContext: () => ({ fillRect() {}, drawImage() { drawn = true; } }),
        toDataURL: () => `data:image/jpeg;base64,${'A'.repeat(200)}`,
      }),
    };
    const result = await prepareSettlementReceipt({ type: 'image/jpeg', size: 2048 });
    assert.equal(drawn, true);
    assert.match(result, /^data:image\/jpeg;base64,/);
  } finally {
    globalThis.Image = previous.Image;
    globalThis.document = previous.document;
    URL.createObjectURL = previous.createObjectURL;
    URL.revokeObjectURL = previous.revokeObjectURL;
  }
});
