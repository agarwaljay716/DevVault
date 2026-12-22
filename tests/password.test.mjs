import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidNewPassword, MIN_PASSWORD_LENGTH } from '../src/utils/password.ts';

test('requires 8 characters for new passwords', () => {
  assert.equal(MIN_PASSWORD_LENGTH, 8);
  assert.equal(isValidNewPassword('1234567'), false);
  assert.equal(isValidNewPassword('12345678'), true);
  assert.equal(isValidNewPassword('longer-password'), true);
});
