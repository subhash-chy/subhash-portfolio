import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Header } from "../components";
import { Layout } from "../layouts";
import useAuth from "../hooks/useAuth";
import { getAuthToken } from "../lib/cookie";
import { formatDate } from "../lib/date";

export async function getServerSideProps({ req }) {
  if (!getAuthToken(req.cookies)) {
    return { redirect: { destination: "/admin", permanent: false } };
  }

  return { props: {} };
}

export default function AdminDashboard() {
  const [members, setMembers] = useState([]);
  const [membersError, setMembersError] = useState("");
  const [sendLoading, setSendLoading] = useState(false);
  const [sendStatus, setSendStatus] = useState("");

  const { user, loading } = useAuth();
  const isOwner = Boolean(user?.email) && user.email === process.env.NEXT_PUBLIC_EMAIL;

  const messageRef = useRef(null);

  const findAllSubscribers = useCallback(async () => {
    try {
      const response = await fetch("/api/subscribers", { method: "GET" });
      if (!response.ok) throw new Error("Request failed");

      const data = await response.json();
      setMembers(data.members ?? []);
      setMembersError("");
    } catch (error) {
      console.error(error);
      setMembersError("Subscribers could not be loaded right now.");
    }
  }, []);

  useEffect(() => {
    if (isOwner) findAllSubscribers();
  }, [isOwner, findAllSubscribers]);

  const sendMailToSubscribers = async (event) => {
    event.preventDefault();
    setSendLoading(true);
    setSendStatus("Sending…");

    const allEmails = members.map((member) => member.email_address).join(", ");

    try {
      const response = await fetch("/api/sendmail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: allEmails,
          message: messageRef.current.value,
        }),
      });

      if (!response.ok) throw new Error("Send failed");

      setSendStatus("Message sent to all subscribers.");
      messageRef.current.value = "";
    } catch (error) {
      console.error(error);
      setSendStatus("The message could not be sent. Please try again.");
    } finally {
      setSendLoading(false);
    }
  };

  return (
    <Layout title="Admin dashboard — Subhash Chaudhary" description="Subscriber dashboard.">
      <Header
        title={
          loading
            ? "Loading dashboard…"
            : isOwner
              ? "Welcome, admin"
              : "You are not the website owner"
        }
        paragraphs={
          isOwner
            ? "See all users subscribed to your newsletter."
            : "This page is only for the website owner. If you are not the website owner, this page is of no use — go back to the home page and explore other pages!"
        }
        button={{
          title: "Back to home",
          href: "/",
          highEmphasis: true,
        }}
      />

      <div className="shell py-20">
        {isOwner ? (
          <div className="flex flex-col gap-12">
            <section aria-labelledby="members-title" className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <h2 id="members-title">All members</h2>
                <p className="text-sm text-muted">
                  Total members:{" "}
                  <span className="font-semibold text-accent">{members.length}</span>
                </p>
                {membersError && (
                  <p role="alert" className="text-sm text-danger">
                    {membersError}
                  </p>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Newsletter subscribers with their subscription date
                  </caption>
                  <thead className="bg-accent-soft">
                    <tr>
                      <th scope="col" className="px-4 py-3">#</th>
                      <th scope="col" className="px-4 py-3">Name</th>
                      <th scope="col" className="px-4 py-3">Email</th>
                      <th scope="col" className="px-4 py-3">VIP</th>
                      <th scope="col" className="px-4 py-3">Subscribed on</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member, index) => (
                      <tr key={member.id} className="border-b border-line">
                        <td className="px-4 py-3">{index + 1}</td>
                        <td className="px-4 py-3">{member.full_name || "—"}</td>
                        <td className="px-4 py-3">{member.email_address}</td>
                        <td className="px-4 py-3">
                          <span aria-hidden="true">{member.vip ? "✔" : "✖"}</span>
                          <span className="sr-only">
                            {member.vip ? "VIP member" : "Not a VIP member"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {formatDate(member.last_changed, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                      </tr>
                    ))}
                    {members.length === 0 && !membersError && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-muted">
                          No subscribers yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-labelledby="broadcast-title" className="flex max-w-2xl flex-col gap-5">
              <h2 id="broadcast-title">Message your subscribers</h2>

              <form
                className="flex flex-col gap-6"
                onSubmit={sendMailToSubscribers}
                aria-labelledby="broadcast-title"
              >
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
                  <Button
                    type="submit"
                    highEmphasis
                    loading={sendLoading}
                    className="self-start"
                  >
                    Send to all
                  </Button>
                  <p role="status" className="text-sm text-muted">
                    {sendStatus}
                  </p>
                </div>
              </form>
            </section>
          </div>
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
