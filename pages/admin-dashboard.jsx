import { useRef, useState } from "react";
import { Button, Header } from "../components";
import { Layout } from "../layouts";
import useAuth from "../hooks/useAuth";
import useSubscribers from "../hooks/useSubscribers";
import { getAuthToken } from "../lib/cookie";
import { formatDate } from "../lib/date";

const OWNER_EMAIL = process.env.NEXT_PUBLIC_EMAIL;

const COLUMNS = ["#", "Name", "Email", "VIP", "Subscribed on"];

export async function getServerSideProps({ req }) {
  if (!getAuthToken(req.cookies)) {
    return { redirect: { destination: "/admin", permanent: false } };
  }

  return { props: {} };
}

const VipMark = ({ vip }) => (
  <td className="px-4 py-3">
    <span aria-hidden="true">{vip ? "✔" : "✖"}</span>
    <span className="sr-only">{vip ? "VIP member" : "Not a VIP member"}</span>
  </td>
);

const MemberRow = ({ member, index }) => (
  <tr className="border-b border-line">
    <td className="px-4 py-3">{index + 1}</td>
    <td className="px-4 py-3">{member.full_name || "—"}</td>
    <td className="px-4 py-3">{member.email_address}</td>
    <VipMark vip={member.vip} />
    <td className="px-4 py-3">
      {formatDate(member.last_changed, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })}
    </td>
  </tr>
);

const MembersTable = ({ members, error }) => (
  <div className="overflow-x-auto">
    <table className="w-full border-collapse text-left text-sm">
      <caption className="sr-only">
        Newsletter subscribers with their subscription date
      </caption>
      <thead className="bg-accent-soft">
        <tr>
          {COLUMNS.map((column) => (
            <th key={column} scope="col" className="px-4 py-3">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {members.map((member, index) => (
          <MemberRow key={member.id} member={member} index={index} />
        ))}
        {members.length === 0 && !error && (
          <tr>
            <td colSpan={COLUMNS.length} className="px-4 py-6 text-muted">
              No subscribers yet.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const MembersSection = ({ members, error }) => (
  <section aria-labelledby="members-title" className="flex flex-col gap-5">
    <div className="flex flex-col gap-2">
      <h2 id="members-title">All members</h2>
      <p className="text-sm text-muted">
        Total members: <span className="font-semibold text-accent">{members.length}</span>
      </p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>

    <MembersTable members={members} error={error} />
  </section>
);

const BroadcastForm = ({ onSubmit, loading, status, messageRef }) => (
  <section aria-labelledby="broadcast-title" className="flex max-w-2xl flex-col gap-5">
    <h2 id="broadcast-title">Message your subscribers</h2>

    <form className="flex flex-col gap-6" onSubmit={onSubmit} aria-labelledby="broadcast-title">
      <div className="field flex flex-col gap-2">
        <label htmlFor="broadcast-message" className="font-medium">
          Message to all subscribers
        </label>
        <textarea
          id="broadcast-message"
          ref={messageRef}
          className="field-input min-h-36 resize-y"
          name="message"
          placeholder="Your message…"
          rows={6}
          required
          data-error="broadcast-message-error"
        />
        <p id="broadcast-message-error" className="field-error">
          Write a message before sending.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Button type="submit" highEmphasis loading={loading} className="self-start">
          Send to all
        </Button>
        <p role="status" className="text-sm text-muted">
          {status}
        </p>
      </div>
    </form>
  </section>
);

const OwnerPanel = ({
  members,
  membersError,
  onSubmit,
  sendLoading,
  sendStatus,
  messageRef,
}) => (
  <div className="flex flex-col gap-12">
    <MembersSection members={members} error={membersError} />
    <BroadcastForm
      onSubmit={onSubmit}
      loading={sendLoading}
      status={sendStatus}
      messageRef={messageRef}
    />
  </div>
);

/** POSTs one message to every subscriber address. Throws when it fails. */
const broadcastMessage = async (emails, message) => {
  const response = await fetch("/api/sendmail", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email: emails, message }),
  });

  if (!response.ok) throw new Error("Send failed");
};

const headerTitle = (loading, isOwner) => {
  if (loading) return "Loading dashboard…";
  return isOwner ? "Welcome, admin" : "You are not the website owner";
};

const headerParagraphs = (isOwner) =>
  isOwner
    ? "See all users subscribed to your newsletter."
    : "This page is only for the website owner. If you are not the website owner, this page is of no use — go back to the home page and explore other pages!";

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const isOwner = Boolean(user?.email) && user.email === OWNER_EMAIL;

  const { members, error: membersError } = useSubscribers(isOwner);
  const [sendLoading, setSendLoading] = useState(false);
  const [sendStatus, setSendStatus] = useState("");
  const messageRef = useRef(null);

  const sendMailToSubscribers = async (event) => {
    event.preventDefault();
    setSendLoading(true);
    setSendStatus("Sending…");

    const emails = members.map((member) => member.email_address).join(", ");

    try {
      await broadcastMessage(emails, messageRef.current.value);
      setSendStatus("Message sent to all subscribers.");
      messageRef.current.value = "";
    } catch (sendError) {
      console.error(sendError);
      setSendStatus("The message could not be sent. Please try again.");
    } finally {
      setSendLoading(false);
    }
  };

  return (
    <Layout title="Admin dashboard — Subhash Chaudhary" description="Subscriber dashboard.">
      <Header
        title={headerTitle(loading, isOwner)}
        paragraphs={headerParagraphs(isOwner)}
        button={{ title: "Back to home", href: "/", highEmphasis: true }}
      />

      <div className="shell py-20">
        {isOwner ? (
          <OwnerPanel
            members={members}
            membersError={membersError}
            onSubmit={sendMailToSubscribers}
            sendLoading={sendLoading}
            sendStatus={sendStatus}
            messageRef={messageRef}
          />
        ) : (
          <p role="status" className="text-muted">
            {loading
              ? "Checking your session…"
              : "It seems that you are not the website owner."}
          </p>
        )}
      </div>
    </Layout>
  );
}
