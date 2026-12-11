"use client";

import { useState } from "react";
import { formatMessage } from "@/lib/ui-strings";
import { track } from "@/lib/shipsite-events";
import { PROMPT_CATEGORIES } from "@/lib/minellion-record";

type Strings = Record<string, string>;

/** The site's contact form: posts to the site's own Worker and says whether the message was stored. */
export function ContactForm({ t }: { t: Strings }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  /* A report link from a day's row arrives with the date and prompt: start the message with them. */
  useState(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    const date = q.get("date");
    const prompt = q.get("prompt");
    if (!date || !prompt) return;
    setMessage(formatMessage(t.digReportPrefill, { date, prompt }));
  });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: (form.elements.namedItem("name") as HTMLInputElement).value,
          email: (form.elements.namedItem("email") as HTMLInputElement).value,
          message,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { sent?: boolean };
      if (!data.sent) throw new Error("not-stored");
      setState("sent");
      /* A report about a day's answer (a link from a row) is the plan's answer_report event. */
      const q = new URLSearchParams(window.location.search);
      const date = q.get("date");
      const prompt = q.get("prompt");
      if (date && prompt) track("answer_report", { date, prompt_no: PROMPT_CATEGORIES.indexOf(prompt as never) + 1 });
      setMessage("");
      form.reset();
    } catch {
      setState("error");
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit}>
      <div className="contact-fields">
        <label className="contact-field">
          <span>{t.contactNameLabel}</span>
          <input name="name" type="text" autoComplete="name" />
        </label>
        <label className="contact-field">
          <span>{t.contactEmailLabel}</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
      </div>
      <label className="contact-field">
        <span>{t.contactMessageLabel}</span>
        <textarea name="message" rows={6} required minLength={10} value={message} onChange={(e) => setMessage(e.target.value)} />
      </label>
      <p className="contact-hint">{t.contactHint}</p>
      <div className="contact-submit">
        <button className="ss-primary" type="submit" aria-busy={state === "sent" ? undefined : state === "sending"}>
          {state === "sending" ? t.contactSending : t.contactSend}
        </button>
        <p data-shipsite-status role="status" aria-live="polite" className="contact-status">
          {state === "sent" ? t.contactSent : state === "error" ? t.contactError : ""}
        </p>
      </div>
      <input type="hidden" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    </form>
  );
}
