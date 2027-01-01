import type { Metadata } from "next";
import { About } from "@/components/About";
import { AircraftShowcase } from "@/components/AircraftShowcase";
import { Compare } from "@/components/Compare";
import { Contact } from "@/components/Contact";
import { Engage } from "@/components/Engage";
import { Hero } from "@/components/Hero";
import { Missions } from "@/components/Missions";
import { Data, Page } from "@/components/Page";
import { Process } from "@/components/Process";
import { Stage } from "@/components/Stage";
import { Technology } from "@/components/Technology";
import { organisation, siteUrl } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <Data graph={[organisation, { "@type": "WebSite", name: "Aeronex India", url: siteUrl, publisher: { "@id": organisation["@id"] } }]} />
      <Stage />
      <Page>
        <Hero />
        <About />
        <AircraftShowcase />
        <Compare />
        <Technology />
        <Process />
        <Missions />
        <Engage />
        <Contact />
      </Page>
    </>
  );
}
