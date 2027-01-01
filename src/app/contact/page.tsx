import { Crumbs, Data, Page } from "@/components/Page";
import { EnquiryForm } from "@/components/EnquiryForm";
import { contacts, offices } from "@/content/site";
import { organisation, pageMeta } from "@/lib/seo";

export const metadata = pageMeta("contact");

export default function ContactPage() {
  return (
    <Page className="solid reach">
      <Data graph={[organisation]} />
      <div className="wrap reach-grid">
        <div className="reach-side">
          <Crumbs page="contact" />
          <h1>Talk to the people who build it</h1>
          <ul className="reach-people">
            {contacts.map((c) => (
              <li key={c.tel}><a href={`tel:${c.tel}`}>+91 {c.phone}</a><strong>{c.name}</strong><span>{c.role}</span></li>
            ))}
          </ul>
          {offices.map((o) => (
            <address key={o.name}>
              <h2>{o.name}</h2>
              <p>{o.lines.join(" ")}</p>
              <a className="link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.lines.join(" "))}`} target="_blank" rel="noopener noreferrer">Open in Maps<span className="sr"> (opens in a new tab)</span></a>
            </address>
          ))}
        </div>
        <EnquiryForm />
      </div>
    </Page>
  );
}
