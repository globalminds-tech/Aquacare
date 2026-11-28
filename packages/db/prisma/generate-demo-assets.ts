import { writeFileSync, mkdirSync, cpSync } from "node:fs";
import path from "node:path";

const webDemoDir = path.resolve(process.cwd(), "../../apps/web/public/demo");
const adminDemoDir = path.resolve(process.cwd(), "../../apps/admin/public/demo");
mkdirSync(webDemoDir, { recursive: true });
mkdirSync(path.join(webDemoDir, "products"), { recursive: true });
mkdirSync(path.join(webDemoDir, "brands"), { recursive: true });
mkdirSync(path.join(webDemoDir, "banners"), { recursive: true });
mkdirSync(path.join(webDemoDir, "categories"), { recursive: true });

function purifierSvg(variant: {
  accent: string;
  body: string;
  label: string;
  style: "wall" | "undersink" | "commercial" | "filter" | "pump" | "gravity";
}) {
  if (variant.style === "filter") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="#F8FBFF"/>
  <circle cx="300" cy="300" r="220" fill="${variant.accent}" opacity="0.08"/>
  <g transform="translate(130,115)">
    <rect x="0" y="30" width="84" height="330" rx="18" fill="#FFFFFF" stroke="#B7CEEC" stroke-width="4"/>
    <rect x="12" y="10" width="60" height="28" rx="8" fill="${variant.accent}"/>
    <rect x="12" y="75" width="60" height="16" rx="4" fill="#EBF5FE"/>
    <rect x="125" y="15" width="90" height="345" rx="20" fill="#E6F3FF" stroke="#8EBCE8" stroke-width="4"/>
    <rect x="139" y="0" width="62" height="24" rx="8" fill="#0A12A1"/>
    <rect x="143" y="80" width="54" height="190" rx="10" fill="#FFFFFF" opacity="0.7"/>
    <rect x="255" y="35" width="84" height="325" rx="18" fill="#FFFFFF" stroke="#B7CEEC" stroke-width="4"/>
    <rect x="267" y="15" width="60" height="28" rx="8" fill="#2F9E28"/>
    <circle cx="297" cy="195" r="24" fill="#EBF5FE"/>
    <path d="M297 178C297 178 283 194 283 203C283 210.7 289.3 217 297 217C304.7 217 311 210.7 311 203C311 194 297 178 297 178Z" fill="${variant.accent}"/>
  </g>
  <text x="300" y="545" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#0F1740">${variant.label}</text>
</svg>`;
  }

  if (variant.style === "pump") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="#F8FBFF"/>
  <circle cx="300" cy="290" r="210" fill="#0EA5E9" opacity="0.09"/>
  <g transform="translate(115,175)">
    <rect x="45" y="45" width="210" height="145" rx="24" fill="${variant.accent}" stroke="#01127E" stroke-width="5"/>
    <line x1="85" y1="68" x2="215" y2="68" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.35"/>
    <line x1="85" y1="95" x2="215" y2="95" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.35"/>
    <line x1="85" y1="122" x2="215" y2="122" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.35"/>
    <line x1="85" y1="149" x2="215" y2="149" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.35"/>
    <rect x="255" y="65" width="75" height="105" rx="14" fill="#1E293B"/>
    <circle cx="292" cy="117" r="24" fill="#0EA5E9"/>
    <rect x="115" y="10" width="50" height="36" rx="8" fill="#01127E"/>
    <rect x="75" y="190" width="160" height="22" rx="8" fill="#334155"/>
  </g>
  <text x="300" y="545" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#0F1740">${variant.label}</text>
</svg>`;
  }

  if (variant.style === "commercial") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="#F8FBFF"/>
  <circle cx="300" cy="290" r="220" fill="${variant.accent}" opacity="0.08"/>
  <g transform="translate(135,95)">
    <rect x="10" y="25" width="310" height="360" rx="18" fill="#E8EEF6" stroke="#64748B" stroke-width="5"/>
    <rect x="42" y="55" width="58" height="285" rx="22" fill="#38BDF8" stroke="#0284C7" stroke-width="4"/>
    <rect x="122" y="55" width="58" height="285" rx="22" fill="#0A12A1" stroke="#01127E" stroke-width="4"/>
    <rect x="212" y="70" width="84" height="125" rx="12" fill="#FFFFFF" stroke="#94A3B8" stroke-width="3"/>
    <circle cx="254" cy="115" r="22" fill="#EBF5FE" stroke="#0A12A1" stroke-width="3"/>
    <rect x="228" y="152" width="52" height="14" rx="5" fill="#2F9E28"/>
    <rect x="215" y="235" width="78" height="90" rx="12" fill="#1E293B"/>
  </g>
  <text x="300" y="545" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#0F1740">${variant.label}</text>
</svg>`;
  }

  if (variant.style === "undersink") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="#F8FBFF"/>
  <circle cx="300" cy="290" r="215" fill="${variant.accent}" opacity="0.09"/>
  <g transform="translate(155,115)">
    <rect x="15" y="45" width="165" height="315" rx="26" fill="${variant.body}" stroke="#94B5DE" stroke-width="5"/>
    <rect x="42" y="85" width="110" height="90" rx="14" fill="#0A12A1"/>
    <path d="M97 104C97 104 79 124 79 136C79 145.9 87.1 154 97 154C106.9 154 115 145.9 115 136C115 124 97 104 97 104Z" fill="#38BDF8"/>
    <rect x="200" y="115" width="90" height="245" rx="42" fill="#FFFFFF" stroke="#94B5DE" stroke-width="4"/>
    <path d="M245 115V55C245 30 272 20 285 45" fill="none" stroke="#64748B" stroke-width="10" stroke-linecap="round"/>
  </g>
  <text x="300" y="545" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#0F1740">${variant.label}</text>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="#F8FBFF"/>
  <circle cx="300" cy="285" r="220" fill="${variant.accent}" opacity="0.09"/>
  <g transform="translate(175,85)">
    <rect x="15" y="20" width="220" height="360" rx="34" fill="${variant.body}" stroke="#AFC9EA" stroke-width="5"/>
    <rect x="42" y="52" width="166" height="120" rx="20" fill="#07105E"/>
    <path d="M125 76C125 76 99 106 99 124C99 138.4 110.6 150 125 150C139.4 150 151 138.4 151 124C151 106 125 76 125 76Z" fill="none" stroke="#38BDF8" stroke-width="5"/>
    <circle cx="125" cy="127" r="6" fill="#2F9E28"/>
    <rect x="42" y="190" width="166" height="135" rx="18" fill="#EBF5FE" opacity="0.9"/>
    <rect x="108" y="335" width="34" height="22" rx="6" fill="#1E293B"/>
    <rect x="118" y="357" width="14" height="18" rx="4" fill="#38BDF8"/>
    <rect x="85" y="378" width="80" height="14" rx="7" fill="${variant.accent}"/>
  </g>
  <text x="300" y="545" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#0F1740">${variant.label}</text>
</svg>`;
}

const productPresets = [
  { file: "ro-royal.svg", accent: "#0A12A1", body: "#FFFFFF", label: "RO + UV + UF Purifier", style: "wall" as const },
  { file: "ro-copper.svg", accent: "#C2410C", body: "#FFF8F3", label: "Active Copper + RO", style: "wall" as const },
  { file: "ro-alkaline.svg", accent: "#2F9E28", body: "#F7FFF8", label: "Alkaline Mineral RO", style: "wall" as const },
  { file: "uv-sleek.svg", accent: "#0EA5E9", body: "#F0F8FF", label: "Smart UV + UF Purifier", style: "wall" as const },
  { file: "undersink.svg", accent: "#0A12A1", body: "#FFFFFF", label: "Under-Sink Compact RO", style: "undersink" as const },
  { file: "commercial.svg", accent: "#0284C7", body: "#F1F5F9", label: "Commercial RO System", style: "commercial" as const },
  { file: "filters.svg", accent: "#0EA5E9", body: "#FFFFFF", label: "Genuine Filter Kit", style: "filter" as const },
  { file: "pump.svg", accent: "#0A12A1", body: "#FFFFFF", label: "Booster Pump & Spares", style: "pump" as const },
];

for (const p of productPresets) {
  writeFileSync(path.join(webDemoDir, "products", p.file), purifierSvg(p));
}

const brands = [
  { slug: "aquaguard", name: "Aquaguard", color: "#0A12A1", tag: "Eureka Forbes" },
  { slug: "kent", name: "KENT", color: "#0284C7", tag: "Mineral RO" },
  { slug: "pureit", name: "Pureit", color: "#1D4ED8", tag: "HUL Pureit" },
  { slug: "ao-smith", name: "A.O. Smith", color: "#2F9E28", tag: "ProPlanet RO" },
  { slug: "livpure", name: "Livpure", color: "#0EA5E9", tag: "Smart Touch" },
  { slug: "atomberg", name: "Atomberg", color: "#0F1740", tag: "Intellon RO" },
  { slug: "blue-star", name: "Blue Star", color: "#1E40AF", tag: "Immuno Boost" },
  { slug: "purosis", name: "Purosis", color: "#0891B2", tag: "Hi-Recovery" },
  { slug: "aqua-care", name: "Aqua Care", color: "#E52A30", tag: "Hi-Tech Systems" },
];

for (const b of brands) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140" width="320" height="140">
  <rect width="320" height="140" rx="20" fill="#FFFFFF"/>
  <circle cx="48" cy="70" r="24" fill="${b.color}" opacity="0.12"/>
  <path d="M48 53C48 53 36 67 36 75C36 81.6 41.4 87 48 87C54.6 87 60 81.6 60 75C60 67 48 53 48 53Z" fill="${b.color}"/>
  <text x="86" y="72" font-family="Arial, sans-serif" font-weight="800" font-size="26" fill="${b.color}">${b.name}</text>
  <text x="86" y="96" font-family="Arial, sans-serif" font-weight="600" font-size="13" fill="#4A5578">${b.tag}</text>
</svg>`;
  writeFileSync(path.join(webDemoDir, "brands", `${b.slug}.svg`), svg);
}

const banners = [
  {
    file: "hero-1.svg",
    c1: "#01127E",
    c2: "#0EA5E9",
    title: "Pure Mineral-Rich Water",
    sub: "Smart RO + UV + Alkaline Purifiers",
  },
  {
    file: "hero-2.svg",
    c1: "#0A12A1",
    c2: "#2F9E28",
    title: "Copper & Alkaline Care",
    sub: "Up to 25% Off + Free Installation",
  },
  {
    file: "hero-3.svg",
    c1: "#0F1740",
    c2: "#0284C7",
    title: "Genuine Filters & Commercial RO",
    sub: "25 LPH to 500 LPH Plants + Spares",
  },
];

for (const bn of banners) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="1200" height="500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bn.c1}"/>
      <stop offset="100%" stop-color="${bn.c2}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="500" fill="url(#bg)"/>
  <circle cx="960" cy="250" r="210" fill="#FFFFFF" opacity="0.12"/>
  <circle cx="960" cy="250" r="150" fill="#FFFFFF" opacity="0.14"/>
  <path d="M0 410C280 350 620 470 1200 370V500H0V410Z" fill="#FFFFFF" opacity="0.14"/>
  <rect x="855" y="100" width="210" height="300" rx="30" fill="#FFFFFF" opacity="0.95"/>
  <rect x="885" y="135" width="150" height="105" rx="18" fill="#07105E"/>
  <path d="M960 154C960 154 938 180 938 196C938 208.2 947.8 218 960 218C972.2 218 982 208.2 982 196C982 180 960 154 960 154Z" fill="#38BDF8"/>
  <rect x="885" y="258" width="150" height="100" rx="14" fill="#EBF5FE"/>
  <text x="90" y="235" font-family="Arial, sans-serif" font-weight="800" font-size="46" fill="#FFFFFF">${bn.title}</text>
  <text x="90" y="285" font-family="Arial, sans-serif" font-weight="500" font-size="24" fill="#E0F2FE">${bn.sub}</text>
</svg>`;
  writeFileSync(path.join(webDemoDir, "banners", bn.file), svg);
}

cpSync(webDemoDir, adminDemoDir, { recursive: true });
console.log("Generated demo SVG assets in web and admin public/demo");
