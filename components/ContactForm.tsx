import { useState, type ChangeEvent, type SubmitEvent } from "react";
import Button from "./Button";
import Field from "./Field";
import { IDLE_LABEL, useSendMail } from "../hooks/useSendMail";

interface ContactValues {
  name: string;
  email: string;
  message: string;
}

interface ContactFieldsProps {
  values: ContactValues;
  onChange: { name: (v: string) => void; email: (v: string) => void; message: (v: string) => void };
}

const ContactFields = ({ values, onChange }: ContactFieldsProps) => (
  <>
    <Field
      id="contact-name"
      label="Your name"
      error="Please tell me your name."
      type="text"
      name="name"
      value={values.name}
      onChange={(event: ChangeEvent<HTMLInputElement>) => onChange.name(event.target.value)}
      autoComplete="name"
      enterKeyHint="next"
      maxLength={100}
      required
    />

    <Field
      id="contact-email"
      label="Your email"
      error="Enter a valid email address, for example steve@example.com."
      type="email"
      name="email"
      value={values.email}
      onChange={(event: ChangeEvent<HTMLInputElement>) => onChange.email(event.target.value)}
      placeholder="steve@example.com"
      autoComplete="email"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint="next"
      required
    />

    <Field
      as="textarea"
      id="contact-message"
      label="Your message"
      error="Please write a message before sending."
      className="field-input min-h-32 resize-y"
      name="message"
      value={values.message}
      onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange.message(event.target.value)}
      rows={5}
      maxLength={5000}
      required
    />
  </>
);

const SubmitRow = ({ loading, title }: { loading: boolean; title: string }) => (
  <div className="flex flex-col gap-3">
    <Button type="submit" highEmphasis loading={loading}>
      {title}
    </Button>
    <p role="status" className="sr-only">
      {title === IDLE_LABEL ? "" : title}
    </p>
  </div>
);

/** Contact form: three fields, a submit state, and the status announcement. */
export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const resetFields = () => {
    setName("");
    setEmail("");
    setMessage("");
  };

  const { isLoading, buttonTitle, sendMail } = useSendMail(resetFields);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    // `sendMail` reports its own failures through `buttonTitle`; the form has
    // nothing to do with the settled promise, so it is explicitly ignored.
    void sendMail(name, email, message);
  };

  return (
    <form
      className="flex max-w-2xl flex-col gap-8"
      onSubmit={handleSubmit}
      aria-labelledby="contact-form-title"
    >
      <ContactFields
        values={{ name, email, message }}
        onChange={{ name: setName, email: setEmail, message: setMessage }}
      />
      <SubmitRow loading={isLoading} title={buttonTitle} />
    </form>
  );
}
