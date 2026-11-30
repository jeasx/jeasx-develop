/**
 * A labelled input with a note below: the hint, or the error if there is one. The note keeps the
 * hint in "data-hint", so the browser can bring it back once an error is fixed. A field that
 * passed its check is marked with "data-valid".
 *
 * @param {{ label: string, name: string, hint: string, error?: string, valid?: boolean } & Record<string, unknown>} props
 */
export default function Field({ label, name, hint, error, valid, ...attributes }) {
  return (
    <label>
      {label}
      <input
        name={name}
        aria-invalid={error ? "true" : undefined}
        data-valid={valid ? "true" : undefined}
        aria-describedby={`${name}-note`}
        {...attributes}
      />
      <small id={`${name}-note`} data-hint={hint}>
        {error ?? hint}
      </small>
    </label>
  );
}
