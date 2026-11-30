// The validation rules, shared by the server ("[index].jsx") and the browser ("index.js").
// Plain functions without dependencies, so both can import them.

/**
 * @typedef {Record<string, string>} Values the submitted fields, as strings
 * @typedef {Partial<Record<string, string>>} Errors an error message per invalid field
 */

/**
 * One rule per field: it returns an error message, or nothing if the value is fine.
 * Rules get all values, so a field can depend on another (like the password confirmation).
 *
 * @type {Record<string, (value: string, values: Values) => string | undefined>}
 */
export const RULES = {
  name(value) {
    if (value.trim().length < 2) {
      return "Please enter at least 2 characters.";
    }
    if (value.length > 40) {
      return "Please use at most 40 characters.";
    }
  },
  email(value) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return "Please enter a valid email address.";
    }
  },
  password(value) {
    if (value.length < 10) {
      return "Please use at least 10 characters.";
    }
    if (!/[a-z]/i.test(value) || !/\d/.test(value)) {
      return "Please mix letters and digits.";
    }
  },
  confirm(value, values) {
    if (value !== values.password) {
      return "The passwords don't match.";
    }
  },
};

/**
 * Checks all fields and returns the errors. An empty object means the values are valid.
 *
 * @param {Values} values
 * @returns {Errors}
 */
export function validate(values) {
  /** @type {Errors} */
  const errors = {};
  for (const [name, rule] of Object.entries(RULES)) {
    const error = rule(values[name] ?? "", values);
    if (error) {
      errors[name] = error;
    }
  }
  return errors;
}
