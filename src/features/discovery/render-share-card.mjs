import { Buffer } from "node:buffer";
import sharp from "sharp";
import { shareWidth, shareHeight } from "./share-card.mjs";

const escapeMarkup = value => value.replace(/[&<>]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char]);

// Chapter-specific editorial motifs. These are visual identifiers, not executable diagrams.
const motifs = {
  "01": '<rect x="42" y="34" width="216" height="258" rx="16"/><rect x="75" y="105" width="150" height="140" rx="12"/><circle cx="150" cy="175" r="20" fill="#18181b"/><path d="M150 45V140m0 70v60M130 118l20 22 20-22M130 248l20 22 20-22"/>',
  "02": '<rect x="42" y="45" width="190" height="186" rx="10"/><rect x="88" y="91" width="190" height="186" rx="10" fill="#fff"/><path d="M111 132h122m-122 35h92m-92 35h105"/><rect x="111" y="218" width="48" height="28" fill="#18181b"/>',
  "03": '<rect x="34" y="72" width="232" height="57" rx="12"/><rect x="34" y="199" width="232" height="57" rx="12"/><path d="M150 129v70m-20-19 20 19 20-19"/><circle cx="66" cy="100" r="8" fill="#18181b"/><path d="M88 100h141M65 227h164"/>',
  "04": '<rect x="43" y="48" width="214" height="236" rx="12"/><rect x="69" y="78" width="56" height="56" rx="7" fill="#18181b"/><rect x="145" y="78" width="86" height="56" rx="7"/><rect x="69" y="155" width="162" height="34" rx="7"/><rect x="69" y="209" width="162" height="49" rx="7"/>',
  "05": '<rect x="40" y="42" width="220" height="249" rx="12"/><path d="M40 91h220M65 120h82M65 145h153M65 170h109"/><rect x="65" y="212" width="110" height="45" rx="8" fill="#18181b"/><path d="m184 237 28-21 20 32"/>',
  "06": '<rect x="99" y="35" width="102" height="67" rx="9" fill="#18181b"/><path d="M150 102v65M54 167h192M54 167v48m96-48v48m96-48v48"/><rect x="19" y="215" width="70" height="70" rx="9"/><rect x="115" y="215" width="70" height="70" rx="9"/><rect x="211" y="215" width="70" height="70" rx="9"/>',
  "07": '<rect x="37" y="62" width="226" height="208" rx="12"/><path d="m66 113 10 10 18-20m22 15h115M66 173l10 10 18-20m22 15h115M66 233l10 10 18-20m22 15h115"/>',
  "08": '<path d="M45 54h158l49 49v176H45zM203 54v49h49M75 146h145M75 181h118M75 216h92"/><rect x="75" y="241" width="35" height="18" fill="#18181b"/>',
  "09": '<ellipse cx="150" cy="76" rx="101" ry="36"/><path d="M49 76v168c0 20 45 36 101 36s101-16 101-36V76M49 132c0 20 45 36 101 36s101-16 101-36M49 188c0 20 45 36 101 36s101-16 101-36"/>',
  "10": '<rect x="29" y="42" width="104" height="84" rx="12"/><rect x="167" y="42" width="104" height="84" rx="12"/><rect x="98" y="214" width="104" height="84" rx="12" fill="#18181b"/><path d="M81 126v55h138v-55M150 181v33"/>',
  home: '<path d="M47 68h128v46h-72v54H47zM175 114h56v112H103v-58h72z" fill="#18181b" stroke="none"/>',
};

const rasterText = async (value, { width, height, size, bold = false, color = "#18181b" }) => {
  for (let points = size; points >= 20; points -= 2) {
    const { data, info } = await sharp({
      text: {
        text: `<span foreground="${color}">${escapeMarkup(value)}</span>`,
        font: `Noto Sans CJK KR${bold ? " Bold" : ""} ${points}`,
        width, dpi: 72, rgba: true, wrap: "word-char",
      },
    }).png().toBuffer({ resolveWithObject: true });
    if (info.width <= width && info.height <= height) return data;
  }
  throw new Error(`공유 이미지 텍스트 영역을 초과했습니다: ${value}`);
};

// Measure the actual font and prefer whole eojeol boundaries with balanced line lengths.
const unwrappedTitle = (value, points) => sharp({
  text: {
    text: escapeMarkup(value),
    font: `Noto Sans CJK KR Bold ${points}`,
    dpi: 72,
    rgba: true,
  },
}).png().toBuffer({ resolveWithObject: true });

export const fitShareTitle = async (value, width = 750, height = 176) => {
  const words = value.trim().split(/\s+/u);
  for (let points = 56; points >= 28; points -= 2) {
    const whole = await unwrappedTitle(value, points);
    if (whole.info.width <= width && whole.info.height <= height) return { data: whole.data, lines: [value] };
    const candidates = [];
    for (let split = 1; split < words.length; split++) {
      const lines = [words.slice(0, split).join(" "), words.slice(split).join(" ")];
      const [left, right, combined] = await Promise.all([
        unwrappedTitle(lines[0], points),
        unwrappedTitle(lines[1], points),
        unwrappedTitle(lines.join("\n"), points),
      ]);
      if (combined.info.width > width || combined.info.height > height) continue;
      candidates.push({ data: combined.data, lines, imbalance: Math.abs(left.info.width - right.info.width) });
    }
    if (candidates.length) {
      candidates.sort((a, b) => a.imbalance - b.imbalance);
      return candidates[0];
    }
  }
  return { data: await rasterText(value, { width, height, size: 28, bold: true }), lines: null };
};

export const renderShareCard = async (card, logo) => {
  const panel = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#fff"/><rect x="25" y="25" width="1150" height="580" rx="20" fill="none" stroke="#e4e4e7" stroke-width="2"/><path d="M80 138H1120M80 516H1120" stroke="#e4e4e7" stroke-width="2"/><rect x="860" y="159" width="260" height="334" rx="14" fill="#f7f7f8"/><g transform="translate(878 193) scale(.75)" fill="none" stroke="#52525b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${motifs[card.topic] ?? motifs.home}</g></svg>`;
  const [mark, category, title, description, footer] = await Promise.all([
    sharp(Buffer.from(logo)).resize({ width: 174 }).png().toBuffer(),
    rasterText(card.category, { width: 750, height: 45, size: 28, bold: true, color: "#52525b" }),
    fitShareTitle(card.title).then(({ data }) => data),
    rasterText(card.description, { width: 750, height: 88, size: 29, color: "#52525b" }),
    rasterText(`박상민 · ${card.section}`, { width: 750, height: 45, size: 25, color: "#52525b" }),
  ]);
  return sharp(Buffer.from(panel)).resize(shareWidth, shareHeight).composite([
    { input: mark, left: 80, top: 55 },
    { input: category, left: 80, top: 165 },
    { input: title, left: 80, top: 220 },
    { input: description, left: 80, top: 412 },
    { input: footer, left: 80, top: 548 },
  ]).png().toBuffer();
};
