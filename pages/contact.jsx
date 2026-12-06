import { useState } from "react";
import { Button, Header } from "../components";
import { Layout } from "../layouts";
import { useSendMail } from "../hooks/useSendMail";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const resetFields = () => {
    setName("");
    setEmail("");
    setMessage("");
  };

  const { isLoading, buttonTitle, sendMail } = useSendMail(resetFields);

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMail(name, email, message);
  };

  return (
    <Layout
      title="Contact — Subhash Chaudhary"
      description="Get in touch with Subhash Chaudhary. Before sending an email, please be clear about what you want to communicate about, and please do not spam."
    >
      <Header
        title="Contact me"
        paragraphs="Note: Before sending any email, please be clear about what you want to communicate, and please do not spam."
        button={{
          title: "Send a mail",
          href: "https://mail.google.com/mail/u/0/?tab=rm&ogbl#inbox",
          highEmphasis: false,
        }}
      />

      <div className="shell py-20">
        <section aria-labelledby="contact-form-title" className="flex flex-col gap-6">
          <h2 id="contact-form-title">Send a message</h2>

          <form
            className="flex max-w-2xl flex-col gap-8"
            onSubmit={handleSubmit}
            aria-labelledby="contact-form-title"
          >
            <div className="field flex flex-col gap-2">
              <label htmlFor="contact-name" className="font-medium">
                Your name
              </label>
              <input
                id="contact-name"
                className="field-input"
                type="text"
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                enterKeyHint="next"
                required
                data-error="contact-name-error"
              />
              <p id="contact-name-error" className="field-error">
                Please tell me your name.
              </p>
            </div>

            <div className="field flex flex-col gap-2">
              <label htmlFor="contact-email" className="font-medium">
                Your email
              </label>
              <input
                id="contact-email"
                className="field-input"
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="steve@example.com"
                autoComplete="email"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                required
                data-error="contact-email-error"
              />
              <p id="contact-email-error" className="field-error">
                Enter a valid email address, for example steve@example.com.
              </p>
            </div>

            <div className="field flex flex-col gap-2">
              <label htmlFor="contact-message" className="font-medium">
                Your message
              </label>
              <textarea
                id="contact-message"
                className="field-input min-h-32 resize-y"
                name="message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={5}
                required
                data-error="contact-message-error"
              />
              <p id="contact-message-error" className="field-error">
                Please write a message before sending.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button type="submit" highEmphasis loading={isLoading}>
                {buttonTitle}
              </Button>
              <p role="status" className="sr-only">
                {buttonTitle === "Send Message" ? "" : buttonTitle}
              </p>
            </div>
          </form>
        </section>
      </div>
    </Layout>
  );
}
