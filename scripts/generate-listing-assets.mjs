import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const source = readFileSync(path.join(root, "src/data/demo-data.ts"), "utf8");

const pattern =
  /id: "(listing-[^"]+)"[\s\S]*?slug: "([^"]+)"[\s\S]*?title: "([^"]+)"[\s\S]*?priceInr: ([\d_]+)[\s\S]*?locality: "([^"]+)"/g;

const listings = [];
let match;
while ((match = pattern.exec(source)) !== null) {
  listings.push({
    id: match[1],
    slug: match[2],
    title: match[3],
    priceInr: Number(match[4].replaceAll("_", "")),
    locality: match[5],
  });
}

if (listings.length < 12) {
  throw new Error(`Expected at least 12 listings, found ${listings.length}`);
}

function pdfEscape(value) {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)")
    .replace(/[–—]/g, "-")
    .replace(/[·•]/g, "-")
    .replace(/[₹]/g, "INR ");
}

function formatInr(value) {
  return `INR ${new Intl.NumberFormat("en-IN").format(value)}`;
}

function createPdf(lines) {
  const content = [
    "BT",
    "/F1 22 Tf",
    "50 780 Td",
    `(ELEVORA) Tj`,
    "/F1 11 Tf",
    "0 -28 Td",
    `(Elevate the Way You Live.) Tj`,
    "0 -22 Td",
    "(DEMONSTRATION BROCHURE - FICTIONAL PROPERTY) Tj",
    ...lines.flatMap((line, index) => [
      index === 0 ? "0 -42 Td" : "0 -20 Td",
      `/F1 ${index === 0 ? 16 : 11} Tf`,
      `(${pdfEscape(line)}) Tj`,
    ]),
    "0 -40 Td",
    "/F1 9 Tf",
    "(All details, prices, areas, amenities and availability are fictional.) Tj",
    "0 -16 Td",
    "(No regulatory registration number is claimed. Not an offer or advice.) Tj",
    "ET",
  ].join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content, "utf8")} >>\nstream\n${content}\nendstream`,
    "<< /Title (Elevora Demonstration Brochure) /Author (Elevora Demonstration Team) /Subject (Fictional property brochure) >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index <= objects.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\n`;
  pdf += `startxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

function hash(value) {
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function createMasterPlanSvg(listing) {
  const seed = hash(listing.slug);
  const towerOffset = seed % 36;
  const pathOffset = (seed >> 3) % 24;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 620" role="img" aria-labelledby="title desc">
  <title id="title">${listing.title} fictional master plan</title>
  <desc id="desc">Schematic demonstration master plan. Not to scale and not an approved layout.</desc>
  <rect width="900" height="620" fill="#f8f5ef"/>
  <rect x="34" y="34" width="832" height="552" fill="none" stroke="#0b0b0b" stroke-width="4"/>
  <path d="M70 ${400 + pathOffset} C 250 ${300 + pathOffset}, 560 ${460 + pathOffset}, 830 ${330 + pathOffset}" fill="none" stroke="#c8a96b" stroke-width="20" stroke-linecap="round" opacity="0.7"/>
  <path d="M450 34 V586" stroke="#a6a29b" stroke-width="3" stroke-dasharray="10 8"/>
  <g fill="#d8d1c3" stroke="#0b0b0b" stroke-width="2">
    <rect x="${100 + towerOffset}" y="110" width="190" height="120" rx="2"/>
    <rect x="${520 - towerOffset}" y="${120 + towerOffset}" width="220" height="110" rx="2"/>
    <rect x="${150 + towerOffset}" y="${340 + pathOffset}" width="160" height="100" rx="2"/>
  </g>
  <g fill="#5f7356" stroke="#3d5339" stroke-width="2">
    <rect x="620" y="360" width="170" height="120" rx="4"/>
    <circle cx="90" cy="90" r="28"/>
    <circle cx="810" cy="90" r="24"/>
    <circle cx="820" cy="520" r="30"/>
    <circle cx="80" cy="520" r="24"/>
  </g>
  <g fill="#4f8796" stroke="#0b0b0b" stroke-width="2">
    <rect x="${570 - towerOffset}" y="${270 + pathOffset}" width="140" height="60" rx="4"/>
  </g>
  <g fill="#0b0b0b" font-family="Arial, sans-serif">
    <text x="64" y="74" font-size="20" letter-spacing="3">ELEVORA</text>
    <text x="64" y="574" font-size="13" letter-spacing="2">FICTIONAL MASTER PLAN - NOT TO SCALE</text>
    <text x="64" y="596" font-size="11" fill="#777169">${listing.title} - ${listing.locality}, Hyderabad - Demonstration only</text>
  </g>
</svg>\n`;
}

const brochuresDir = path.join(root, "public/brochures");
const masterPlansDir = path.join(root, "public/floor-plans");
mkdirSync(brochuresDir, { recursive: true });
mkdirSync(masterPlansDir, { recursive: true });

for (const listing of listings) {
  const pdf = createPdf([
    listing.title,
    `${listing.locality}, Hyderabad, Telangana`,
    `Indicative price: ${formatInr(listing.priceInr)}`,
    "Configuration, amenities and areas: see the listing page",
    `Stable listing ID: ${listing.id}`,
    `Brochure asset: /brochures/elevora-${listing.slug}.pdf`,
  ]);
  writeFileSync(
    path.join(brochuresDir, `elevora-${listing.slug}.pdf`),
    pdf,
  );
  writeFileSync(
    path.join(masterPlansDir, `elevora-${listing.slug}-master-plan.svg`),
    createMasterPlanSvg(listing),
  );
}

console.log(
  `Generated ${listings.length} brochure PDFs and ${listings.length} master-plan SVGs.`,
);
