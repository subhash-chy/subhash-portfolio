import { useRef, useState, type SubmitEvent, type RefObject } from "react";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { Button, Header } from "../components";
import { Layout } from "../layouts";
import useSubscribers from "../hooks/useSubscribers";
import { readOwnerSession } from "../lib/admin-auth";
import { formatDate } from "../lib/date";
import type { Subscriber } from "../types/domain";

const COLUMNS = ["#", "Name", "Email", "VIP", "Subscribed on"];

interface AdminDashboardProps {
  /** Verified on the server; the page never decides ownership itself. */
  ownerEmail: string;
}

/**
 * The dashboard is gated here, on the server.
 *
 * This used to check only that a cookie with the right *name* existed, so any
 * visitor could set `api_admin_token=anything` and load the admin page. The seal
 * is now unsealed and checked against the owner allowlist before anything is
 * rendered, and the same check protects the data endpoints the page calls.
 */
export const getServerSideProps: GetServerSideProps<AdminDashboardProps> = async ({
  req,
}) => {
  const user = await readOwnerSession(req);

  // `readOwnerSession` already rejects a session without an owner address; the
  // extra narrowing is what makes `ownerEmail` a plain string in the props.
  if (!user?.email) {
    return { redirect: { destination: "/admin", permanent: false } };
  }

  return { props: { ownerEmail: user.email } };
};

const VipMark = ({ vip }: { vip: boolean }) => (
  <td className="px-4 py-3">
    <span aria-hidden="true">{vip ? "✔" : "✖"}</span>
    <span className="sr-only">{vip ? "VIP member" : "Not a VIP member"}</span>
  </td>
);

const MemberRow = ({ member, index }: { member: Subscriber; index: number }) => (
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

interface MembersTableProps {
  members: Subscriber[];
  error: string;
  loading?: boolean;
}

const MembersTable = ({ members, error, loading = false }: MembersTableProps) => (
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
              {loading ? "Loading subscribers…" : "No subscribers yet."}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const MembersSection = ({ members, error, loading = false }: MembersTableProps) => (
  <section aria-labelledby="members-title" className="flex flex-col gap-5">
    <div className="flex flex-col gap-2">
      <h2 id="members-title">All members</h2>
      <p className="text-sm text-muted">
        Total members:{" "}
        <span className="font-semibold text-accent">
          {loading ? "…" : members.length}
        </span>
      </p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>

    <MembersTable members={members} error={error} loading={loading} />
  </section>
);

interface BroadcastFormProps {
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  loading: boolean;
  status: string;
  messageRef: RefObject<HTMLTextAreaElement | null>;
}

const BroadcastForm = ({
  onSubmit,
  loading,
  status,
  messageRef,
}: BroadcastFormProps) => (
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

interface OwnerPanelProps {
  members: Subscriber[];
  membersError: string;
  membersLoading: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  sendLoading: boolean;
  sendStatus: string;
  messageRef: RefObject<HTMLTextAreaElement | null>;
  onSignOut: () => void;
  signingOut: boolean;
  ownerEmail: string;
}

const OwnerPanel = ({
  members,
  membersError,
  membersLoading,
  onSubmit,
  sendLoading,
  sendStatus,
  messageRef,
  onSignOut,
  signingOut,
  ownerEmail,
}: OwnerPanelProps) => (
  <div className="flex flex-col gap-12">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <p className="text-sm text-muted">
        Signed in as <span className="font-medium text-ink">{ownerEmail}</span>
      </p>
      <Button onClick={onSignOut} loading={signingOut} className="text-sm">
        Sign out
      </Button>
    </div>

    <MembersSection members={members} error={membersError} loading={membersLoading} />
    <BroadcastForm
      onSubmit={onSubmit}
      loading={sendLoading}
      status={sendStatus}
      messageRef={messageRef}
    />
  </div>
);

/** POSTs one message to every subscriber address. Throws when it fails. */
const broadcastMessage = async (
  emails: string,
  message: string
): Promise<string> => {
  const response = await fetch("/api/sendmail", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email: emails, message }),
  });

  const payload: unknown = await response.json().catch(() => null);
  const detail: unknown =
    typeof payload === "object" && payload !== null
      ? Reflect.get(payload, "message")
      : undefined;

  if (!response.ok) {
    throw new Error(typeof detail === "string" && detail ? detail : "Send failed");
  }

  return typeof detail === "string" && detail ? detail : "Message sent.";
};

export default function AdminDashboard({ ownerEmail }: AdminDashboardProps) {
  const router = useRouter();

  // Ownership was established on the server in `getServerSideProps`, so the
  // subscriber list can be requested immediately.
  const { members, loading: membersLoading, error: membersError } =
    useSubscribers(true);
  const [sendLoading, setSendLoading] = useState(false);
  const [sendStatus, setSendStatus] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const signOut = async (): Promise<void> => {
    setSigningOut(true);

    try {
      // The session cookie is http-only, so the server has to clear it.
      await fetch("/api/admin-logout", { method: "POST" });
    } catch (signOutError) {
      console.error(signOutError);
    } finally {
      await router.push("/admin");
      setSigningOut(false);
    }
  };

  const sendMailToSubscribers = async (
    event: SubmitEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    const message = messageRef.current?.value ?? "";
    if (!message.trim()) {
      setSendStatus("Write a message before sending.");
      return;
    }

    const emails = members.map((member) => member.email_address).join(", ");
    if (!emails) {
      setSendStatus("There are no subscribers to send to yet.");
      return;
    }

    setSendLoading(true);
    setSendStatus("Sending…");

    try {
      setSendStatus(await broadcastMessage(emails, message));
      if (messageRef.current) messageRef.current.value = "";
    } catch (sendError) {
      console.error(sendError);
      setSendStatus(
        sendError instanceof Error && sendError.message !== "Send failed"
          ? sendError.message
          : "The message could not be sent. Please try again."
      );
    } finally {
      setSendLoading(false);
    }
  };

  return (
    <Layout title="Admin dashboard — Subhash Chaudhary" description="Subscriber dashboard.">
      <Header
        title="Welcome, admin"
        paragraphs="See all users subscribed to your newsletter."
        button={{ title: "Back to home", href: "/", highEmphasis: true }}
      />

      <div className="shell py-20">
        <OwnerPanel
          members={members}
          membersError={membersError}
          membersLoading={membersLoading}
          onSubmit={(event) => void sendMailToSubscribers(event)}
          sendLoading={sendLoading}
          sendStatus={sendStatus}
          messageRef={messageRef}
          onSignOut={() => void signOut()}
          signingOut={signingOut}
          ownerEmail={ownerEmail}
        />
      </div>
    </Layout>
  );
}
