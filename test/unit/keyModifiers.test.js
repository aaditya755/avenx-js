import assert from 'assert';
import {
  KEY_MODIFIERS,
  FALLBACK_KEY_MODIFIERS,
  SYSTEM_MODIFIERS,
  EVENT_MODIFIERS,
} from '../../lib/core/events/modifiers.js';

// The compiler-level modifier test (unknownEventModifiers.test.js) already
// asserts that every modifier *name* is accepted. These tests cover what it
// does not: the actual value each name maps to, and which keys the string
// renderer supports.

// KEY_MODIFIERS maps each shorthand to its DOM KeyboardEvent.key value,
// including the `esc` alias, which resolves to the same key as `escape`.
assert.strictEqual(KEY_MODIFIERS.get('enter'), 'Enter');
assert.strictEqual(KEY_MODIFIERS.get('escape'), 'Escape');
assert.strictEqual(KEY_MODIFIERS.get('esc'), 'Escape');
assert.strictEqual(KEY_MODIFIERS.get('esc'), KEY_MODIFIERS.get('escape'));
assert.strictEqual(KEY_MODIFIERS.get('tab'), 'Tab');
assert.strictEqual(KEY_MODIFIERS.get('space'), ' ');
assert.strictEqual(KEY_MODIFIERS.get('delete'), 'Delete');
assert.strictEqual(KEY_MODIFIERS.get('up'), 'ArrowUp');
assert.strictEqual(KEY_MODIFIERS.get('down'), 'ArrowDown');
assert.strictEqual(KEY_MODIFIERS.get('left'), 'ArrowLeft');
assert.strictEqual(KEY_MODIFIERS.get('right'), 'ArrowRight');
assert.strictEqual(KEY_MODIFIERS.get('backspace'), 'Backspace');
assert.strictEqual(KEY_MODIFIERS.get('nonsuch'), undefined);

// FALLBACK_KEY_MODIFIERS is the subset the string renderer currently supports.
// The arrow keys and backspace are deliberately excluded.
assert.deepStrictEqual(
  Object.keys(FALLBACK_KEY_MODIFIERS).sort(),
  ['delete', 'enter', 'esc', 'escape', 'space', 'tab'].sort(),
);
for (const name of Object.keys(FALLBACK_KEY_MODIFIERS)) {
  // Every fallback entry agrees with the full key map.
  assert.strictEqual(FALLBACK_KEY_MODIFIERS[name], KEY_MODIFIERS.get(name));
}
for (const name of ['up', 'down', 'left', 'right', 'backspace']) {
  assert.ok(!(name in FALLBACK_KEY_MODIFIERS), `${name} should not be a fallback key modifier`);
  // ...but it is still a recognised key modifier overall.
  assert.ok(KEY_MODIFIERS.has(name), `${name} should still be a key modifier`);
}

// SYSTEM_MODIFIERS map to their KeyboardEvent boolean property names; `cmd` is
// an alias for `meta`.
assert.strictEqual(SYSTEM_MODIFIERS.ctrl, 'ctrlKey');
assert.strictEqual(SYSTEM_MODIFIERS.alt, 'altKey');
assert.strictEqual(SYSTEM_MODIFIERS.shift, 'shiftKey');
assert.strictEqual(SYSTEM_MODIFIERS.meta, 'metaKey');
assert.strictEqual(SYSTEM_MODIFIERS.cmd, 'metaKey');
assert.strictEqual(SYSTEM_MODIFIERS.cmd, SYSTEM_MODIFIERS.meta);

// EVENT_MODIFIERS is exactly the union of the behavioural modifiers, every key
// modifier name, and every system modifier name — with no extras.
const expected = new Set([
  'prevent',
  'stop',
  'self',
  'once',
  'passive',
  'capture',
  ...KEY_MODIFIERS.keys(),
  ...Object.keys(SYSTEM_MODIFIERS),
]);
assert.strictEqual(EVENT_MODIFIERS.size, expected.size);
for (const modifier of expected) {
  assert.ok(EVENT_MODIFIERS.has(modifier), `EVENT_MODIFIERS should contain "${modifier}"`);
}
for (const modifier of EVENT_MODIFIERS) {
  assert.ok(expected.has(modifier), `EVENT_MODIFIERS has unexpected member "${modifier}"`);
}

console.log('Key and event modifier tables passed.');
