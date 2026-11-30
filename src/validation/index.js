// Instant feedback in the browser, with the same rules the server uses. The page works without
// this script: it only checks earlier, the server checks every submission anyway.
import { validate } from "./rules";

const form = document.getElementById("signup");

if (form instanceof HTMLFormElement) {
  // Fields are only checked once they were left (or the form was sent), so nobody gets an error
  // for an email they are still typing. Fields the server already checked count as visited.
  const visited = new Set(
    [...form.querySelectorAll("[aria-invalid], [data-valid]")].map((input) =>
      input.getAttribute("name"),
    ),
  );

  /** Checks all fields, shows the result for the visited ones, and returns the errors. */
  const update = () => {
    const errors = validate(/** @type {any} */ (Object.fromEntries(new FormData(form))));
    for (const input of form.querySelectorAll("input")) {
      if (!visited.has(input.name)) {
        continue;
      }
      const error = errors[input.name];
      if (error) {
        input.setAttribute("aria-invalid", "true");
      } else {
        input.removeAttribute("aria-invalid");
      }
      input.toggleAttribute("data-valid", !error);
      const note = document.getElementById(`${input.name}-note`);
      if (note) {
        note.textContent = error ?? note.dataset.hint ?? "";
      }
    }
    return errors;
  };

  form.addEventListener("focusout", (event) => {
    if (event.target instanceof HTMLInputElement && event.target.value) {
      visited.add(event.target.name);
      update();
    }
  });

  // Visited fields are checked on every key, so errors go away right when they are fixed. The
  // whole form is checked, so the confirmation updates when the password changes, too.
  form.addEventListener("input", update);

  // Before sending, check all fields. With errors, stay on the page and go to the first one.
  form.addEventListener("submit", (event) => {
    for (const input of form.querySelectorAll("input")) {
      visited.add(input.name);
    }
    const errors = update();
    const first = form.querySelector("[aria-invalid]");
    if (Object.keys(errors).length > 0 && first instanceof HTMLInputElement) {
      event.preventDefault();
      first.focus();
    }
  });
}
