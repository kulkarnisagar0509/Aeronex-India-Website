import Image from "next/image";
import Link from "next/link";
import { company, contacts, offices, pages } from "@/content/site";

export function Footer() {
  return (
    <footer className="footer solid">
      <Image className="footer-fleet" src="/media/fleet.webp" width={2400} height={900} sizes="(max-width: 900px) 220vw, 100vw" alt="The four Aeronex aircraft side by side: surveillance, payload dropping, VTOL and heavy logistics" />
      <div className="footer-body">
        <div className="footer-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="footer-logo" src="/brand/logo-horizontal-white.svg" width={660} height={100} alt="Aeronex India" loading="lazy" />
          <nav aria-label="Footer">
            <Link href="/">Home</Link>
            {Object.values(pages).map((p) => <Link key={p.path} href={p.path}>{p.name}</Link>)}
          </nav>
        </div>
        <div className="footer-grid">
          {offices.map((o) => (
            <address key={o.name}>
              <h2>{o.name}</h2>
              <p>{o.lines.join(" ")}</p>
            </address>
          ))}
          {contacts.map((c) => (
            <div key={c.tel}>
              <h2>{c.name}</h2>
              <a className="footer-phone" href={`tel:${c.tel}`}>+91 {c.phone}</a>
            </div>
          ))}
        </div>
        <p className="copyright">© {new Date().getFullYear()} {company.legalName}. All rights reserved.</p>
      </div>
    </footer>
  );
}
