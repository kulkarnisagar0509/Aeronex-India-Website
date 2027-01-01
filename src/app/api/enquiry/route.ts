import { checkEnquiry, readEnquiry, type Enquiry } from "@/lib/enquiry";

/**
 * Delivers website enquiries. Connect one of these and redeploy:
 *   RESEND_API_KEY + ENQUIRY_TO + ENQUIRY_FROM   sends an email through Resend
 *   ENQUIRY_WEBHOOK_URL                          posts the enquiry as JSON
 * With neither set it answers 503, and the form tells the visitor plainly that nothing was sent.
 */
async function deliver(e: Enquiry): Promise<"sent" | "unconfigured"> {
  const { RESEND_API_KEY: key, ENQUIRY_TO: to, ENQUIRY_FROM: from, ENQUIRY_WEBHOOK_URL: hook } = process.env;
  const signal = AbortSignal.timeout(10_000);
  let res: Response;
  if (key && to && from) {
    const line = (s: string) => s.replace(/[\r\n]+/g, " ");
    res = await fetch("https://api.resend.com/emails", {
      method: "POST", signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to: to.split(",").map((s) => s.trim()), reply_to: e.email,
        subject: `Website enquiry: ${e.interest} (${line(e.name)})`,
        text: [`Name: ${e.name}`, `Organisation: ${e.organisation || "-"}`, `Email: ${e.email}`, `Phone: ${e.phone || "-"}`, `About: ${e.interest}`, "", e.message].join("\n"),
      }),
    });
  } else if (hook) {
    res = await fetch(hook, { method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...e, receivedAt: new Date().toISOString() }) });
  } else return "unconfigured";
  if (!res.ok) throw new Error(`Enquiry delivery failed with status ${res.status}`);
  return "sent";
}

// a light brake on repeat posting. Each server instance keeps its own count.
const WINDOW = 10 * 60_000, MAX = 5;
const recent = new Map<string, number[]>();
function tooMany(who: string) {
  const now = Date.now();
  if (recent.size > 2000) recent.clear();
  const hits = (recent.get(who) ?? []).filter((t) => now - t < WINDOW);
  hits.push(now);
  recent.set(who, hits);
  return hits.length > MAX;
}

const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) return reply(415, { error: "format" });
  const body = await request.text();
  if (body.length > 20_000) return reply(413, { error: "size" });
  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    return reply(400, { error: "format" });
  }
  // people never see this field; form-filling bots complete it
  if (raw && typeof raw === "object" && (raw as Record<string, unknown>).website) return reply(400, { error: "rejected" });

  const enquiry = readEnquiry(raw);
  const problems = checkEnquiry(enquiry);
  if (Object.keys(problems).length) return reply(422, { error: "invalid", problems });
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local")) return reply(429, { error: "busy" });

  try {
    return (await deliver(enquiry)) === "sent" ? reply(200, { ok: true }) : reply(503, { error: "unconfigured" });
  } catch (err) {
    console.error(err instanceof Error ? err.message : "Enquiry delivery failed");
    return reply(502, { error: "delivery" });
  }
}
