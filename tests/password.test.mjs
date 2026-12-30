import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidNewPassword, MIN_PASSWORD_LENGTH } from '../src/utils/password.ts';

test('requires 8 characters and letter+number for new passwords', () => {
  assert.equal(MIN_PASSWORD_LENGTH, 8);
  assert.equal(isValidNewPassword('1234567'), false); // too short
  assert.equal(isValidNewPassword('12345678'), false); // no letter
  assert.equal(isValidNewPassword('longpassword'), false); // no number
  assert.equal(isValidNewPassword('pass1234'), true);
  assert.equal(isValidNewPassword('longer-password-1'), true);
});
