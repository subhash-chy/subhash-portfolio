import type {
  InputHTMLAttributes,
  Ref,
  TextareaHTMLAttributes,
} from "react";

interface BaseFieldProps {
  id: string;
  label: string;
  /** Shown (and announced) only once the field is invalid. */
  error: string;
  className?: string;
}

/** Renders an `<input>`; accepts everything a real input accepts. */
interface InputFieldProps
  extends BaseFieldProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> {
  as?: "input";
  ref?: Ref<HTMLInputElement>;
}

/** Renders a `<textarea>`; accepts everything a real textarea accepts. */
interface TextareaFieldProps
  extends BaseFieldProps,
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id" | "className"> {
  as: "textarea";
  ref?: Ref<HTMLTextAreaElement>;
}

type FieldProps = InputFieldProps | TextareaFieldProps;

/**
 * Labelled form control with its inline error message.
 *
 * The error `<p>` stays in the DOM (hidden by CSS until `:user-invalid`) so
 * `FormValidationObserver` can link it through `aria-describedby`.
 */
export default function Field(props: FieldProps) {
  const errorId = `${props.id}-error`;

  return (
    <div className="field flex flex-col gap-2">
      <label htmlFor={props.id} className="font-medium">
        {props.label}
      </label>

      {/* The `as` discriminant narrows the union, so each branch gets the
          controls' own attribute types without any casting. */}
      {props.as === "textarea" ? (
        <Textarea {...props} errorId={errorId} />
      ) : (
        <Input {...props} errorId={errorId} />
      )}

      <p id={errorId} className="field-error">
        {props.error}
      </p>
    </div>
  );
}

type ControlExtras = { errorId: string };

const Input = ({
  id,
  className = "field-input",
  errorId,
  label: _label,
  error: _error,
  as: _as,
  ...rest
}: InputFieldProps & ControlExtras) => (
  <input id={id} className={className} data-error={errorId} {...rest} />
);

const Textarea = ({
  id,
  className = "field-input",
  errorId,
  label: _label,
  error: _error,
  as: _as,
  ...rest
}: TextareaFieldProps & ControlExtras) => (
  <textarea id={id} className={className} data-error={errorId} {...rest} />
);
