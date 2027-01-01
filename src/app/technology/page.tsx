import Image from "next/image";
import Link from "next/link";
import { Hopping, SenseSlider, Tracking } from "@/components/Diagrams";
import { Exploded } from "@/components/Exploded";
import { Crumbs, NextStep, Page } from "@/components/Page";
import { Reveal } from "@/components/Reveal";
import { technology } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("technology");

export default function TechnologyPage() {
  return (
    <Page>
      <Exploded>
        <Crumbs page="technology" />
        <h1>Every module has a defined place</h1>
        <p>{technology[5].text} <span className="more">Interfaces are recorded in control documents and proven with test documentation.</span></p>
      </Exploded>
      <Reveal>
        <section id="sensing" className="t-sense" aria-labelledby="sensing-t">
          <div className="wrap t-head">
            <h2 id="sensing-t">{technology[0].name}</h2>
            <p>{technology[0].text} Customer requirements settle the final choice.</p>
          </div>
          <SenseSlider />
        </section>

        <section id="tracking" className="wrap t-split" aria-labelledby="tracking-t">
          <div>
            <h2 id="tracking-t">{technology[1].name}</h2>
            <p>{technology[1].text}</p>
            <p>How well it works depends on sensor quality, processing hardware, lighting and flight dynamics, so each is part of the evaluation.</p>
          </div>
          <Tracking />
        </section>

        <section id="links" className="t-links" aria-labelledby="links-t">
          <div className="wrap">
            <h2 id="links-t">{technology[2].name}</h2>
            <Hopping />
            <div className="t-cols">
              <p>{technology[2].text}</p>
              <p>Every implementation has to comply with spectrum rules and is validated before use.</p>
            </div>
          </div>
        </section>

        <section id="maintainability" className="t-own" aria-labelledby="own-t">
          <figure data-open><Image data-drift src="/media/engage-4.webp" width={1000} height={1150} sizes="(max-width: 900px) 100vw, 50vw" alt="Surveillance quadcopter with hull, avionics, arms, camera and landing gear separated" /></figure>
          <div>
            <h2 id="own-t">{technology[6].name}</h2>
            <p>A system should stay serviceable long after delivery. These are planned in from the start.</p>
            <ul className="ruled"><li>Local assembly and integration</li><li>Serviceable modules</li><li>Spares planning</li><li>Configuration control</li><li>Documentation for future upgrades</li></ul>
          </div>
        </section>

        <section className="wrap t-next" aria-labelledby="ahead-t">
          <h2 id="ahead-t">In development</h2>
          <ul>
            {[technology[3], technology[4]].map((t, i) => (
              <li key={t.name}><Link href={i ? "/research#relay" : "/research#multi-uav"}><h3>{t.name}</h3><p>{t.text}</p></Link></li>
            ))}
          </ul>
        </section>
        <NextStep title="Have a sensor or radio in mind?" text="Payload, sensor and communication integration can be scoped on its own or as part of a platform study." />
      </Reveal>
    </Page>
  );
}
