import { ContactForm, Header } from "../components";
import { Layout } from "../layouts";

export default function Contact() {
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
          <ContactForm />
        </section>
      </div>
    </Layout>
  );
}
