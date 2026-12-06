import { useState } from "react";

export const IDLE_LABEL = "Send Message";

interface SendMailState {
  isLoading: boolean;
  buttonTitle: string;
  sendMail: (name: string, email: string, message: string) => Promise<void>;
}

/** Posts the contact form and cycles the submit button label through its states. */
export const useSendMail = (resetFields: () => void): SendMailState => {
  const [isLoading, setIsLoading] = useState(false);
  const [buttonTitle, setButtonTitle] = useState(IDLE_LABEL);

  const sendMail = async (
    name: string,
    email: string,
    message: string
  ): Promise<void> => {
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
        setButtonTitle("Message not sent");
      }
    } catch (error) {
      console.error(error);
      setButtonTitle("Message not sent");
    } finally {
      setIsLoading(false);
      setTimeout(() => setButtonTitle(IDLE_LABEL), 2500);
    }
  };

  return { isLoading, buttonTitle, sendMail };
};
