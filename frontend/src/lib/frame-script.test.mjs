import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { FRAME_SCRIPT, FRAME_SCRIPT_HASH } from './frame-script.js';

test('FRAME_SCRIPT_HASH matches FRAME_SCRIPT, so the frame CSP lets it run', () => {
  const actual = `sha256-${createHash('sha256').update(FRAME_SCRIPT, 'utf8').digest('base64')}`;
  assert.equal(FRAME_SCRIPT_HASH, actual);
});
