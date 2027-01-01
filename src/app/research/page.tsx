import Image from "next/image";
import Link from "next/link";
import { RelayDemo, SwarmDemo } from "@/components/Diagrams";
import { Crumbs, NextStep, Page } from "@/components/Page";
import { Reveal } from "@/components/Reveal";
import { criteria, technology } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("research");

export default function ResearchPage() {
  return (
    <Page>
      <Reveal>
        <header className="r-top">
          <Image src="/media/swarm.webp" alt="Five surveillance quadcopters flying in formation" fill preload sizes="100vw" />
          <div className="wrap">
            <Crumbs page="research" />
            <h1>One aircraft is the start</h1>
            <p>Our development direction covers coordinated multi-drone concepts, relay aircraft, day and night sensing and object tracking. The work on this page is at concept stage.</p>
          </div>
        </header>

        <section id="multi-uav" className="wrap r-swarm" aria-labelledby="swarm-t">
          <div className="t-head">
            <h2 id="swarm-t">{technology[3].name}</h2>
            <p>{technology[3].text}</p>
          </div>
          <SwarmDemo />
        </section>

        <section id="relay" className="r-relay" aria-labelledby="relay-t">
          <div className="wrap">
            <div>
              <h2 id="relay-t">{technology[4].name}</h2>
              <p>{technology[4].text}</p>
              <p>Hills and ridges block radio. A relay above them gives both sides something they can see.</p>
              <p className="small">The diagram shows the principle only. It is not performance data.</p>
            </div>
            <RelayDemo />
          </div>
        </section>

        <section className="wrap r-proof" aria-labelledby="proof-t">
          <h2 id="proof-t">When a concept counts as ready</h2>
          <div>
            <p>A concept becomes a configuration once it has been measured. We assess each one on the same six points.</p>
            <ul>{criteria.map((c) => <li key={c}>{c}</li>)}</ul>
            <p><Link className="link" href="/capabilities">How testing and evaluation work</Link></p>
          </div>
        </section>
        <NextStep title="Research with us" text="We take part in research collaborations, institutional projects and technology partnerships." action="Propose a collaboration" href="/contact?about=9" also={{ label: "Current technology", href: "/technology" }} />
      </Reveal>
    </Page>
  );
}
