/**
 * Labelled form control with its inline error message.
 *
 * The error `<p>` stays in the DOM (hidden by CSS until `:user-invalid`) so
 * `FormValidationObserver` can link it through `aria-describedby`.
 */
export default function Field({
  id,
  label,
  error,
  as: Control = "input",
  className = "field-input",
  ...props
}) {
  const errorId = `${id}-error`;

  return (
    <div className="field flex flex-col gap-2">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <Control id={id} className={className} data-error={errorId} {...props} />
      <p id={errorId} className="field-error">
        {error}
      </p>
    </div>
  );
}
