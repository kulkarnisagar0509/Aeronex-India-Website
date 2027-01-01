import { Crumbs, Data, NextStep, Page } from "@/components/Page";
import { Finder } from "@/components/Finder";
import { ProductTour } from "@/components/ProductTour";
import { aircraft, aircraftDetail, slug, specNote } from "@/content/site";
import { organisation, pageMeta, siteUrl } from "@/lib/seo";

export const metadata = pageMeta("products");

const list = {
  "@type": "ItemList",
  itemListElement: aircraft.map((a, i) => ({
    "@type": "ListItem", position: i + 1,
    item: {
      "@type": "ProductModel", name: `Aeronex ${a.name} ${a.config}`, description: `${a.text} ${aircraftDetail[i].lead}`, category: "Unmanned aerial vehicle",
      url: `${siteUrl}/products#${slug(a.name)}`, image: `${siteUrl}/media/view-${i}.webp`, manufacturer: { "@id": organisation["@id"] },
      additionalProperty: a.specs.map((s) => ({ "@type": "PropertyValue", name: s.label, value: [s.pre, s.value, s.unit].filter(Boolean).join(" ") })),
    },
  })),
};

export default function ProductsPage() {
  return (
    <Page className="solid">
      <Data graph={[organisation, list]} />
      <header className="wrap products-top">
        <Crumbs page="products" />
        <h1>Four aircraft, from 2 kg to 50 kg</h1>
        <p>Compact multirotors for survey and field tasks, heavy-lift multirotors for logistics, and fixed-wing VTOL for extended-area work.</p>
        <nav aria-label="Aircraft">
          <ul>
            {aircraft.map((a) => (
              <li key={a.name}><a href={`#${slug(a.name)}`}><b>{a.specs[0].value}</b> <small>{a.specs[0].unit}</small><span>{a.name}</span></a></li>
            ))}
          </ul>
        </nav>
      </header>
      <ProductTour />
      <section id="find" className="find" aria-labelledby="find-t">
        <div className="wrap">
          <h2 id="find-t">Find the aircraft that fits</h2>
          <p>Set what the task needs. Each bar is an aircraft&rsquo;s upper target figure; the marker is your requirement.</p>
          <Finder />
          <p className="small">{specNote} Carrying the full payload, longest endurance and greatest range at the same time is not implied.</p>
        </div>
      </section>
      <NextStep title="Need something in between?" text="Platforms are configured around the payload, communication links and ground station the task calls for." also={{ label: "How we build", href: "/capabilities" }} />
    </Page>
  );
}
