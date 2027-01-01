import Image from "next/image";
import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <Page className="lost">
      <Image src="/media/plate-wide.webp" alt="" fill preload sizes="100vw" />
      <div className="wrap">
        <h1>Page not found</h1>
        <p>There is nothing at this address. Check the link, or start again from the homepage.</p>
        <div className="actions">
          <Link className="btn" href="/">Go to the homepage</Link>
          <Link className="link" href="/products">See the aircraft</Link>
        </div>
      </div>
    </Page>
  );
}
