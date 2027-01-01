import Image from "next/image";
import Link from "next/link";
import { Crumbs, Data, NextStep, Page } from "@/components/Page";
import { Reveal } from "@/components/Reveal";
import { company, contacts, offices, principle, strengths } from "@/content/site";
import { organisation, pageMeta } from "@/lib/seo";

export const metadata = pageMeta("about");

export default function AboutPage() {
  return (
    <Page>
      <Data graph={[organisation]} />
      <Reveal>
        <header className="about-top">
          <Image src="/media/contact.webp" alt="Aeronex fixed-wing VTOL aircraft in cruise above ridges at sunrise" fill preload sizes="100vw" />
          <div className="wrap">
            <Crumbs page="about" />
            <h1>Built in Kopargaon, for the field</h1>
            <p>{company.name} is an indigenous UAV systems and integration company based in Kopargaon, near Shirdi, Maharashtra.</p>
          </div>
        </header>

        <section className="wrap intro" aria-labelledby="intro-t">
          <h2 id="intro-t">What we bring together</h2>
          <div>
            <p className="big">Airframe integration, flight-control systems, payload interfaces, ground-control workflows and operator-focused mission planning, in one company.</p>
            <p>{company.scope}</p>
          </div>
        </section>

        <section className="purpose" aria-label="Vision and mission">
          <figure data-open><Image data-drift src="/media/engage-1.webp" width={1000} height={1150} sizes="(max-width: 900px) 100vw, 46vw" alt="Stabilised camera beneath the surveillance quadcopter" /></figure>
          <div>
            <h2>Vision</h2>
            <p>Mission-oriented aerial platforms for defence, security, logistics and field support, designed and integrated in India.</p>
            <h2>Mission</h2>
            <p>To create adaptable, maintainable systems with clear performance evidence and a practical path from integration to operational use.</p>
          </div>
        </section>

        <section className="wrap creed" aria-labelledby="creed-t">
          <h2 id="creed-t">{principle.title}</h2>
          <p>{principle.text}</p>
          <dl>{strengths.map((s) => <div key={s.name}><dt>{s.name}</dt><dd>{s.text}</dd></div>)}</dl>
          <p><Link className="link" href="/capabilities">See how a system is built</Link></p>
        </section>

        <section className="wrap people" aria-labelledby="people-t">
          <h2 id="people-t">Who you will speak to</h2>
          <ul>
            {contacts.map((c) => (
              <li key={c.tel}>
                <h3>{c.name}</h3>
                <p>{c.role}</p>
                <a href={`tel:${c.tel}`}>+91 {c.phone}</a>
              </li>
            ))}
          </ul>
        </section>

        <section className="wrap places" aria-labelledby="places-t">
          <h2 id="places-t">Where we work</h2>
          {offices.map((o) => (
            <address key={o.name}>
              <h3>{o.name}</h3>
              <p>{o.lines.join(" ")}</p>
              <a className="link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.lines.join(" "))}`} target="_blank" rel="noopener noreferrer">Open in Maps<span className="sr"> (opens in a new tab)</span></a>
            </address>
          ))}
        </section>
        <NextStep title="Bring us a requirement" text="Payload, range, endurance and the place it has to fly are enough to begin." also={{ label: "See the aircraft", href: "/products" }} />
      </Reveal>
    </Page>
  );
}
