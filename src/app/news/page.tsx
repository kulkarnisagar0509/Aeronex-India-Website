import Link from "next/link";
import { Crumbs, Page } from "@/components/Page";
import { contacts, news } from "@/content/site";
import { pageMeta } from "@/lib/seo";

// an empty page has nothing for search engines yet; indexing starts with the first announcement
export const metadata = pageMeta("news", news.length ? {} : { robots: { index: false, follow: true } });

const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function NewsPage() {
  return (
    <Page className="solid news">
      <div className="wrap">
        <Crumbs page="news" />
        <h1>News and updates</h1>
        {news.length ? (
          <ol className="news-list">
            {news.map((n) => (
              <li key={n.date + n.title}>
                <time dateTime={n.date}>{day(n.date)}</time>
                <div><h2>{n.href ? <a href={n.href}>{n.title}</a> : n.title}</h2><p>{n.text}</p></div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="news-none">
            <svg viewBox="0 0 400 200" aria-hidden="true"><path className="d-rule" d="M0 150 H400" /><path className="d-faint" strokeDasharray="4 7" d="M20 150 C110 150 120 60 200 60 S300 60 380 60" /><g className="d-craft" transform="translate(200 60)"><path d="M-30 -7 H-10 M10 -7 H30 M-20 -7 V0 M20 -7 V0 M-20 0 H20 M-8 0 L-5 9 H5 L8 0" /></g></svg>
            <div>
              <h2>No announcements yet</h2>
              <p>Company news will appear here when there is something to report. For press or procurement questions, call {contacts[0].name} on <a href={`tel:${contacts[0].tel}`}>+91 {contacts[0].phone}</a>.</p>
              <div className="actions"><Link className="btn" href="/contact">Contact us</Link><Link className="link" href="/products">See the aircraft</Link></div>
            </div>
          </div>
        )}
      </div>
    </Page>
  );
}
