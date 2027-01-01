import { Atlas } from "@/components/Atlas";
import { Crumbs, NextStep, Page } from "@/components/Page";
import { Stage } from "@/components/Stage";
import { company } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("applications");

export default function ApplicationsPage() {
  return (
    <>
      <Stage scene="map" />
      <Page>
        <Atlas>
          <Crumbs page="applications" />
          <h1>Four missions over one landscape</h1>
          <p>Aerial observation, resupply, protection and communications, each shown on the same ground.</p>
        </Atlas>
        <section className="solid sectors-band" aria-labelledby="sectors-t">
          <div className="wrap">
            <h2 id="sectors-t">Sectors we work in</h2>
            <ul>{company.sectors.map((s) => <li key={s}>{s}</li>)}</ul>
            <p>Projects include customised drone solutions, government tenders, defence procurement and institutional work, in India and internationally.</p>
          </div>
        </section>
        <NextStep title="Describe the ground and the task" text="We will work back from the mission to the platform, the payload and the link it needs." also={{ label: "Find the aircraft that fits", href: "/products#find" }} />
      </Page>
    </>
  );
}
