"use client";
import { contacts } from "@/content/site";

/** Last resort if a page fails in the browser: the way back and a phone number still work. */
export default function PageError({ retry }: { error: Error; retry: () => void }) {
  return (
    <main id="main" tabIndex={-1} className="lost solid">
      <div className="wrap">
        <h1>This page did not load properly</h1>
        <p>Try again. If it keeps happening, call us on <a href={`tel:${contacts[0].tel}`}>+91 {contacts[0].phone}</a>.</p>
        <button className="btn" onClick={retry}>Try again</button>
      </div>
    </main>
  );
}
