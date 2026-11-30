import formBody from "../@helpers/formBody";
import Layout from "../Layout";
import Field from "./Field";
import { validate } from "./rules";

/**
 * The form posts to this page. The server always validates: the checks in the browser only make
 * the form faster to use, anyone can skip them. With errors, the form is shown again with the
 * messages and the values typed so far (except the passwords, which are never sent back).
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ request, reply }) {
  /** @type {import("./rules").Values} */
  let values = {};
  /** @type {import("./rules").Errors} */
  let errors = {};
  if (request.method === "POST") {
    const body = formBody(request);
    values = Object.fromEntries(
      ["name", "email", "password", "confirm"].map((name) => [name, String(body[name] ?? "")]),
    );
    errors = validate(values);
  }
  const submitted = request.method === "POST";
  const valid = submitted && Object.keys(errors).length === 0;
  if (submitted && !valid) {
    reply.status(422);
  }

  return (
    <Layout
      title="Form validation"
      description="Validate a form on the server with rules the browser reuses for instant feedback, with or without JavaScript."
      css="/validation/index.css"
      script="/validation/index.js"
    >
      <h1>Form validation</h1>
      <p class="lead">
        The server checks every submission and shows the errors next to the fields. The browser
        reuses the same rules to check while you type.
      </p>
      <p>
        The rules are plain functions in one module, imported by the route and by the script of the
        page. Without JavaScript, the form still works: it posts to the server, which answers with
        the form, the errors and what you typed so far. With JavaScript, fields are checked when you
        leave them, and errors disappear as soon as you fix them. The server checks anyway, since
        anyone can skip the browser.
      </p>

      <div class="val-demo">
        {valid ? (
          <article class="val-card val-done">
            <div class="val-check" aria-hidden="true">
              ✓
            </div>
            <h2>Welcome, {values.name}!</h2>
            <p>
              Your account for <strong>{values.email}</strong> passed all checks. Nothing was saved,
              this is only a demo.
            </p>
            <a href="/validation" role="button" class="outline">
              Start over
            </a>
          </article>
        ) : (
          <form id="signup" method="post" action="/validation" class="val-card" novalidate>
            <header>
              <h2>Create your account</h2>
              <p>All fields are required.</p>
            </header>
            {submitted && (
              <p class="val-summary" role="alert">
                Please fix the {Object.keys(errors).length === 1 ? "field" : "fields"} marked below.
              </p>
            )}
            <Field
              label="Name"
              name="name"
              hint="2 to 40 characters."
              value={values.name}
              error={errors.name}
              valid={submitted && !errors.name}
              autocomplete="name"
            />
            <Field
              label="Email"
              name="email"
              type="email"
              hint="We'll never share it."
              value={values.email}
              error={errors.email}
              valid={submitted && !errors.email}
              autocomplete="email"
            />
            <Field
              label="Password"
              name="password"
              type="password"
              hint="At least 10 characters, with letters and digits."
              error={errors.password}
              autocomplete="new-password"
            />
            <Field
              label="Confirm password"
              name="confirm"
              type="password"
              hint="Type the password again."
              error={errors.confirm}
              autocomplete="new-password"
            />
            <button type="submit">Create account</button>
            <footer>Checked in your browser as you type, and always on the server.</footer>
          </form>
        )}
      </div>
    </Layout>
  );
}
