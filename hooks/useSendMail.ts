import { useEffect, useRef, useState } from "react";

export const IDLE_LABEL = "Send Message";

interface SendMailState {
  isLoading: boolean;
  buttonTitle: string;
  sendMail: (name: string, email: string, message: string) => Promise<void>;
}

/** Reads the server's `{ message }` from a response body, if it sent one. */
const serverMessage = async (response: Response): Promise<string | undefined> => {
  const payload: unknown = await response.json().catch(() => null);
  if (typeof payload !== "object" || payload === null) return undefined;

  const message: unknown = Reflect.get(payload, "message");
  return typeof message === "string" && message ? message : undefined;
};

/**
 * Posts the contact form and cycles the submit button label through its states.
 *
 * The server's own message is shown when it sends one — "Too many messages",
 * "Please keep the message under 5000 characters" — instead of a single generic
 * failure for every outcome.
 */
export const useSendMail = (resetFields: () => void): SendMailState => {
  const [isLoading, setIsLoading] = useState(false);
  const [buttonTitle, setButtonTitle] = useState(IDLE_LABEL);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Clear the pending label reset if the component unmounts first.
  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const sendMail = async (
    name: string,
    email: string,
    message: string
  ): Promise<void> => {
    clearTimeout(resetTimer.current);
    setIsLoading(true);
    setButtonTitle("Sending…");

    try {
      const response = await fetch("/api/sendmail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ name, email, message }),
      });

      if (response.ok) {
        setButtonTitle("Message sent!");
        resetFields();
      } else {
        setButtonTitle((await serverMessage(response)) ?? "Message not sent");
      }
    } catch (error) {
      console.error(error);
      setButtonTitle("Message not sent");
    } finally {
      setIsLoading(false);
      resetTimer.current = setTimeout(() => setButtonTitle(IDLE_LABEL), 4000);
    }
  };

  return { isLoading, buttonTitle, sendMail };
};
