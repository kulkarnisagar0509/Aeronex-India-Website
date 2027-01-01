import Link from "next/link";
import { contacts } from "@/content/site";
import { Still } from "./Still";

export function Contact() {
  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <Still src="/media/contact.webp" alt="Aeronex VTOL aircraft cruising at sunrise" />
      <div className="contact-copy">
        <h2 id="contact-title">Tell us what the mission needs</h2>
        <p>Start with payload, range, endurance and operating environment. We will work through the configuration with you.</p>
        <ul>
          {contacts.map((c) => (
            <li key={c.tel}>
              <a href={`tel:${c.tel}`}>+91 {c.phone}</a>
              <strong>{c.name}</strong>
              <span>{c.role}</span>
            </li>
          ))}
        </ul>
        <div className="actions"><Link className="btn" href="/contact">Send an enquiry</Link></div>
      </div>
    </section>
  );
}
