import Link from "next/link";
import { ViewTransition } from "react";
import { pages, type PageKey } from "@/content/site";
import { crumbs } from "@/lib/seo";

/** Page shell: the landmark, and a short hand-over between pages where the browser supports it. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <main id="main" tabIndex={-1} className={className}>{children}</main>
    </ViewTransition>
  );
}

/** Structured data for search engines. */
export function Data({ graph }: { graph: object[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function Crumbs({ page }: { page: PageKey }) {
  return (
    <>
      <Data graph={[crumbs(page)]} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li aria-current="page">{pages[page].name}</li>
        </ol>
      </nav>
    </>
  );
}

/** Closing call to action. Each page words its own. */
export function NextStep({ title, text, action = "Send an enquiry", href = "/contact", also }: { title: string; text: string; action?: string; href?: string; also?: { label: string; href: string } }) {
  return (
    <section className="next solid">
      <div className="wrap next-grid">
        <h2>{title}</h2>
        <div>
          <p>{text}</p>
          <div className="actions">
            <Link className="btn" href={href}>{action}</Link>
            {also && <Link className="link" href={also.href}>{also.label}</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}
