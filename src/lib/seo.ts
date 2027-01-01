import type { Metadata } from "next";
import { company, contacts, offices, pages, type PageKey } from "@/content/site";

/** Set NEXT_PUBLIC_SITE_URL to the live domain; canonical links, the sitemap and share images all follow it. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

export function pageMeta(key: PageKey, more: Metadata = {}): Metadata {
  const { path, title, description, image } = pages[key];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: company.name, locale: "en_IN", url: path, title: `${title} | ${company.name}`, description, images: [{ url: image, width: 1200, height: 630, alt: "" }] },
    twitter: { card: "summary_large_image" },
    ...more,
  };
}

export const organisation = {
  "@type": "Organization",
  "@id": `${siteUrl}/#organisation`,
  name: company.name,
  legalName: company.legalName,
  url: siteUrl,
  logo: `${siteUrl}/brand/logo-horizontal-navy.svg`,
  description: company.statement,
  address: { "@type": "PostalAddress", streetAddress: offices[0].lines[0].replace(/,$/, ""), addressLocality: "Kopargaon", postalCode: "423601", addressRegion: "Maharashtra", addressCountry: "IN" },
  contactPoint: contacts.map((c) => ({ "@type": "ContactPoint", name: c.name, telephone: c.tel, contactType: c.role })),
};
export const crumbs = (key: PageKey) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, pages[key]].map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, item: siteUrl + p.path })),
});
