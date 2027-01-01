/** Enquiry rules, shared by the form and the endpoint so both always agree. */
export const interests = [
  "Surveillance quadcopter", "Payload dropping hexacopter", "Fixed-wing VTOL", "Heavy logistics multirotor",
  "Platform evaluation or configuration study", "Payload, sensor or communication integration", "Ground-control and telemetry integration",
  "Prototype development or trials", "Maintenance and operator familiarisation", "Research or technology partnership", "Something else",
] as const;

export interface Enquiry { name: string; organisation: string; email: string; phone: string; interest: string; message: string }
export type Problems = Partial<Record<keyof Enquiry, string>>;

const LIMITS: Record<keyof Enquiry, number> = { name: 100, organisation: 150, email: 200, phone: 30, interest: 80, message: 4000 };

export function readEnquiry(raw: unknown): Enquiry {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const text = (k: keyof Enquiry) => (typeof r[k] === "string" ? (r[k] as string).trim() : "");
  return { name: text("name"), organisation: text("organisation"), email: text("email"), phone: text("phone"), interest: text("interest"), message: text("message") };
}

export function checkEnquiry(e: Enquiry): Problems {
  const p: Problems = {};
  if (!e.name) p.name = "Enter your name.";
  if (!e.email) p.email = "Enter an email address so we can reply.";
  else if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(e.email)) p.email = "Check the email address. It should look like name@example.com.";
  if (e.phone && (!/^[+\d][\d\s().-]*$/.test(e.phone) || !/^\d{7,15}$/.test(e.phone.replace(/\D/g, "")))) p.phone = "Check the phone number. Use digits, with the country code if outside India.";
  if (!(interests as readonly string[]).includes(e.interest)) p.interest = "Choose what the enquiry is about.";
  if (e.message.length < 20) p.message = e.message ? "Add a little more detail, at least 20 characters." : "Tell us what you need.";
  for (const k of Object.keys(LIMITS) as (keyof Enquiry)[]) if (e[k].length > LIMITS[k]) p[k] = `Keep this under ${LIMITS[k]} characters.`;
  return p;
}
