import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assinarPr, conferirToken, assinarWebhook, webhookValido } from './token.js';

test('token do PR confere só para o mesmo PR e o mesmo segredo', async () => {
  const t = await assinarPr('s3gredo', 4);
  assert.match(t, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(await conferirToken('s3gredo', 4, t), true);
  assert.equal(await conferirToken('s3gredo', 5, t), false);
  assert.equal(await conferirToken('outro', 4, t), false);
  assert.equal(await conferirToken('s3gredo', 4, ''), false);
  assert.equal(await conferirToken('s3gredo', 4, null), false);
  const trocado = t.slice(0, -1) + (t.endsWith('A') ? 'B' : 'A');
  assert.equal(await conferirToken('s3gredo', 4, trocado), false);
});

test('assinatura do webhook no formato do GitHub', async () => {
  // Valor de referência da documentação do GitHub ("Validating webhook deliveries").
  assert.equal(
    await assinarWebhook("It's a Secret to Everybody", 'Hello, World!'),
    'sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17',
  );
  const h = await assinarWebhook('w', '{"a":1}');
  assert.equal(await webhookValido('w', '{"a":1}', h), true);
  assert.equal(await webhookValido('w', '{"a":2}', h), false);
  assert.equal(await webhookValido('w', '{"a":1}', null), false);
  assert.equal(await webhookValido('w', '{"a":1}', 'sha1=abc'), false);
});
