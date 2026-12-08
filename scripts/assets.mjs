import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const coversDir = path.join(root, "public", "covers");
const publicDir = path.join(root, "public");
mkdirSync(coversDir, { recursive: true });

const products = [
  { slug: "aurora-ui-kit", title: "Aurora UI Kit", kicker: "120+ komponen Figma", kind: "template", theme: "cream" },
  { slug: "notion-founder-os", title: "Founder OS", kicker: "Notion workspace", kind: "template", theme: "ink" },
  { slug: "nextjs-saas-starter", title: "SaaS Starter", kicker: "Next.js 15 + Prisma", kind: "software", theme: "red" },
  { slug: "design-system-course", title: "Design System dari Nol", kicker: "Course · 9 lesson", kind: "course", theme: "sand" },
  { slug: "icon-forge", title: "Icon Forge", kicker: "2.400 ikon SVG", kind: "preset", theme: "lime" },
  { slug: "framer-portfolio-kit", title: "Framer Portfolio", kicker: "6 layout siap pakai", kind: "template", theme: "ink" },
  { slug: "sql-interview-ebook", title: "SQL untuk Analis", kicker: "E-book + latihan", kind: "ebook", theme: "cream" },
  { slug: "motion-presets-vol2", title: "Motion Presets Vol. 2", kicker: "After Effects & CapCut", kind: "preset", theme: "red" },
  { slug: "freelance-contract-pack", title: "Freelance Contract Pack", kicker: "Kontrak & invoice", kind: "template", theme: "sand" },
  { slug: "product-photography-course", title: "Product Photography", kicker: "Course · 6 lesson", kind: "course", theme: "lime" },
  { slug: "starter-bundle", title: "Builder Starter Bundle", kicker: "3 produk · hemat 40%", kind: "bundle", theme: "ink" },
  { slug: "clean-code-checklist", title: "Clean Code Checklist", kicker: "E-book 48 halaman", kind: "ebook", theme: "red" },
  { slug: "dashboard-kit-fintech", title: "Fintech Dashboard Kit", kicker: "Figma + React", kind: "template", theme: "cream" },
  { slug: "api-security-ebook", title: "API Security Notes", kicker: "Panduan praktis", kind: "ebook", theme: "lime" },
];

const collections = [
  { slug: "designer-starter", title: "Designer Starter Pack", kicker: "Mulai karier desain", theme: "red" },
  { slug: "ship-faster", title: "Ship Faster", kicker: "Toolkit untuk builder", theme: "ink" },
  { slug: "new-year-reset", title: "New Year Reset", kicker: "Rapikan cara kerja", theme: "sand" },
];

const palettes = {
  cream: { bg: "#F3EDE1", ink: "#101010", accent: "#C60108", soft: "#E4D9C7", pop: "#D9F36A" },
  ink: { bg: "#101010", ink: "#FFFFFF", accent: "#D9F36A", soft: "#2A2A2E", pop: "#C60108" },
  red: { bg: "#C60108", ink: "#FFFFFF", accent: "#D9F36A", soft: "#9C0106", pop: "#101010" },
  sand: { bg: "#EADFCB", ink: "#101010", accent: "#C60108", soft: "#D8C9AE", pop: "#101010" },
  lime: { bg: "#D9F36A", ink: "#101010", accent: "#C60108", soft: "#C4DE54", pop: "#101010" },
};

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function wrap(title, max = 16) {
  const words = title.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > max && line) {
      lines.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines.slice(0, 3);
}

function mark(ink) {
  return `<g transform="translate(52 44)">
    <rect width="30" height="30" rx="8" fill="#C60108"/>
    <path d="M18 4 8 17h5l-1 9 10-13h-5l1-9Z" fill="#fff"/>
    <text x="42" y="20" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="${ink}" letter-spacing="2">TECHVERSE</text>
  </g>`;
}

function motifTemplate() {
  return `<g transform="translate(430 150) rotate(-4)">
    <rect width="310" height="290" rx="18" fill="#fff" stroke="rgba(16,16,16,.12)"/>
    <rect width="310" height="34" rx="18" fill="#101010"/>
    <rect y="16" width="310" height="18" fill="#101010"/>
    <circle cx="18" cy="17" r="4" fill="#C60108"/><circle cx="32" cy="17" r="4" fill="#D9F36A"/><circle cx="46" cy="17" r="4" fill="rgba(255,255,255,.35)"/>
    <rect x="18" y="52" width="72" height="220" rx="10" fill="#F4F4F6"/>
    <rect x="108" y="52" width="184" height="90" rx="10" fill="${p.soft}"/>
    <rect x="108" y="156" width="86" height="116" rx="10" fill="#101010"/>
    <rect x="206" y="156" width="86" height="52" rx="10" fill="#C60108"/>
    <rect x="206" y="220" width="86" height="52" rx="10" fill="#F4F4F6"/>
    <rect x="120" y="70" width="90" height="10" rx="5" fill="rgba(16,16,16,.18)"/>
    <rect x="120" y="90" width="130" height="7" rx="3.5" fill="rgba(16,16,16,.12)"/>
    <rect x="120" y="106" width="100" height="7" rx="3.5" fill="rgba(16,16,16,.12)"/>
    <rect x="120" y="176" width="50" height="7" rx="3.5" fill="rgba(255,255,255,.5)"/>
    <rect x="120" y="192" width="34" height="7" rx="3.5" fill="rgba(255,255,255,.3)"/>
    <rect x="218" y="170" width="50" height="7" rx="3.5" fill="rgba(255,255,255,.8)"/>
    <rect x="218" y="240" width="30" height="7" rx="3.5" fill="rgba(16,16,16,.2)"/>
  </g>`;
}

function motifSoftware() {
  return `<g transform="translate(400 145) rotate(3)">
    <rect width="340" height="300" rx="18" fill="#101010" stroke="rgba(255,255,255,.14)"/>
    <rect width="340" height="36" rx="18" fill="#1B1B20"/>
    <circle cx="20" cy="18" r="4.5" fill="#C60108"/><circle cx="36" cy="18" r="4.5" fill="#D9F36A"/><circle cx="52" cy="18" r="4.5" fill="rgba(255,255,255,.25)"/>
    <text x="72" y="23" font-family="monospace" font-size="10" fill="rgba(255,255,255,.45)">~/techverse</text>
    ${[
      ["const", "app", "=", "createApp()", "#D9F36A"],
      ["await", "db", ".", "connect()", "#fff"],
      ["payment", ".", "onPaid", "(", "#7DD3FC"],
      ["  grant", ".", "fulfill", "()", "#D9F36A"],
      ["})", "", "", "", "#fff"],
    ]
      .map((row, index) => `<text x="24" y="${80 + index * 26}" font-family="monospace" font-size="12" fill="${row[4]}"><tspan opacity=".45">${String(index + 1).padStart(2, "0")}</tspan>  ${esc(row[0] + row[1] + row[2] + row[3])}</text>`)
      .join("")}
    <rect x="24" y="212" width="290" height="1" fill="rgba(255,255,255,.1)"/>
    <rect x="24" y="232" width="130" height="30" rx="8" fill="#C60108"/>
    <text x="42" y="251" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="#fff">DEPLOY READY</text>
    <rect x="166" y="232" width="148" height="30" rx="8" fill="rgba(255,255,255,.08)"/>
    <text x="184" y="251" font-family="Arial, sans-serif" font-size="11" fill="rgba(255,255,255,.6)">next build ✓</text>
  </g>`;
}

function motifEbook(p) {
  return `<g transform="translate(440 130) rotate(-6)">
    <rect x="16" y="16" width="250" height="330" rx="14" fill="${p.soft}"/>
    <rect width="250" height="330" rx="14" fill="#fff" stroke="rgba(16,16,16,.1)"/>
    <rect x="0" y="0" width="250" height="12" fill="#C60108"/>
    <text x="26" y="60" font-family="Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="3" fill="#C60108">TECHVERSE PRESS</text>
    <rect x="26" y="82" width="150" height="12" rx="6" fill="#101010"/>
    <rect x="26" y="104" width="190" height="12" rx="6" fill="#101010"/>
    <rect x="26" y="126" width="110" height="12" rx="6" fill="#C60108"/>
    <rect x="26" y="164" width="198" height="1" fill="rgba(16,16,16,.12)"/>
    ${[0, 1, 2, 3, 4, 5]
      .map((i) => `<rect x="26" y="${182 + i * 16}" width="${170 - (i % 3) * 34}" height="6" rx="3" fill="rgba(16,16,16,.18)"/>`)
      .join("")}
    <circle cx="196" cy="290" r="24" fill="#101010"/>
    <path d="M190 278v24l18-12-18-12Z" fill="#D9F36A"/>
  </g>`;
}

function motifCourse(p) {
  return `<g transform="translate(420 135) rotate(2)">
    <rect width="320" height="300" rx="18" fill="#101010"/>
    <rect x="16" y="16" width="288" height="160" rx="12" fill="${p.soft}"/>
    <circle cx="144" cy="96" r="34" fill="#C60108"/>
    <path d="M136 82v28l24-14-24-14Z" fill="#fff"/>
    <rect x="16" y="192" width="288" height="10" rx="5" fill="#C60108" opacity=".85"/>
    <rect x="16" y="192" width="180" height="10" rx="5" fill="#D9F36A"/>
    <text x="16" y="228" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#fff">MODUL 03 · HANDOFF</text>
    <rect x="16" y="242" width="200" height="7" rx="3.5" fill="rgba(255,255,255,.25)"/>
    <rect x="16" y="258" width="150" height="7" rx="3.5" fill="rgba(255,255,255,.15)"/>
    <circle cx="282" cy="252" r="17" fill="rgba(255,255,255,.1)"/>
    <path d="M278 245v14l11-7-11-7Z" fill="#fff"/>
  </g>`;
}

function motifPreset(p) {
  return `<g transform="translate(430 150)">
    <rect x="60" y="30" width="230" height="270" rx="16" fill="${p.soft}" transform="rotate(6 175 165)"/>
    <rect x="30" y="15" width="230" height="270" rx="16" fill="#fff" transform="rotate(-4 145 150)"/>
    <rect x="0" y="0" width="230" height="270" rx="16" fill="#101010"/>
    <circle cx="70" cy="66" r="30" fill="#C60108"/>
    <rect x="118" y="46" width="80" height="12" rx="6" fill="#D9F36A"/>
    <rect x="118" y="68" width="60" height="8" rx="4" fill="rgba(255,255,255,.35)"/>
    <rect x="24" y="118" width="80" height="80" rx="12" fill="#D9F36A"/>
    <rect x="116" y="118" width="80" height="36" rx="12" fill="#fff"/>
    <rect x="116" y="162" width="80" height="36" rx="12" fill="#C60108"/>
    <rect x="24" y="214" width="172" height="1" fill="rgba(255,255,255,.16)"/>
    <rect x="24" y="228" width="90" height="8" rx="4" fill="rgba(255,255,255,.3)"/>
    <rect x="24" y="244" width="130" height="8" rx="4" fill="rgba(255,255,255,.15)"/>
  </g>`;
}

function motifBundle(p) {
  return `<g transform="translate(410 160)">
    <rect x="95" y="60" width="250" height="200" rx="16" fill="${p.soft}" transform="rotate(5 220 160)"/>
    <rect x="55" y="35" width="250" height="200" rx="16" fill="#fff" transform="rotate(-3 180 135)"/>
    <rect x="15" y="10" width="250" height="200" rx="16" fill="#101010"/>
    <rect x="35" y="32" width="80" height="56" rx="8" fill="#C60108"/>
    <rect x="127" y="32" width="80" height="56" rx="8" fill="#D9F36A"/>
    <rect x="35" y="100" width="80" height="56" rx="8" fill="#F4F4F6"/>
    <rect x="127" y="100" width="80" height="56" rx="8" fill="rgba(255,255,255,.12)"/>
    <rect x="35" y="174" width="120" height="8" rx="4" fill="rgba(255,255,255,.35)"/>
    <circle cx="232" cy="180" r="22" fill="#C60108"/>
    <path d="M226 172v16l12-8-12-8Z" fill="#fff"/>
  </g>`;
}

const motifs = {
  template: motifTemplate,
  software: motifSoftware,
  ebook: motifEbook,
  course: motifCourse,
  preset: motifPreset,
  bundle: motifBundle,
};

function productSvg(product) {
  const p = palettes[product.theme] ?? palettes.cream;
  const lines = wrap(product.title, 15);
  const motif = motifs[product.kind](p);
  const overlayShapes = `
    <circle cx="760" cy="40" r="190" fill="none" stroke="${p.ink}" stroke-opacity=".08" stroke-width="30"/>
    <circle cx="60" cy="560" r="160" fill="${p.accent}" opacity=".12"/>
  `;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="${p.bg}"/>
    ${overlayShapes}
    <g opacity=".08" stroke="${p.ink}" stroke-width="1">
      ${Array.from({ length: 9 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="600"/>`).join("")}
      ${Array.from({ length: 7 }, (_, i) => `<line x1="0" y1="${i * 100}" x2="800" y2="${i * 100}"/>`).join("")}
    </g>
    ${mark(p.ink)}
    ${motif}
    <text x="52" y="430" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" letter-spacing="3.5" fill="${p.accent === "#101010" ? "rgba(16,16,16,.55)" : p.accent}">${esc(product.kicker.toUpperCase())}</text>
    ${lines
      .map(
        (line, index) =>
          `<text x="52" y="${480 + index * 44}" font-family="Arial, Helvetica, sans-serif" font-size="38" font-weight="800" letter-spacing="-1.2" fill="${p.ink}">${esc(line)}</text>`,
      )
      .join("")}
    <rect x="52" y="552" width="86" height="3" rx="1.5" fill="${p.accent}"/>
    <text x="150" y="558" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${p.ink}" opacity=".5">TECHVERSE / ${esc(product.kind.toUpperCase())}</text>
  </svg>`;
}

for (const product of products) {
  writeFileSync(path.join(coversDir, `${product.slug}.svg`), productSvg(product));
}

for (const collection of collections) {
  const p = palettes[collection.theme] ?? palettes.ink;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
    <rect width="1200" height="800" fill="${p.bg}"/>
    <circle cx="1010" cy="130" r="300" fill="${p.accent}" opacity=".9"/>
    <circle cx="1010" cy="130" r="190" fill="${p.bg}" opacity=".55"/>
    <circle cx="180" cy="720" r="260" fill="${p.accent}" opacity=".18"/>
    <g opacity=".1" stroke="${p.ink}" stroke-width="1">
      ${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="800"/>`).join("")}
      ${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="${i * 100}" x2="1200" y2="${i * 100}"/>`).join("")}
    </g>
    <g transform="translate(72 84)">
      <rect width="46" height="46" rx="12" fill="#C60108"/>
      <path d="M28 7 12 27h8l-2 14 16-20h-8l2-14Z" fill="#fff"/>
    </g>
    <text x="72" y="560" font-family="Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="4" fill="${p.ink}" opacity=".55">${esc(collection.kicker.toUpperCase())}</text>
    <text x="72" y="640" font-family="Arial, sans-serif" font-size="64" font-weight="800" letter-spacing="-2" fill="${p.ink}">${esc(wrap(collection.title, 22)[0] ?? collection.title)}</text>
    ${wrap(collection.title, 22)[1] ? `<text x="72" y="710" font-family="Arial, sans-serif" font-size="64" font-weight="800" letter-spacing="-2" fill="${p.ink}">${esc(wrap(collection.title, 22)[1])}</text>` : ""}
    <text x="72" y="760" font-family="Arial, sans-serif" font-size="14" fill="${p.ink}" opacity=".5">TechVerse · koleksi kurasi</text>
  </svg>`;
  writeFileSync(path.join(coversDir, `collection-${collection.slug}.svg`), svg);
}

writeFileSync(
  path.join(publicDir, "og.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#101010"/>
  <circle cx="1040" cy="120" r="260" fill="#C60108" opacity=".9"/>
  <circle cx="1040" cy="120" r="180" fill="#101010" opacity=".25"/>
  <path d="M0 470 1200 300v330H0Z" fill="#C60108"/>
  <g transform="translate(90 92)">
    <rect width="64" height="64" rx="16" fill="#C60108"/>
    <path d="M36.5 11 17 36h11l-2.5 17L47 27H35l1.5-16Z" fill="#fff"/>
  </g>
  <text x="176" y="142" font-family="Arial, sans-serif" font-size="46" font-weight="700" fill="#fff">TechVerse</text>
  <text x="92" y="300" font-family="Arial, sans-serif" font-size="86" font-weight="700" fill="#fff">Discover. Shop.</text>
  <text x="92" y="392" font-family="Arial, sans-serif" font-size="86" font-weight="700" fill="#D9F36A">Upgrade.</text>
  <text x="94" y="450" font-family="Arial, sans-serif" font-size="24" fill="#fff" opacity=".75">Produk digital untuk kreator Indonesia.</text>
</svg>`,
);

console.log(`Generated ${products.length} product covers and ${collections.length} collection covers.`);
