/**
 * @file controlValue.js
 * @description Synchronises bound form controls and editable text in both renderers.
 *
 * For a form control the `value` attribute is the *default* value: once the
 * user has typed, the property and the attribute are independent, and setting
 * the attribute alone leaves what the user sees unchanged. Two-way binding
 * depends on this -- a state change made in code has to reach the control the
 * user has already touched. Both render paths sync the live property, even
 * when the initial attribute must stay in place for a native form reset.
 */

/**
 * Elements whose `value` attribute stops driving their value once a user has
 * typed into them.
 * @type {Set<string>}
 */
export const VALUE_PROPERTY_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Input types whose binding writes a number rather than the typed string.
 * @type {Set<string>}
 */
const NUMERIC_INPUT_TYPES = new Set(['number', 'range']);

// The value each `.lazy` control was last given.
const renderedValues = new WeakMap();

// The native reset algorithm reads a different default for each control.
// Remember which part of the first render belongs to the browser. A new
// element, including one mounted later by a conditional, gets its own default.
const resetDefaults = new WeakMap();

// A compiled control has a direct handler rather than data-ax-event metadata.
export const compiledWriteBack = new WeakMap();

// An empty radio group has no checked event target after the reset.
export const emptyRadioTarget = new WeakMap();

/**
 * Records native defaults once the control and its options are in the form.
 * @param {Element} control - A two-way bound form control.
 */
export function rememberResetDefault(control) {
  if (resetDefaults.has(control)) return;
  if (control.nodeName === 'SELECT') {
    syncControlValue(control, control.getAttribute('value') ?? '');
    for (const option of control.options) {
      option.defaultSelected = option.selected;
      resetDefaults.set(option, 'selected');
    }
    resetDefaults.set(control, null);
  } else if (control.nodeName === 'TEXTAREA') {
    control.defaultValue = control.getAttribute('value') ?? '';
    resetDefaults.set(control, 'textContent');
  } else {
    resetDefaults.set(control, control.type === 'checkbox' || control.type === 'radio' ? 'checked' : 'value');
    if (control.type === 'radio') {
      const empty = control.getAttribute('data-avenx-radio-empty');
      if (empty === 'null' || empty === '""') emptyRadioTarget.set(control, { value: JSON.parse(empty) });
    }
  }
}

/**
 * @param {Element} element - Node being patched.
 * @param {string} name - Attribute or text property being patched.
 * @returns {boolean} Whether this is the native default, not the live value.
 */
export function isResetDefault(element, name) {
  return resetDefaults.get(element) === name;
}

/**
 * Synchronises the editing host, even if the browser has replaced its text
 * nodes. Replacing matching text after input would reset the selection.
 * @param {Element} element - The contenteditable element.
 * @param {any} value - Bound state.
 */
export function syncEditableText(element, value) {
  const text = String(value ?? '');
  if (element.textContent !== text) element.textContent = text;
}

/**
 * Writes a rendered `value` attribute onto the control's `value` property.
 *
 * A `<select multiple>` is the exception. Its `value` property addresses one
 * option, so each option's `selected` follows membership in the bound array.
 * JSON keeps commas inside values. Handwritten attributes still use a
 * comma-separated list.
 *
 * A number or range input is left alone while it already reads as the number
 * the attribute holds. Its binding writes a number, which renders back as that
 * number's canonical string: a typed "1.0" becomes 1 in state and "1" in the
 * attribute. Writing "1" over the control would discard the "0" the user is
 * about to follow with a digit, and "1e3" would turn into "1000" under their
 * cursor. A single select, a textarea and every other input assign the string
 * as before.
 *
 * A binding's modifiers extend the same rule to text fields. With `.trim` or
 * `.number` the field is left alone while it already converts to the value
 * being rendered, so "Ada " keeps the space that a surname will follow and "-"
 * is not cleared for reading as null. With `.lazy` the field may hold text that
 * state has not been given yet, so it is only written when the bound value
 * itself changes, not whenever the component renders.
 * @param {Element} element - An `<input>`, `<textarea>` or `<select>`.
 * @param {string} value - The attribute value just rendered.
 * @param {string|null} [previous] - The attribute value rendered before it, when known.
 * @returns {void}
 */
export function syncControlValue(element, value, previous = null) {
  const isSelect = element.nodeName === 'SELECT';
  const selection =
    isSelect && value !== '' && element.hasAttribute('data-avenx-select-array') ? JSON.parse(value) : value;

  if (isSelect && element.multiple) {
    let selected = [];
    if (Array.isArray(selection)) {
      selected = selection.map((item) => String(item ?? ''));
    } else if (selection != null && selection !== '') {
      selected = String(selection).split(',');
    }
    for (const option of Array.from(element.options)) {
      const shouldSelect = selected.includes(option.value);
      if (option.selected !== shouldSelect) {
        option.selected = shouldSelect;
      }
    }
    return;
  }
  const text = isSelect ? String(selection ?? '') : value;
  if (element.value === text) {
    return;
  }
  if (text !== '' && NUMERIC_INPUT_TYPES.has(element.type) && element.valueAsNumber === Number(text)) {
    return;
  }
  if (!isSelect && keepsTypedText(element, text, previous)) {
    return;
  }
  element.value = text;
}

/**
 * Whether a binding's modifiers say to leave a field's text as typed.
 * @param {Element} element - An `<input>` or `<textarea>`.
 * @param {string} text - The value being rendered.
 * @param {string|null} previous - The value rendered before it, when known.
 * @returns {boolean} True when the field must not be written.
 */
function keepsTypedText(element, text, previous) {
  const modifiers = element.getAttribute?.('data-avenx-bind-modifiers')?.split(' ');
  if (!modifiers) return false;
  const typed = element.value;
  if (modifiers.includes('lazy')) {
    const last = renderedValues.has(element) ? renderedValues.get(element) : previous;
    renderedValues.set(element, text);
    if (last === text) return true;
  }
  if (modifiers.includes('number')) {
    return typed - parseFloat(typed) === 0 ? String(Number(typed)) === text : text === '' && typed.trim() !== '';
  }
  return modifiers.includes('trim') && typed.trim() === text;
}
