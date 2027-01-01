import Image from "next/image";
import { Crumbs, NextStep, Page } from "@/components/Page";
import { Reveal } from "@/components/Reveal";
import { capabilities, engagement, focus, offices, stages } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("capabilities");

export default function CapabilitiesPage() {
  return (
    <Page>
      <Reveal>
        <header className="wrap cap-top">
          <Crumbs page="capabilities" />
          <Image className="cap-plan" src="/media/plan.webp" width={1000} height={1000} sizes="(max-width: 900px) 90vw, 44vw" alt="Line drawing of the heavy logistics aircraft from above" preload />
          <h1>From the first requirement to the last spare part</h1>
          <p>We design, develop, manufacture, assemble, integrate, test and maintain unmanned aircraft and the equipment that goes with them.</p>
        </header>

        <ul className="wrap cap-list" aria-label="What we do">
          {capabilities.map((c) => (
            <li key={c.name}>
              <figure><Image src={c.image} width={1000} height={1150} sizes="(max-width: 900px) 40vw, 22vw" alt="" /></figure>
              <h2>{c.name}</h2>
              <p>{c.text}</p>
            </li>
          ))}
        </ul>

        <section className="cap-focus" aria-labelledby="focus-t">
          <div className="wrap">
            <h2 id="focus-t">Where the work is focused</h2>
            <dl>{focus.map((f) => <div key={f.name}><dt>{f.name}</dt>{f.items.map((i) => <dd key={i}>{i}</dd>)}</div>)}</dl>
          </div>
        </section>

        <section className="wrap cap-stages" aria-labelledby="stages-t">
          <div className="cap-stages-head">
            <h2 id="stages-t">What each stage settles</h2>
            <p>Five stages, each with its own checks before the next begins.</p>
          </div>
          <ol data-run>
            {stages.map((s) => (
              <li key={s.name}>
                <h3>{s.name}</h3>
                <p>{s.text}</p>
                <ul>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
              </li>
            ))}
          </ol>
        </section>

        <section className="cap-site" aria-labelledby="site-t">
          <div className="wrap">
            <div><h2 id="site-t">The factory</h2><address>{offices[1].lines.join(" ")}</address></div>
            <div><h2>Ways to engage</h2><ul className="ruled">{engagement.map((e) => <li key={e.name}>{e.name}</li>)}</ul></div>
          </div>
        </section>
        <NextStep title="Start with a configuration study" text="Tell us the payload, the distance and the conditions. We will set out what the aircraft has to be." also={{ label: "See the aircraft", href: "/products" }} />
      </Reveal>
    </Page>
  );
}
