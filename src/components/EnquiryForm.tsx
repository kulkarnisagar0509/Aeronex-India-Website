"use client";
import { useEffect, useRef, useState } from "react";
import { contacts } from "@/content/site";
import { checkEnquiry, interests, readEnquiry, type Enquiry, type Problems } from "@/lib/enquiry";

const FIELDS: { key: Exclude<keyof Enquiry, "interest" | "message">; label: string; type: string; auto: string; optional?: boolean }[] = [
  { key: "name", label: "Name", type: "text", auto: "name" },
  { key: "organisation", label: "Organisation", type: "text", auto: "organization", optional: true },
  { key: "email", label: "Email", type: "email", auto: "email" },
  { key: "phone", label: "Phone", type: "tel", auto: "tel", optional: true },
];
const FAILED: Record<string, string> = {
  unconfigured: "Your enquiry was not sent: the online form is not connected yet.",
  busy: "Your enquiry was not sent: there have been several from this connection in the last few minutes.",
  delivery: "Your enquiry was not sent: our mail service did not accept it.",
  offline: "Your enquiry was not sent: the connection failed.",
};

export function EnquiryForm() {
  const form = useRef<HTMLFormElement>(null), done = useRef<HTMLHeadingElement>(null), fail = useRef<HTMLDivElement>(null);
  const [problems, setProblems] = useState<Problems>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  // product pages link here with the aircraft already chosen
  useEffect(() => {
    const i = new URLSearchParams(location.search).get("about");
    const pick = form.current?.elements.namedItem("interest") as HTMLSelectElement | null;
    if (i && pick && interests[+i]) pick.value = interests[+i];
  }, []);
  useEffect(() => {
    if (state === "sent") done.current?.focus();
  }, [state]);
  useEffect(() => {
    if (error) fail.current?.focus();
  }, [error]);

  const read = () => readEnquiry(Object.fromEntries(new FormData(form.current!)));
  const show = (p: Problems) => {
    setProblems(p);
    const first = Object.keys(p)[0];
    if (first) (form.current!.elements.namedItem(first) as HTMLElement).focus();
  };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    setError("");
    setCopied(false);
    const enquiry = read(), found = checkEnquiry(enquiry);
    if (Object.keys(found).length) return show(found);
    setProblems({});
    setState("sending");
    try {
      const website = (form.current!.elements.namedItem("website") as HTMLInputElement).value;
      const res = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...enquiry, website }) });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) return setState("sent");
      setState("idle");
      if (res.status === 422 && body.problems) return show(body.problems);
      setError(FAILED[body.error] ?? "Your enquiry was not sent: something went wrong at our end.");
    } catch {
      setState("idle");
      setError(FAILED.offline);
    }
  }
  async function copy() {
    const e = read();
    const text = [`Name: ${e.name}`, `Organisation: ${e.organisation || "-"}`, `Email: ${e.email}`, `Phone: ${e.phone || "-"}`, `About: ${e.interest}`, "", e.message].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      (form.current!.elements.namedItem("message") as HTMLTextAreaElement).select();
    }
  }

  if (state === "sent")
    return (
      <div className="sent" role="status">
        <h2 ref={done} tabIndex={-1}>Enquiry sent</h2>
        <p>Thank you. We have your message and will reply to the email address you gave.</p>
        <button className="link" onClick={() => setState("idle")}>Send another enquiry</button>
      </div>
    );

  const attrs = (k: keyof Enquiry) => ({
    id: `f-${k}`, name: k, "aria-invalid": !!problems[k], "aria-describedby": problems[k] ? `e-${k}` : undefined,
    onChange: () => problems[k] && setProblems({ ...problems, [k]: undefined }),
  });
  const note = (k: keyof Enquiry) => problems[k] && <p id={`e-${k}`} className="field-error">{problems[k]}</p>;
  return (
    <form ref={form} className="form" onSubmit={send} noValidate>
      <h2>Send an enquiry</h2>
      {FIELDS.map((f) => (
        <div key={f.key} className="field">
          <label htmlFor={`f-${f.key}`}>{f.label}{f.optional && <small> (optional)</small>}</label>
          <input {...attrs(f.key)} type={f.type} autoComplete={f.auto} required={!f.optional} />
          {note(f.key)}
        </div>
      ))}
      <div className="field wide">
        <label htmlFor="f-interest">What is it about?</label>
        <select {...attrs("interest")} defaultValue="" required>
          <option value="" disabled>Choose one</option>
          {interests.map((o) => <option key={o}>{o}</option>)}
        </select>
        {note("interest")}
      </div>
      <div className="field wide">
        <label htmlFor="f-message">What does the mission need?</label>
        <p id="h-message" className="field-help">Payload, range, endurance and operating environment are a good start. Please leave out classified or sensitive details.</p>
        <textarea {...attrs("message")} aria-describedby={problems.message ? "e-message h-message" : "h-message"} rows={6} required />
        {note("message")}
      </div>
      <div className="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {error && (
        <div ref={fail} className="failed wide" role="alert" tabIndex={-1}>
          <strong>{error}</strong>
          <p>What you wrote is still here. You can copy it, or call {contacts[0].name} on <a href={`tel:${contacts[0].tel}`}>+91 {contacts[0].phone}</a>.</p>
          <button type="button" className="link" onClick={copy}>{copied ? "Copied" : "Copy my enquiry"}</button>
        </div>
      )}
      <div className="wide"><button className="btn" disabled={state === "sending"}>{state === "sending" ? "Sending" : "Send enquiry"}</button></div>
    </form>
  );
}
