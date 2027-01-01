/**
 * All public copy lives here. Every fact is taken from "Website Data":
 * the company profile PDF, Data.txt and the logo file. Figures are targets, as the profile states.
 */
export const company = {
  name: "Aeronex India",
  legalName: "Aeronex India LLP",
  statement:
    "Aeronex India is an indigenous UAV systems and integration company. We bring airframes, flight control, payloads, ground control and mission planning together into aircraft for defence, security, logistics and field support.",
  scope:
    "The work covers design, development, manufacture, assembly, integration, testing and maintenance of unmanned aircraft and their equipment, including customised systems, government tenders, defence procurement and research collaborations, in India and internationally.",
  objective:
    "Our objective is adaptable, maintainable systems with clear performance evidence and a practical path from integration to operational use.",
  sectors: ["Defence", "Aerospace", "Government", "Industrial", "Agricultural", "Commercial"],
};

export interface NavItem { label: string; href: string; children?: { label: string; href: string; note?: string }[] }
export const nav: NavItem[] = [
  { label: "About us", href: "/about", children: [
    { label: "The company", href: "/about", note: "Objective, approach and people" },
    { label: "Capabilities", href: "/capabilities", note: "Design through to maintenance" },
    { label: "News and updates", href: "/news", note: "Company announcements" },
  ] },
  { label: "Products", href: "/products", children: [
    { label: "Surveillance", href: "/products#surveillance", note: "Quadcopter, up to 2 kg" },
    { label: "Payload dropping", href: "/products#payload-dropping", note: "Hexacopter, up to 10 kg" },
    { label: "VTOL", href: "/products#vtol", note: "Fixed-wing VTOL, up to 5 kg" },
    { label: "Heavy logistics", href: "/products#heavy-logistics", note: "Multirotor, up to 50 kg" },
    { label: "Find the right aircraft", href: "/products#find", note: "Match payload, endurance and range" },
  ] },
  { label: "Technology", href: "/technology", children: [
    { label: "Systems integration", href: "/technology", note: "Sensing, links, payloads and avionics" },
    { label: "Research and development", href: "/research", note: "Multi-UAV and airborne relay concepts" },
  ] },
  { label: "Applications", href: "/applications", children: [
    { label: "ISR and survey", href: "/applications#isr-and-survey" },
    { label: "Field logistics", href: "/applications#field-logistics" },
    { label: "Force protection support", href: "/applications#force-protection-support" },
    { label: "Network extension", href: "/applications#network-extension" },
  ] },
];

export type Spec = { label: string; pre?: string; value: string; unit: string };
export const aircraft: { name: string; config: string; text: string; specs: Spec[]; alt: string }[] = [
  {
    name: "Surveillance",
    config: "Quadcopter",
    text: "A compact multirotor for survey and field tasks, carrying a stabilised camera beneath a folding carbon airframe.",
    specs: [
      { label: "Payload capacity", pre: "Up to", value: "2", unit: "kg" },
      { label: "Endurance target", pre: "Up to", value: "50", unit: "min" },
      { label: "Operating range target", value: "8–10", unit: "km" },
    ],
    alt: "Aeronex surveillance quadcopter with under-slung camera",
  },
  {
    name: "Payload dropping",
    config: "Hexacopter",
    text: "A six-rotor aircraft that carries under-slung payloads and releases them over the mission area.",
    specs: [
      { label: "Payload capacity", pre: "Up to", value: "10", unit: "kg" },
      { label: "Endurance target", value: "25–30", unit: "min" },
      { label: "Operating range target", value: "8–10", unit: "km" },
    ],
    alt: "Aeronex payload dropping hexacopter with two payload stations",
  },
  {
    name: "VTOL",
    config: "Fixed-wing VTOL",
    text: "Takes off vertically, then flies on the wing for extended-area surveillance and payload dropping.",
    specs: [
      { label: "Payload capacity", pre: "Up to", value: "5", unit: "kg" },
      { label: "Endurance target", value: "2–3", unit: "hours" },
      { label: "Operating range target", pre: "Up to", value: "25", unit: "km" },
    ],
    alt: "Aeronex fixed-wing VTOL aircraft with four lift rotors",
  },
  {
    name: "Heavy logistics",
    config: "Multirotor",
    text: "The heavy lifter. Moves equipment and supplies over short distances to locations that are hard to reach.",
    specs: [
      { label: "Payload capacity", pre: "Up to", value: "50", unit: "kg" },
      { label: "Endurance target", value: "20–25", unit: "min" },
      { label: "Operating range target", value: "2–3", unit: "km" },
    ],
    alt: "Aeronex heavy logistics multirotor with cargo case",
  },
];
export const specNote =
  "Figures are intended platform specifications. Final configuration, performance and availability are validated through engineering tests, acceptance trials and applicable approvals.";

/** Side-by-side comparison. Same order as each aircraft's specs; scale holds the upper figures in one common unit (kg, minutes, km). */
export const measures = [
  { short: "Payload", name: "Payload capacity", scale: [2, 10, 5, 50] },
  { short: "Endurance", name: "Endurance target", scale: [50, 30, 180, 25] },
  { short: "Range", name: "Operating range target", scale: [10, 10, 25, 3] },
];

export const technology = [
  { name: "Day and night surveillance", text: "Integration pathways for daylight EO cameras and, where specified, low-light or thermal sensors. The sensor is chosen for detection range, stabilisation and environment." },
  { name: "Object tracking and operator aids", text: "Video-assisted object tracking, geo-tagging and operator alerts that support situational awareness." },
  { name: "Frequency agility and link resilience", text: "Communication architecture evaluated for frequency agility, interference awareness, link monitoring and fail-safe behaviour." },
  { name: "Swarm and multi-\u2060UAV concepts", text: "Concepts for coordinated mission planning, telemetry exchange, health monitoring and task allocation, with human supervision and clear abort and recovery logic." },
  { name: "Airborne relay", text: "A dedicated relay aircraft concept that extends line-of-sight communications between field teams, ground stations and other aircraft." },
  { name: "Modular payload and avionics", text: "Structured integration of flight controller, navigation sensors, power distribution, payload interfaces, data links and ground-control software." },
  { name: "Indigenous design and maintainability", text: "Local assembly and integration, serviceable modules, spares planning and configuration control, so the system can be owned and upgraded over its life." },
];

export const principle = {
  title: "Mission capability should be demonstrated, not assumed.",
  text: "We assess each configuration against measurable criteria: flight safety, payload performance, communication quality, environmental limits, maintainability and operator workload.",
};
export const strengths = [
  { name: "Mission-focused", text: "Platforms matched to payload, endurance and operating area." },
  { name: "Modular systems", text: "Configurable payload bays, camera mounts, communication links and ground-station workflows." },
  { name: "Indigenous integration", text: "Local integration, maintainability, documentation and upgrade pathways." },
  { name: "Field support", text: "Configuration, acceptance checks, operator familiarisation and maintenance planning." },
];
export const process = [
  { name: "Requirement definition", text: "Mission profile, payload mass, operating radius, endurance, environment, data needs and safety constraints." },
  { name: "System architecture", text: "Airframe, propulsion and power budget, flight-control stack, navigation, communication and payload interfaces." },
  { name: "Integration and verification", text: "Fit checks, configuration review, bench testing, software validation and documented acceptance criteria." },
  { name: "Flight evaluation", text: "Progressive test plan, flight envelope checks, telemetry review and contingency validation." },
  { name: "Training and sustainment", text: "Operator familiarisation, maintenance procedures, spares strategy and controlled updates." },
];

export const missions = [
  { name: "ISR and survey", text: "Aerial observation, route and area survey, mapping support and day and night situational awareness.", alt: "Contour map with a survey aircraft flying parallel lines", labels: ["Survey aircraft", "Start of survey"] },
  { name: "Field logistics", text: "Short-range movement of approved equipment and supplies to hard-to-reach locations.", alt: "Contour map with a delivery route from a field base up to a plateau", labels: ["Field base", "Delivery point"] },
  { name: "Force protection support", text: "Remote observation and stand-off assessment using suitable sensors and mission-approved payloads.", alt: "Contour map with an aircraft observing the ground around a protected site", labels: ["Protected site", "Observation aircraft"] },
  { name: "Network extension", text: "Airborne relay concepts that help extend communications coverage where line of sight is constrained.", alt: "Contour map with a relay aircraft linking two stations across a ridge", labels: ["Field team", "Ground station", "Relay aircraft"] },
];

export const engagement = [
  { name: "Platform evaluation and configuration studies" },
  { name: "Payload, sensor and communication integration" },
  { name: "Ground-control and telemetry workflow integration" },
  { name: "Prototype development and controlled trials" },
  { name: "Maintenance planning, documentation and operator familiarisation" },
];

export const contacts = [
  { name: "Dignesh Ajmera", role: "Lead Business Development", phone: "91568 72109", tel: "+919156872109" },
  { name: "Ayush Ajmera", role: "Lead Operations and Development", phone: "93074 68564", tel: "+919307468564" },
];
export const offices = [
  { name: "Registered office", lines: ["Dhanrata Niwas, Gurudwara Road,", "Kopargaon, Dist. Ahilyanagar 423601,", "Maharashtra, India"] },
  { name: "Factory office", lines: ["Survey No. 384/5, Nagar-Manmad Road (Tinchari),", "Kokamthan, Tal. Kopargaon, Dist. Ahilyanagar 423601,", "Maharashtra, India"] },
];

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/* ------------------------------------------------------------------ inner pages */

export const pages = {
  about: { path: "/about", name: "About us", title: "About us", description: "Aeronex India is an indigenous UAV systems and integration company based in Kopargaon, near Shirdi, Maharashtra. Its objective, engineering approach and people.", image: "/media/og-about.jpg" },
  products: { path: "/products", name: "Products", title: "UAV platforms", description: "Four unmanned aircraft from Aeronex India: surveillance quadcopter, payload dropping hexacopter, fixed-wing VTOL and a heavy logistics multirotor for up to 50 kg.", image: "/media/og-products.jpg" },
  technology: { path: "/technology", name: "Technology", title: "Technology and systems integration", description: "Day and night sensing, object tracking, link resilience and modular avionics, integrated and documented by Aeronex India.", image: "/media/og-technology.jpg" },
  applications: { path: "/applications", name: "Applications", title: "Defence applications", description: "Where Aeronex India aircraft work: ISR and survey, field logistics, force protection support and network extension.", image: "/media/og-applications.jpg" },
  capabilities: { path: "/capabilities", name: "Capabilities", title: "Capabilities", description: "Design, development, manufacture, assembly, integration, testing and maintenance of unmanned aircraft, from requirement to field-ready system.", image: "/media/og-capabilities.jpg" },
  research: { path: "/research", name: "Research and development", title: "Research and development", description: "The Aeronex India development direction: coordinated multi-UAV concepts, airborne relay, day and night sensing and object tracking.", image: "/media/og-research.jpg" },
  news: { path: "/news", name: "News and updates", title: "News and updates", description: "Announcements from Aeronex India.", image: "/media/og.jpg" },
  contact: { path: "/contact", name: "Contact us", title: "Contact us", description: "Talk to Aeronex India about a platform evaluation, payload integration or a custom configuration. Phone contacts, office addresses and an enquiry form.", image: "/media/og-contact.jpg" },
} as const;
export type PageKey = keyof typeof pages;

/** Longer product copy. Same order as `aircraft`. */
export const aircraftDetail = [
  {
    lead: "Small enough for survey and field tasks, with the longest hover time of our multirotors.",
    fit: ["Aerial observation", "Route and area survey", "Mapping support"],
    build: [["Airframe", "Four folding carbon arms on a faceted hull"], ["Payload", "Stabilised camera on an under-slung mount"], ["Sensing", "Daylight EO; low-light or thermal where specified"]],
  },
  {
    lead: "Six rotors and two under-slung stations, for carrying a payload out and releasing it.",
    fit: ["Payload release over the mission area", "Mission-approved payloads"],
    build: [["Airframe", "Six arms around a central hull"], ["Payload", "Two under-slung stations"], ["Integration", "Payload interface set to the approved load"]],
  },
  {
    lead: "Lifts off like a multirotor and cruises on a wing. Hours in the air where a multirotor has minutes.",
    fit: ["Extended-area surveillance", "Payload dropping at longer range"],
    build: [["Airframe", "High wing with a T-tail"], ["Lift", "Four rotors on two booms, for vertical take-off and landing"], ["Payload", "Surveillance and payload dropping roles"]],
  },
  {
    lead: "Up to 50 kg in one lift, over the last few kilometres to a location that is hard to reach.",
    fit: ["Field logistics", "Approved equipment and supplies"],
    build: [["Airframe", "Four arms, each with an upper and a lower rotor"], ["Payload", "Cargo case slung beneath the hull"], ["Landing", "Tubular frame that clears the cargo"]],
  },
] as const;
export const modelNote = "3D models and drawings are illustrative and are not dimensioned.";

export const capabilities = [
  { name: "Design and development", text: "Airframe selection, propulsion and power budget, flight-control stack, navigation, communication and payload interfaces.", image: "/media/tech.webp" },
  { name: "Manufacture and assembly", text: "Local assembly and integration around serviceable modules, with documentation that supports later upgrades.", image: "/media/engage-4.webp" },
  { name: "Systems integration", text: "Flight controller, navigation sensors, power distribution, payload interfaces, data links and ground-control software, supported by interface control documents.", image: "/media/engage-2.webp" },
  { name: "Testing", text: "Fit checks, bench testing, software validation and progressive flight evaluation against documented acceptance criteria.", image: "/media/engage-3.webp" },
  { name: "Maintenance", text: "Maintenance procedures, spares strategy, fault reporting and controlled software and configuration updates.", image: "/media/engage-1.webp" },
  { name: "Customised supply", text: "Customised drone solutions, equipment and accessories for defence, government, industrial, agricultural and commercial projects.", image: "/media/engage-0.webp" },
];
export const focus = [
  { name: "Air vehicles", items: ["Quadcopters", "Hexacopters", "VTOL", "Heavy logistics"] },
  { name: "Mission systems", items: ["Day and night sensing", "Object tracking", "Relay concepts", "Multi-UAV roadmap"] },
  { name: "Lifecycle", items: ["Integration", "Training", "Maintenance planning"] },
];
/** What each stage of the process settles, in the profile's own terms. */
export const stages = [
  { name: "Requirement definition", text: "We write down what the mission asks for before choosing an aircraft.", items: ["Mission profile", "Payload mass", "Operating radius", "Endurance", "Environment", "Data needs", "Safety constraints"] },
  { name: "System architecture", text: "The requirement becomes an aircraft and a set of interfaces.", items: ["Airframe selection", "Propulsion and power budget", "Flight-control stack", "Navigation", "Communication", "Payload interfaces"] },
  { name: "Integration and verification", text: "Everything is fitted, checked on the bench and measured against acceptance criteria.", items: ["Mechanical and electrical fit checks", "Configuration review", "Bench testing", "Software validation", "Documented acceptance criteria"] },
  { name: "Flight evaluation", text: "Testing opens up step by step, and every flight is recorded.", items: ["Progressive test plan", "Flight envelope checks", "Telemetry review", "Contingency validation", "Performance recording"] },
  { name: "Training and sustainment", text: "Operators learn the system, and the system stays supportable.", items: ["Operator familiarisation", "Maintenance procedures", "Spares strategy", "Fault reporting", "Controlled updates"] },
];

export const criteria = ["Flight safety", "Payload performance", "Communication quality", "Environmental limits", "Maintainability", "Operator workload"];

export const swarm = [
  { name: "Mission planning", text: "One plan, shared across several aircraft." },
  { name: "Telemetry exchange", text: "Aircraft and ground station share position and status." },
  { name: "Health monitoring", text: "The condition of each aircraft is watched through the flight." },
  { name: "Task allocation", text: "Work moves between aircraft as the mission changes." },
];

/** Each mission's detail. Same order as `missions`. `links` point to what supports it. */
export const missionDetail: { points: string[]; links: { label: string; href: string }[] }[] = [
  { points: ["Aerial observation", "Route and area survey", "Mapping support", "Day and night situational awareness"], links: [{ label: "Surveillance quadcopter", href: "/products#surveillance" }, { label: "Fixed-wing VTOL", href: "/products#vtol" }] },
  { points: ["Approved equipment and supplies", "Short-range movement", "Hard-to-reach locations"], links: [{ label: "Heavy logistics multirotor", href: "/products#heavy-logistics" }] },
  { points: ["Remote observation", "Stand-off assessment", "Suitable sensors", "Mission-approved payloads"], links: [{ label: "Day and night sensing", href: "/technology#sensing" }, { label: "Object tracking", href: "/technology#tracking" }] },
  { points: ["Field teams beyond line of sight", "Ground stations", "Other aircraft in difficult terrain"], links: [{ label: "Airborne relay concept", href: "/research#relay" }] },
];

/** Add real announcements here, newest first. The page, sitemap and indexing switch on by themselves. */
export const news: { date: string; title: string; text: string; href?: string }[] = [];
