/**
 * Generates modular, lightweight 2.5D Kurzgesagt-style geometric SVGs for all 5 biomes
 * under /public/assets/biomes/<biome>/.
 *
 * Strict Hito 8D mobile performance guarantees:
 * - Zero <filter>, zero feGaussianBlur, zero drop-shadow, zero CSS/SVG animations.
 * - Flat layered geometric shapes with uniform dark outlines.
 * - Strictly upright vertical orientation for all props.
 * - Total size across all 5 biomes well under 150 KB.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'biomes');

const svgWrap = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">${body}</svg>\n`;

/* ============================================================================
 * 1. CATACOMBS — Grey-indigo beveled masonry + gothic iron grate, chains, flat torch
 * ============================================================================ */
function buildCatacombs() {
  const O = '#16182c'; // outline
  const TOP = '#595f8a';
  const TOP_HI = '#6b72a1';
  const B1 = '#424770';
  const B2 = '#373c61';
  const B3 = '#2d3152';
  const BASE = '#21243d';

  const wall_n = svgWrap(
    65,
    34,
    `<rect x="0" y="0" width="65" height="34" fill="${B3}"/>` +
      `<rect x="0" y="0" width="65" height="10" fill="${TOP}"/>` +
      `<rect x="0" y="0" width="65" height="3" fill="${TOP_HI}"/>` +
      `<path d="M0 10 H65 M22 0 V10 M48 0 V10" stroke="${O}" stroke-width="1.4"/>` +
      `<rect x="1" y="11" width="30" height="10" rx="1.2" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="32" y="11" width="32" height="10" rx="1.2" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="-8" y="22" width="24" height="9" rx="1.2" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="17" y="22" width="30" height="9" rx="1.2" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="48" y="22" width="25" height="9" rx="1.2" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="0" y="31" width="65" height="3" fill="${BASE}"/>` +
      `<path d="M0 0.7 H65 M0 33.3 H65" stroke="${O}" stroke-width="1.4"/>`
  );

  const wall_n_alt = svgWrap(
    65,
    34,
    `<rect x="0" y="0" width="65" height="34" fill="${B3}"/>` +
      `<rect x="0" y="0" width="65" height="10" fill="${TOP}"/>` +
      `<rect x="0" y="0" width="65" height="3" fill="${TOP_HI}"/>` +
      `<path d="M0 10 H65 M14 0 V10 M39 0 V10" stroke="${O}" stroke-width="1.4"/>` +
      `<rect x="1" y="11" width="18" height="10" rx="1.2" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="20" y="11" width="26" height="10" rx="1.2" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="47" y="11" width="17" height="10" rx="1.2" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="1" y="22" width="33" height="9" rx="1.2" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="35" y="22" width="29" height="9" rx="1.2" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M28 13 L31 16 L29 19" stroke="${O}" stroke-width="1.1" stroke-linecap="round"/>` +
      `<rect x="0" y="31" width="65" height="3" fill="${BASE}"/>` +
      `<path d="M0 0.7 H65 M0 33.3 H65" stroke="${O}" stroke-width="1.4"/>`
  );

  const wall_s = svgWrap(
    65,
    24,
    `<rect x="0" y="0" width="65" height="24" fill="${B3}"/>` +
      `<rect x="0" y="0" width="65" height="8" fill="${TOP}"/>` +
      `<rect x="0" y="0" width="65" height="2.4" fill="${TOP_HI}"/>` +
      `<rect x="1" y="9" width="29" height="11" rx="1.2" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="31" y="9" width="33" height="11" rx="1.2" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M0 8 H65 M20 0 V8 M47 0 V8" stroke="${O}" stroke-width="1.3"/>` +
      `<rect x="0" y="20" width="65" height="4" fill="${BASE}"/>` +
      `<path d="M0 0.8 H65 M0 23.2 H65" stroke="${O}" stroke-width="1.6"/>`
  );

  const wall_w = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="24" height="65" fill="${B3}"/>` +
      `<rect x="0" y="0" width="4" height="65" fill="${BASE}"/>` +
      `<rect x="17" y="0" width="7" height="65" fill="${TOP}"/>` +
      `<rect x="21.5" y="0" width="2.5" height="65" fill="${TOP_HI}"/>` +
      `<rect x="4" y="1" width="12.5" height="20" rx="1" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="4" y="22" width="12.5" height="21" rx="1" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="4" y="44" width="12.5" height="20" rx="1" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M17 18 H24 M17 47 H24" stroke="${O}" stroke-width="1.3"/>` +
      `<path d="M0.8 0 V65 M23.2 0 V65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_e = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="24" height="65" fill="${B3}"/>` +
      `<rect x="20" y="0" width="4" height="65" fill="${BASE}"/>` +
      `<rect x="0" y="0" width="7" height="65" fill="${TOP}"/>` +
      `<rect x="0" y="0" width="2.5" height="65" fill="${TOP_HI}"/>` +
      `<rect x="7.5" y="1" width="12.5" height="20" rx="1" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="7.5" y="22" width="12.5" height="21" rx="1" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="7.5" y="44" width="12.5" height="20" rx="1" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M0 18 H7 M0 47 H7" stroke="${O}" stroke-width="1.3"/>` +
      `<path d="M0.8 0 V65 M23.2 0 V65" stroke="${O}" stroke-width="1.5"/>`
  );

  const corner_nw = svgWrap(
    24,
    34,
    `<path d="M5 0 H24 V34 H0 V5 Z" fill="${B3}"/>` +
      `<path d="M5 0 H24 V10 H10 V34 H0 V5 Z" fill="${TOP}"/>` +
      `<path d="M5 0 H24 V3 H6 V6 L3 34 H0 V5 Z" fill="${TOP_HI}" opacity="0.6"/>` +
      `<rect x="4" y="11" width="19" height="10" rx="1" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="4" y="22" width="19" height="9" rx="1" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="0" y="31" width="24" height="3" fill="${BASE}"/>` +
      `<path d="M0.8 34 V5 L5 0.8 H24" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_ne = svgWrap(
    24,
    34,
    `<path d="M0 0 H19 L24 5 V34 H0 Z" fill="${B3}"/>` +
      `<path d="M0 0 H19 L24 5 V34 H14 V10 H0 Z" fill="${TOP}"/>` +
      `<rect x="1" y="11" width="19" height="10" rx="1" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="1" y="22" width="19" height="9" rx="1" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="0" y="31" width="24" height="3" fill="${BASE}"/>` +
      `<path d="M0 0.8 H19 L23.2 5 V34" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_sw = svgWrap(
    24,
    24,
    `<path d="M0 0 H24 V24 H5 L0 19 Z" fill="${B3}"/>` +
      `<path d="M0 0 H24 V8 H8 L0 8 Z" fill="${TOP}"/>` +
      `<rect x="4" y="9" width="19" height="11" rx="1" fill="${B1}" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M0 19 L5 24 H24 V20 H3 Z" fill="${BASE}"/>` +
      `<path d="M0.8 0 V19 L5 23.2 H24" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_se = svgWrap(
    24,
    24,
    `<path d="M0 0 H24 V19 L19 24 H0 Z" fill="${B3}"/>` +
      `<path d="M0 0 H24 V8 H0 Z" fill="${TOP}"/>` +
      `<rect x="1" y="9" width="19" height="11" rx="1" fill="${B2}" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M0 20 H21 L24 19 L19 24 H0 Z" fill="${BASE}"/>` +
      `<path d="M23.2 0 V19 L19 23.2 H0" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const prop_torch = svgWrap(
    28,
    36,
    `<circle cx="14" cy="11" r="10.5" fill="#fb923c" opacity="0.18"/>` +
      `<circle cx="14" cy="12" r="7.5" fill="#facc15" opacity="0.22"/>` +
      `<rect x="10" y="21" width="8" height="4" rx="1" fill="#475569" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M11 25 L14 33 L17 25 Z" fill="#64748b" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M9.5 18 H18.5 L16.8 22 H11.2 Z" fill="#7c5032" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M14 4 C18.5 9.5, 20 13.5, 17.5 17.5 C16.2 19, 11.8 19, 10.5 17.5 C8 13.5, 9.5 9.5, 14 4 Z" fill="#f97316" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M14 8 C16.5 11.5, 17.2 14.5, 15.6 17 C14.8 18, 13.2 18, 12.4 17 C10.8 14.5, 11.5 11.5, 14 8 Z" fill="#facc15"/>` +
      `<ellipse cx="14" cy="14.5" rx="1.8" ry="2.6" fill="#fef9c3"/>`
  );

  const prop_grate = svgWrap(
    38,
    26,
    `<path d="M4 25 V14 C4 6, 34 6, 34 14 V25 Z" fill="#0d0f1f" stroke="${O}" stroke-width="1.6"/>` +
      `<path d="M6.5 25 V14.5 C6.5 8.5, 31.5 8.5, 31.5 14.5 V25" stroke="#64748b" stroke-width="2.2"/>` +
      `<path d="M11 10 V25 M16 8.5 V25 M22 8.5 V25 M27 10 V25" stroke="#64748b" stroke-width="2.2"/>` +
      `<path d="M5 18 H33" stroke="#475569" stroke-width="2"/>` +
      `<circle cx="11" cy="18" r="1.2" fill="#94a3b8"/>` +
      `<circle cx="16" cy="18" r="1.2" fill="#94a3b8"/>` +
      `<circle cx="22" cy="18" r="1.2" fill="#94a3b8"/>` +
      `<circle cx="27" cy="18" r="1.2" fill="#94a3b8"/>`
  );

  const prop_chains = svgWrap(
    26,
    30,
    `<circle cx="8" cy="4" r="2.2" fill="#64748b" stroke="${O}" stroke-width="1.2"/>` +
      `<circle cx="18" cy="4" r="2.2" fill="#64748b" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="6" y="6" width="4" height="6.5" rx="2" stroke="#94a3b8" stroke-width="1.6"/>` +
      `<rect x="6.6" y="11" width="2.8" height="6.5" rx="1.4" stroke="#64748b" stroke-width="1.6"/>` +
      `<rect x="6" y="16" width="4" height="6.5" rx="2" stroke="#94a3b8" stroke-width="1.6"/>` +
      `<rect x="16" y="6" width="4" height="6.5" rx="2" stroke="#94a3b8" stroke-width="1.6"/>` +
      `<rect x="16.6" y="11" width="2.8" height="6.5" rx="1.4" stroke="#64748b" stroke-width="1.6"/>` +
      `<rect x="16" y="16" width="4" height="6.5" rx="2" stroke="#94a3b8" stroke-width="1.6"/>` +
      `<rect x="16" y="21" width="4" height="5.5" rx="2" stroke="#94a3b8" stroke-width="1.5"/>`
  );

  return {
    wall_n,
    wall_n_alt,
    wall_s,
    wall_w,
    wall_e,
    corner_nw,
    corner_ne,
    corner_sw,
    corner_se,
    prop_torch,
    prop_grate,
    prop_chains,
  };
}

/* ============================================================================
 * 2. ENCHANTED_FOREST — Dense emerald foliage hedge (NO BRICKS!) + upright trees, stump, micro-flowers
 * ============================================================================ */
function buildEnchantedForest() {
  const O = '#0b1f15';
  const DEEP = '#143825';
  const MID = '#1f593b';
  const LEAF = '#2e7d52';
  const HI = '#4ba873';

  const wall_n = svgWrap(
    65,
    34,
    `<rect x="0" y="6" width="65" height="28" fill="${DEEP}"/>` +
      `<circle cx="7" cy="11" r="8" fill="${MID}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="22" cy="9" r="9" fill="${LEAF}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="38" cy="10" r="8.5" fill="${MID}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="55" cy="11" r="9.5" fill="${LEAF}" stroke="${O}" stroke-width="1.4"/>` +
      `<path d="M0 10 C8 4, 16 4, 24 10 C32 3, 42 4, 50 10 C56 5, 62 6, 65 10 V34 H0 Z" fill="${MID}"/>` +
      `<circle cx="11" cy="17" r="7" fill="${LEAF}"/>` +
      `<circle cx="31" cy="18" r="8" fill="${LEAF}"/>` +
      `<circle cx="50" cy="17" r="7.5" fill="${LEAF}"/>` +
      `<ellipse cx="22" cy="10" rx="5.5" ry="3.2" fill="${HI}"/>` +
      `<ellipse cx="53" cy="10" rx="6" ry="3.2" fill="${HI}"/>` +
      `<ellipse cx="10" cy="16" rx="4" ry="2.2" fill="${HI}" opacity="0.7"/>` +
      `<ellipse cx="32" cy="17" rx="4.5" ry="2.4" fill="${HI}" opacity="0.7"/>` +
      `<rect x="0" y="29" width="65" height="5" fill="${DEEP}"/>` +
      `<path d="M0 32.8 H65" stroke="${O}" stroke-width="1.6"/>`
  );

  const wall_n_alt = svgWrap(
    65,
    34,
    `<rect x="0" y="6" width="65" height="28" fill="${DEEP}"/>` +
      `<circle cx="10" cy="10" r="9" fill="${LEAF}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="28" cy="11" r="8" fill="${MID}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="45" cy="9" r="9.5" fill="${LEAF}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="60" cy="12" r="7.5" fill="${MID}" stroke="${O}" stroke-width="1.4"/>` +
      `<path d="M0 10 C7 4, 18 4, 27 10 C35 4, 46 3, 55 10 C59 6, 63 7, 65 10 V34 H0 Z" fill="${MID}"/>` +
      `<circle cx="18" cy="19" r="7.5" fill="${LEAF}"/>` +
      `<circle cx="39" cy="18" r="8" fill="${LEAF}"/>` +
      `<circle cx="57" cy="19" r="6.5" fill="${LEAF}"/>` +
      `<ellipse cx="11" cy="10" rx="5.5" ry="3.2" fill="${HI}"/>` +
      `<ellipse cx="45" cy="9" rx="6" ry="3.2" fill="${HI}"/>` +
      `<circle cx="27" cy="24" r="1.7" fill="#fde047"/>` +
      `<circle cx="52" cy="23" r="1.5" fill="#fef9c3"/>` +
      `<rect x="0" y="29" width="65" height="5" fill="${DEEP}"/>` +
      `<path d="M0 32.8 H65" stroke="${O}" stroke-width="1.6"/>`
  );

  const wall_s = svgWrap(
    65,
    24,
    `<rect x="0" y="0" width="65" height="19" fill="${MID}"/>` +
      `<circle cx="9" cy="10" r="8.5" fill="${LEAF}" stroke="${O}" stroke-width="1.3"/>` +
      `<circle cx="26" cy="11" r="8" fill="${MID}" stroke="${O}" stroke-width="1.3"/>` +
      `<circle cx="43" cy="10" r="9" fill="${LEAF}" stroke="${O}" stroke-width="1.3"/>` +
      `<circle cx="58" cy="11" r="8" fill="${MID}" stroke="${O}" stroke-width="1.3"/>` +
      `<rect x="0" y="0" width="65" height="12" fill="${MID}"/>` +
      `<ellipse cx="12" cy="7" rx="5.5" ry="2.8" fill="${HI}"/>` +
      `<ellipse cx="44" cy="7" rx="6" ry="2.8" fill="${HI}"/>` +
      `<path d="M0 1 H65" stroke="${O}" stroke-width="1.5"/>` +
      `<path d="M0 18 C10 23, 22 23, 32 18 C44 23, 55 23, 65 18 V24 H0 Z" fill="${DEEP}" stroke="${O}" stroke-width="1.2"/>`
  );

  const wall_w = svgWrap(
    24,
    65,
    `<rect x="3" y="0" width="21" height="65" fill="${DEEP}"/>` +
      `<circle cx="9" cy="10" r="8" fill="${MID}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="9" cy="29" r="8.5" fill="${LEAF}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="9" cy="49" r="8.5" fill="${MID}" stroke="${O}" stroke-width="1.4"/>` +
      `<rect x="10" y="0" width="14" height="65" fill="${MID}"/>` +
      `<ellipse cx="15" cy="14" rx="4.2" ry="7" fill="${LEAF}"/>` +
      `<ellipse cx="16" cy="40" rx="4.2" ry="8" fill="${LEAF}"/>` +
      `<ellipse cx="17" cy="12" rx="2.4" ry="4" fill="${HI}"/>` +
      `<ellipse cx="17" cy="41" rx="2.5" ry="4.5" fill="${HI}"/>` +
      `<path d="M23 0 V65" stroke="${O}" stroke-width="1.6"/>`
  );

  const wall_e = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="21" height="65" fill="${DEEP}"/>` +
      `<circle cx="15" cy="10" r="8" fill="${LEAF}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="15" cy="30" r="8.5" fill="${MID}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="15" cy="50" r="8.5" fill="${LEAF}" stroke="${O}" stroke-width="1.4"/>` +
      `<rect x="0" y="0" width="14" height="65" fill="${MID}"/>` +
      `<ellipse cx="9" cy="16" rx="4.2" ry="7" fill="${LEAF}"/>` +
      `<ellipse cx="8" cy="43" rx="4.2" ry="8" fill="${LEAF}"/>` +
      `<ellipse cx="7" cy="14" rx="2.4" ry="4" fill="${HI}"/>` +
      `<ellipse cx="7" cy="43" rx="2.5" ry="4.5" fill="${HI}"/>` +
      `<path d="M1 0 V65" stroke="${O}" stroke-width="1.6"/>`
  );

  const corner_nw = svgWrap(
    24,
    34,
    `<circle cx="14" cy="16" r="12" fill="${DEEP}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="15" cy="14" r="10.5" fill="${MID}" stroke="${O}" stroke-width="1.2"/>` +
      `<circle cx="16" cy="13" r="8.5" fill="${LEAF}"/>` +
      `<ellipse cx="14" cy="10" rx="5" ry="3.2" fill="${HI}"/>` +
      `<rect x="10" y="18" width="14" height="16" fill="${DEEP}"/>` +
      `<path d="M10 18 H24 V31 H10 Z" fill="${MID}"/>` +
      `<circle cx="17" cy="24" r="6" fill="${LEAF}"/>` +
      `<path d="M10 33 H24" stroke="${O}" stroke-width="1.4"/>`
  );

  const corner_ne = svgWrap(
    24,
    34,
    `<circle cx="10" cy="16" r="12" fill="${DEEP}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="9" cy="14" r="10.5" fill="${MID}" stroke="${O}" stroke-width="1.2"/>` +
      `<circle cx="8" cy="13" r="8.5" fill="${LEAF}"/>` +
      `<ellipse cx="10" cy="10" rx="5" ry="3.2" fill="${HI}"/>` +
      `<rect x="0" y="18" width="14" height="16" fill="${DEEP}"/>` +
      `<path d="M0 18 H14 V31 H0 Z" fill="${MID}"/>` +
      `<circle cx="7" cy="24" r="6" fill="${LEAF}"/>` +
      `<path d="M0 33 H14" stroke="${O}" stroke-width="1.4"/>`
  );

  const corner_sw = svgWrap(
    24,
    24,
    `<circle cx="12" cy="11" r="10.5" fill="${DEEP}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="13" cy="10" r="8.5" fill="${MID}"/>` +
      `<circle cx="14" cy="8" r="6.5" fill="${LEAF}"/>` +
      `<ellipse cx="14" cy="7" rx="3.8" ry="2.2" fill="${HI}"/>`
  );

  const corner_se = svgWrap(
    24,
    24,
    `<circle cx="12" cy="11" r="10.5" fill="${DEEP}" stroke="${O}" stroke-width="1.4"/>` +
      `<circle cx="11" cy="10" r="8.5" fill="${MID}"/>` +
      `<circle cx="10" cy="8" r="6.5" fill="${LEAF}"/>` +
      `<ellipse cx="10" cy="7" rx="3.8" ry="2.2" fill="${HI}"/>`
  );

  // Upright stylized tree (trunk straight down, rounded multi-tier canopy pointing UP)
  const prop_tree = svgWrap(
    56,
    72,
    `<ellipse cx="28" cy="66" rx="14" ry="4.5" fill="#091911" opacity="0.55"/>` +
      `<path d="M23 66 L24.5 41 H31.5 L33 66 Z" fill="#6e4327" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<path d="M28 43 H31.2 L32.5 65 H28 Z" fill="#4f2e19" opacity="0.55"/>` +
      `<circle cx="15" cy="37" r="11.5" fill="${MID}" stroke="${O}" stroke-width="1.8"/>` +
      `<circle cx="41" cy="37" r="11.5" fill="${MID}" stroke="${O}" stroke-width="1.8"/>` +
      `<circle cx="28" cy="33" r="15.5" fill="${LEAF}" stroke="${O}" stroke-width="1.8"/>` +
      `<circle cx="17" cy="24" r="11" fill="${LEAF}" stroke="${O}" stroke-width="1.8"/>` +
      `<circle cx="39" cy="24" r="11" fill="${LEAF}" stroke="${O}" stroke-width="1.8"/>` +
      `<circle cx="28" cy="17" r="13.5" fill="${HI}" stroke="${O}" stroke-width="1.8"/>` +
      `<ellipse cx="23" cy="12" rx="6.5" ry="4" fill="#77d699"/>` +
      `<circle cx="15" cy="21" r="4" fill="#63c785"/>` +
      `<circle cx="38" cy="26" r="4.5" fill="${MID}" opacity="0.5"/>`
  );

  // Upright small stump
  const prop_stump = svgWrap(
    32,
    26,
    `<ellipse cx="16" cy="22" rx="13" ry="3.6" fill="#0a1c13" opacity="0.5"/>` +
      `<path d="M6 21 L8 10 H24 L26 21 C22 23.5, 10 23.5, 6 21 Z" fill="#6e4327" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M12 14 V22 M19 15 V22" stroke="#452714" stroke-width="1.4" stroke-linecap="round"/>` +
      `<ellipse cx="16" cy="10" rx="8" ry="4.2" fill="#cfa170" stroke="${O}" stroke-width="1.5"/>` +
      `<ellipse cx="16" cy="10" rx="4.5" ry="2.2" stroke="#9e7144" stroke-width="1.1"/>` +
      `<path d="M23 13 C25 8, 29 8, 28 11 C27 13, 25 13, 23 13 Z" fill="#4ba873" stroke="${O}" stroke-width="1.1"/>`
  );

  // Upright micro-flowers
  const prop_flowers = svgWrap(
    30,
    22,
    `<path d="M8 19 Q8 13 6 10 M16 19 Q16 11 16 7 M23 19 Q23 14 25 11" stroke="#2e7d52" stroke-width="1.8" stroke-linecap="round"/>` +
      `<ellipse cx="10" cy="17" rx="3.2" ry="1.6" transform="rotate(-25 10 17)" fill="#4ba873"/>` +
      `<ellipse cx="20" cy="17" rx="3" ry="1.5" transform="rotate(20 20 17)" fill="#4ba873"/>` +
      `<circle cx="6" cy="9" r="3.4" fill="#fde047" stroke="${O}" stroke-width="1.1"/>` +
      `<circle cx="6" cy="9" r="1.2" fill="#ea580c"/>` +
      `<circle cx="16" cy="6.5" r="3.8" fill="#fef9c3" stroke="${O}" stroke-width="1.1"/>` +
      `<circle cx="16" cy="6.5" r="1.4" fill="#facc15"/>` +
      `<circle cx="25" cy="10.5" r="3.1" fill="#fde047" stroke="${O}" stroke-width="1.1"/>` +
      `<circle cx="25" cy="10.5" r="1.1" fill="#ea580c"/>`
  );

  return {
    wall_n,
    wall_n_alt,
    wall_s,
    wall_w,
    wall_e,
    corner_nw,
    corner_ne,
    corner_sw,
    corner_se,
    prop_tree,
    prop_stump,
    prop_flowers,
  };
}

/* ============================================================================
 * 3. SPORE_SWAMP — Dark mud/earth embankment with hanging roots (NO BRICKS!) + upright mushrooms & reeds
 * ============================================================================ */
function buildSporeSwamp() {
  const O = '#17120c';
  const MOSS = '#585230';
  const MOSS_HI = '#736c40';
  const MUD = '#3d3322';
  const MUD_DARK = '#292115';
  const ROOT = '#5c4932';

  const wall_n = svgWrap(
    65,
    34,
    `<rect x="0" y="0" width="65" height="34" fill="${MUD}"/>` +
      `<path d="M0 0 H65 V10 C55 13, 44 8, 32 11 C20 14, 10 8, 0 11 Z" fill="${MOSS}"/>` +
      `<path d="M0 0 H65 V4 C52 6, 40 2, 26 5 C14 7, 6 3, 0 4 Z" fill="${MOSS_HI}"/>` +
      `<path d="M12 10 C10 18, 16 21, 13 28 M39 9 C42 16, 37 22, 41 30 M56 10 C54 16, 58 19, 55 24" stroke="${ROOT}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M14 17 L19 22 M39 18 L34 23" stroke="${ROOT}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<ellipse cx="26" cy="21" rx="4.5" ry="2.6" fill="${MUD_DARK}"/>` +
      `<ellipse cx="48" cy="24" rx="3.8" ry="2" fill="${MUD_DARK}"/>` +
      `<rect x="0" y="30" width="65" height="4" fill="${MUD_DARK}"/>` +
      `<path d="M0 0.8 H65 M0 33.2 H65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_n_alt = svgWrap(
    65,
    34,
    `<rect x="0" y="0" width="65" height="34" fill="${MUD}"/>` +
      `<path d="M0 0 H65 V11 C52 8, 40 13, 28 10 C16 7, 8 12, 0 10 Z" fill="${MOSS}"/>` +
      `<path d="M0 0 H65 V4 C48 2, 34 6, 18 3 C10 2, 4 5, 0 4 Z" fill="${MOSS_HI}"/>` +
      `<path d="M22 9 C24 17, 19 22, 22 29 M50 10 C47 18, 53 23, 49 30" stroke="${ROOT}" stroke-width="2.5" stroke-linecap="round"/>` +
      `<circle cx="10" cy="20" r="2.2" fill="${MUD_DARK}"/>` +
      `<circle cx="34" cy="23" r="3" fill="${MUD_DARK}"/>` +
      `<ellipse cx="39" cy="12" rx="4" ry="1.8" fill="#6b7a38" opacity="0.7"/>` +
      `<rect x="0" y="30" width="65" height="4" fill="${MUD_DARK}"/>` +
      `<path d="M0 0.8 H65 M0 33.2 H65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_s = svgWrap(
    65,
    24,
    `<rect x="0" y="0" width="65" height="24" fill="${MUD}"/>` +
      `<path d="M0 0 H65 V8 C50 11, 36 6, 20 10 C10 12, 4 8, 0 9 Z" fill="${MOSS}"/>` +
      `<rect x="0" y="0" width="65" height="3" fill="${MOSS_HI}"/>` +
      `<path d="M16 9 C14 14, 18 16, 16 20 M45 8 C47 14, 43 17, 46 21" stroke="${ROOT}" stroke-width="2" stroke-linecap="round"/>` +
      `<rect x="0" y="19" width="65" height="5" fill="${MUD_DARK}"/>` +
      `<path d="M0 0.8 H65 M0 23.2 H65" stroke="${O}" stroke-width="1.6"/>`
  );

  const wall_w = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="24" height="65" fill="${MUD}"/>` +
      `<rect x="0" y="0" width="4" height="65" fill="${MUD_DARK}"/>` +
      `<path d="M15 0 H24 V65 H15 C12 52, 18 39, 14 25 C11 14, 17 7, 15 0 Z" fill="${MOSS}"/>` +
      `<rect x="20.5" y="0" width="3.5" height="65" fill="${MOSS_HI}"/>` +
      `<path d="M14 14 C8 16, 9 23, 5 27 M15 43 C9 46, 10 52, 6 56" stroke="${ROOT}" stroke-width="2.1" stroke-linecap="round"/>` +
      `<path d="M0.8 0 V65 M23.2 0 V65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_e = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="24" height="65" fill="${MUD}"/>` +
      `<rect x="20" y="0" width="4" height="65" fill="${MUD_DARK}"/>` +
      `<path d="M0 0 H9 C12 13, 6 26, 10 40 C13 51, 7 58, 9 65 H0 Z" fill="${MOSS}"/>` +
      `<rect x="0" y="0" width="3.5" height="65" fill="${MOSS_HI}"/>` +
      `<path d="M10 17 C16 19, 15 26, 19 30 M9 46 C15 49, 14 55, 18 59" stroke="${ROOT}" stroke-width="2.1" stroke-linecap="round"/>` +
      `<path d="M0.8 0 V65 M23.2 0 V65" stroke="${O}" stroke-width="1.5"/>`
  );

  const corner_nw = svgWrap(
    24,
    34,
    `<path d="M6 0 H24 V34 H0 V6 Z" fill="${MUD}"/>` +
      `<path d="M6 0 H24 V10 H12 V34 H0 V6 Z" fill="${MOSS}"/>` +
      `<path d="M6 0 H24 V3.5 H6 L3.5 6 V34 H0 V6 Z" fill="${MOSS_HI}" opacity="0.65"/>` +
      `<path d="M11 11 C7 16, 12 22, 9 28" stroke="${ROOT}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<rect x="0" y="30" width="24" height="4" fill="${MUD_DARK}"/>` +
      `<path d="M0.8 34 V6 L6 0.8 H24" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_ne = svgWrap(
    24,
    34,
    `<path d="M0 0 H18 L24 6 V34 H0 Z" fill="${MUD}"/>` +
      `<path d="M0 0 H18 L24 6 V34 H12 V10 H0 Z" fill="${MOSS}"/>` +
      `<path d="M13 11 C17 16, 12 22, 15 28" stroke="${ROOT}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<rect x="0" y="30" width="24" height="4" fill="${MUD_DARK}"/>` +
      `<path d="M0 0.8 H18 L23.2 6 V34" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_sw = svgWrap(
    24,
    24,
    `<path d="M0 0 H24 V24 H6 L0 18 Z" fill="${MUD}"/>` +
      `<path d="M0 0 H24 V8 H0 Z" fill="${MOSS}"/>` +
      `<path d="M0 18 L6 24 H24 V19 H3 Z" fill="${MUD_DARK}"/>` +
      `<path d="M0.8 0 V18 L6 23.2 H24" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_se = svgWrap(
    24,
    24,
    `<path d="M0 0 H24 V18 L18 24 H0 Z" fill="${MUD}"/>` +
      `<path d="M0 0 H24 V8 H0 Z" fill="${MOSS}"/>` +
      `<path d="M0 19 H21 L24 18 L18 24 H0 Z" fill="${MUD_DARK}"/>` +
      `<path d="M23.2 0 V18 L18 23.2 H0" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  // Upright olive/turquoise mushroom cluster
  const prop_mushrooms_olive = svgWrap(
    36,
    30,
    `<ellipse cx="18" cy="26" rx="13" ry="3" fill="#17120c" opacity="0.48"/>` +
      `<rect x="9" y="16" width="4.5" height="9" rx="1.8" fill="#e5dec9" stroke="${O}" stroke-width="1.3"/>` +
      `<path d="M3 17 C3 9, 19.5 9, 19.5 17 Z" fill="#84cc16" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<circle cx="9" cy="13" r="1.7" fill="#d9f99d"/>` +
      `<circle cx="14.5" cy="14" r="1.3" fill="#d9f99d"/>` +
      `<rect x="21" y="14" width="5" height="12" rx="2" fill="#e5dec9" stroke="${O}" stroke-width="1.3"/>` +
      `<path d="M14.5 15 C14.5 5, 32.5 5, 32.5 15 Z" fill="#2dd4bf" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<circle cx="21" cy="10" r="2" fill="#ccfbf1"/>` +
      `<circle cx="27" cy="12" r="1.5" fill="#ccfbf1"/>`
  );

  // Upright violet mushroom pair
  const prop_mushrooms_violet = svgWrap(
    34,
    30,
    `<ellipse cx="17" cy="26" rx="12" ry="3" fill="#17120c" opacity="0.48"/>` +
      `<rect x="12" y="14" width="5.5" height="12" rx="2" fill="#e9e1f5" stroke="${O}" stroke-width="1.4"/>` +
      `<path d="M5 15 C5 4, 24.5 4, 24.5 15 Z" fill="#9333ea" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<circle cx="11.5" cy="9.5" r="2.1" fill="#e9d5ff"/>` +
      `<circle cx="18.5" cy="11.5" r="1.6" fill="#d8b4fe"/>` +
      `<rect x="23" y="19" width="3.8" height="7" rx="1.5" fill="#e9e1f5" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M19 20 C19 13.5, 31 13.5, 31 20 Z" fill="#a855f7" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/>` +
      `<circle cx="24" cy="16.5" r="1.3" fill="#f3e8ff"/>`
  );

  // Upright tuft of reeds + cattail
  const prop_reeds = svgWrap(
    26,
    34,
    `<path d="M9 32 Q6 20 4 11 M13 32 Q13 18 14 5 M17 32 Q20 20 22 12" stroke="#4d7c0f" stroke-width="2.1" stroke-linecap="round"/>` +
      `<path d="M13 32 Q11 22 9 18" stroke="#65a30d" stroke-width="1.6" stroke-linecap="round"/>` +
      `<rect x="11.2" y="8.5" width="4.8" height="10.5" rx="2.4" fill="#6e4327" stroke="${O}" stroke-width="1.3"/>` +
      `<path d="M13.6 8.5 V3.5" stroke="#4d7c0f" stroke-width="1.5" stroke-linecap="round"/>` +
      `<rect x="2.8" y="14" width="3.6" height="7" rx="1.8" fill="#5c3820" stroke="${O}" stroke-width="1.1"/>`
  );

  return {
    wall_n,
    wall_n_alt,
    wall_s,
    wall_w,
    wall_e,
    corner_nw,
    corner_ne,
    corner_sw,
    corner_se,
    prop_mushrooms_olive,
    prop_mushrooms_violet,
    prop_reeds,
  };
}

/* ============================================================================
 * 4. FROZEN_PEAK — Blue-slate rock crowned with snow & icicles + upright cyan crystals
 * ============================================================================ */
function buildFrozenPeak() {
  const O = '#0e2236';
  const SNOW = '#eef8ff';
  const SNOW_MID = '#bfe6fb';
  const ROCK = '#486b88';
  const ROCK_DARK = '#2e4861';
  const BASE = '#1c3147';

  const wall_n = svgWrap(
    65,
    34,
    `<rect x="0" y="0" width="65" height="34" fill="${ROCK_DARK}"/>` +
      `<polygon points="0,12 22,12 18,31 0,31" fill="${ROCK}" stroke="${O}" stroke-width="1.1"/>` +
      `<polygon points="23,12 48,12 52,31 20,31" fill="${ROCK_DARK}" stroke="${O}" stroke-width="1.1"/>` +
      `<polygon points="49,12 65,12 65,31 53,31" fill="${ROCK}" stroke="${O}" stroke-width="1.1"/>` +
      `<path d="M0 0 H65 V12 L59 17 L55 12 L42 13 L38 19 L34 12 L19 13 L14 20 L10 12 L0 13 Z" fill="${SNOW_MID}" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M0 0 H65 V8 C50 10, 35 6, 20 9 C10 11, 4 7, 0 8 Z" fill="${SNOW}"/>` +
      `<rect x="0" y="30" width="65" height="4" fill="${BASE}"/>` +
      `<path d="M0 0.8 H65 M0 33.2 H65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_n_alt = svgWrap(
    65,
    34,
    `<rect x="0" y="0" width="65" height="34" fill="${ROCK_DARK}"/>` +
      `<polygon points="0,12 31,12 36,31 0,31" fill="${ROCK_DARK}" stroke="${O}" stroke-width="1.1"/>` +
      `<polygon points="32,12 65,12 65,31 37,31" fill="${ROCK}" stroke="${O}" stroke-width="1.1"/>` +
      `<path d="M0 0 H65 V12 L50 13 L45 21 L41 12 L27 12 L23 17 L20 12 L8 12 L4 18 L0 12 Z" fill="${SNOW_MID}" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M0 0 H65 V7.5 C50 5.5, 34 10, 18 7 C10 6, 4 9, 0 7.5 Z" fill="${SNOW}"/>` +
      `<rect x="0" y="30" width="65" height="4" fill="${BASE}"/>` +
      `<path d="M0 0.8 H65 M0 33.2 H65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_s = svgWrap(
    65,
    24,
    `<rect x="0" y="0" width="65" height="24" fill="${ROCK_DARK}"/>` +
      `<path d="M0 0 H65 V11 C50 13, 35 9, 18 12 C9 13, 3 10, 0 11 Z" fill="${SNOW_MID}"/>` +
      `<rect x="0" y="0" width="65" height="5.5" fill="${SNOW}"/>` +
      `<path d="M0 11 H65" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="0" y="19" width="65" height="5" fill="${BASE}"/>` +
      `<path d="M0 0.8 H65 M0 23.2 H65" stroke="${O}" stroke-width="1.6"/>`
  );

  const wall_w = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="24" height="65" fill="${ROCK_DARK}"/>` +
      `<rect x="0" y="0" width="4" height="65" fill="${BASE}"/>` +
      `<polygon points="4,0 14,0 14,32 4,36" fill="${ROCK}" stroke="${O}" stroke-width="1"/>` +
      `<path d="M13 0 H24 V65 H13 C10 52, 16 38, 12 24 C10 14, 15 6, 13 0 Z" fill="${SNOW_MID}" stroke="${O}" stroke-width="1.1"/>` +
      `<rect x="18" y="0" width="6" height="65" fill="${SNOW}"/>` +
      `<path d="M0.8 0 V65 M23.2 0 V65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_e = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="24" height="65" fill="${ROCK_DARK}"/>` +
      `<rect x="20" y="0" width="4" height="65" fill="${BASE}"/>` +
      `<polygon points="10,0 20,0 20,30 10,34" fill="${ROCK}" stroke="${O}" stroke-width="1"/>` +
      `<path d="M0 0 H11 C14 13, 8 27, 12 41 C14 51, 9 59, 11 65 H0 Z" fill="${SNOW_MID}" stroke="${O}" stroke-width="1.1"/>` +
      `<rect x="0" y="0" width="6" height="65" fill="${SNOW}"/>` +
      `<path d="M0.8 0 V65 M23.2 0 V65" stroke="${O}" stroke-width="1.5"/>`
  );

  const corner_nw = svgWrap(
    24,
    34,
    `<path d="M5 0 H24 V34 H0 V5 Z" fill="${ROCK_DARK}"/>` +
      `<path d="M5 0 H24 V12 H11 V34 H0 V5 Z" fill="${SNOW_MID}"/>` +
      `<path d="M5 0 H24 V7 H7 V34 H0 V5 Z" fill="${SNOW}"/>` +
      `<path d="M11 12 L15 19 L19 12" fill="${SNOW_MID}" stroke="${O}" stroke-width="1.1" stroke-linejoin="round"/>` +
      `<rect x="0" y="30" width="24" height="4" fill="${BASE}"/>` +
      `<path d="M0.8 34 V5 L5 0.8 H24" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_ne = svgWrap(
    24,
    34,
    `<path d="M0 0 H19 L24 5 V34 H0 Z" fill="${ROCK_DARK}"/>` +
      `<path d="M0 0 H19 L24 5 V34 H13 V12 H0 Z" fill="${SNOW_MID}"/>` +
      `<path d="M0 0 H19 L24 5 V34 H17 V7 H0 Z" fill="${SNOW}"/>` +
      `<path d="M5 12 L9 19 L13 12" fill="${SNOW_MID}" stroke="${O}" stroke-width="1.1" stroke-linejoin="round"/>` +
      `<rect x="0" y="30" width="24" height="4" fill="${BASE}"/>` +
      `<path d="M0 0.8 H19 L23.2 5 V34" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_sw = svgWrap(
    24,
    24,
    `<path d="M0 0 H24 V24 H5 L0 19 Z" fill="${ROCK_DARK}"/>` +
      `<path d="M0 0 H24 V10 H0 Z" fill="${SNOW_MID}"/>` +
      `<rect x="0" y="0" width="24" height="5" fill="${SNOW}"/>` +
      `<path d="M0 19 L5 24 H24 V19 H3 Z" fill="${BASE}"/>` +
      `<path d="M0.8 0 V19 L5 23.2 H24" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_se = svgWrap(
    24,
    24,
    `<path d="M0 0 H24 V19 L19 24 H0 Z" fill="${ROCK_DARK}"/>` +
      `<path d="M0 0 H24 V10 H0 Z" fill="${SNOW_MID}"/>` +
      `<rect x="0" y="0" width="24" height="5" fill="${SNOW}"/>` +
      `<path d="M0 19 H21 L24 19 L19 24 H0 Z" fill="${BASE}"/>` +
      `<path d="M23.2 0 V19 L19 23.2 H0" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  // Upright faceted cyan crystal spire cluster
  const prop_crystal_tall = svgWrap(
    32,
    42,
    `<polygon points="4,39 1,22 7,15 13,24 11,39" fill="#0284c7" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<polygon points="7,15 7,39 1,22" fill="#38bdf8" opacity="0.65"/>` +
      `<polygon points="21,39 19,21 26,13 30,24 27,39" fill="#0ea5e9" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<polygon points="26,13 24,39 19,21" fill="#7dd3fc" opacity="0.7"/>` +
      `<polygon points="10,40 8,16 16,3 24,16 22,40" fill="#0ea5e9" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<polygon points="16,3 16,40 10,40 8,16" fill="#38bdf8"/>` +
      `<polygon points="16,3 16,24 11,16" fill="#e0f2fe"/>` +
      `<ellipse cx="16" cy="39.5" rx="11" ry="2.2" fill="#0e2236" opacity="0.4"/>`
  );

  // Upright compact twin cyan crystal shards
  const prop_crystal_small = svgWrap(
    26,
    28,
    `<polygon points="5,25 3,13 9,5 15,14 13,25" fill="#0ea5e9" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<polygon points="9,5 9,25 5,25 3,13" fill="#7dd3fc"/>` +
      `<polygon points="13,25 14,15 20,9 24,17 21,25" fill="#0284c7" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<polygon points="20,9 18,25 13,25 14,15" fill="#38bdf8"/>`
  );

  // Hanging icicle cluster pointing straight down from north snow lip
  const prop_icicles = svgWrap(
    48,
    22,
    `<path d="M2 2 H46 V5 L41 14 L38 5 L30 5 L25 20 L20 5 L13 5 L9 15 L5 5 L2 5 Z" fill="#bae6fd" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/>` +
      `<polygon points="25,20 25,5 22,5" fill="#f0f9ff"/>` +
      `<polygon points="9,15 9,5 6.5,5" fill="#f0f9ff"/>` +
      `<polygon points="41,14 41,5 39,5" fill="#f0f9ff"/>`
  );

  return {
    wall_n,
    wall_n_alt,
    wall_s,
    wall_w,
    wall_e,
    corner_nw,
    corner_ne,
    corner_sw,
    corner_se,
    prop_crystal_tall,
    prop_crystal_small,
    prop_icicles,
  };
}

/* ============================================================================
 * 5. VOLCANIC_ABYSS — Faceted dark basalt/obsidian rock + flat orange-red magma cracks
 * ============================================================================ */
function buildVolcanicAbyss() {
  const O = '#0e0a12';
  const TOP = '#474054';
  const TOP_HI = '#5b526b';
  const F1 = '#332e3d';
  const F2 = '#26222e';
  const BASE = '#17141c';

  const wall_n = svgWrap(
    65,
    34,
    `<rect x="0" y="0" width="65" height="34" fill="${F2}"/>` +
      `<polygon points="0,0 65,0 65,10 0,10" fill="${TOP}"/>` +
      `<rect x="0" y="0" width="65" height="2.8" fill="${TOP_HI}"/>` +
      `<polygon points="0,11 21,11 16,30 0,30" fill="${F1}" stroke="${O}" stroke-width="1.2"/>` +
      `<polygon points="22,11 45,11 50,24 44,30 17,30" fill="${F2}" stroke="${O}" stroke-width="1.2"/>` +
      `<polygon points="46,11 65,11 65,30 45,30 51,24" fill="${F1}" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M24 0 V10 M51 0 V10 M0 10.5 H65" stroke="${O}" stroke-width="1.3"/>` +
      `<rect x="0" y="30" width="65" height="4" fill="${BASE}"/>` +
      `<path d="M0 0.8 H65 M0 33.2 H65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_n_alt = svgWrap(
    65,
    34,
    `<rect x="0" y="0" width="65" height="34" fill="${F2}"/>` +
      `<polygon points="0,0 65,0 65,10 0,10" fill="${TOP}"/>` +
      `<rect x="0" y="0" width="65" height="2.8" fill="${TOP_HI}"/>` +
      `<polygon points="0,11 33,11 28,22 34,30 0,30" fill="${F2}" stroke="${O}" stroke-width="1.2"/>` +
      `<polygon points="34,11 65,11 65,30 35,30 29,22" fill="${F1}" stroke="${O}" stroke-width="1.2"/>` +
      `<path d="M13 0 V10 M41 0 V10 M0 10.5 H65" stroke="${O}" stroke-width="1.3"/>` +
      `<rect x="0" y="30" width="65" height="4" fill="${BASE}"/>` +
      `<path d="M0 0.8 H65 M0 33.2 H65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_s = svgWrap(
    65,
    24,
    `<rect x="0" y="0" width="65" height="24" fill="${F2}"/>` +
      `<rect x="0" y="0" width="65" height="8" fill="${TOP}"/>` +
      `<rect x="0" y="0" width="65" height="2.5" fill="${TOP_HI}"/>` +
      `<polygon points="0,9 29,9 34,20 0,20" fill="${F1}" stroke="${O}" stroke-width="1.2"/>` +
      `<polygon points="30,9 65,9 65,20 35,20" fill="${F2}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="0" y="20" width="65" height="4" fill="${BASE}"/>` +
      `<path d="M0 0.8 H65 M0 23.2 H65" stroke="${O}" stroke-width="1.6"/>`
  );

  const wall_w = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="24" height="65" fill="${F2}"/>` +
      `<rect x="0" y="0" width="4" height="65" fill="${BASE}"/>` +
      `<rect x="17" y="0" width="7" height="65" fill="${TOP}"/>` +
      `<rect x="21.5" y="0" width="2.5" height="65" fill="${TOP_HI}"/>` +
      `<polygon points="4,0 16,0 16,28 4,34" fill="${F1}" stroke="${O}" stroke-width="1.1"/>` +
      `<polygon points="4,35 16,29 16,65 4,65" fill="${F2}" stroke="${O}" stroke-width="1.1"/>` +
      `<path d="M0.8 0 V65 M23.2 0 V65" stroke="${O}" stroke-width="1.5"/>`
  );

  const wall_e = svgWrap(
    24,
    65,
    `<rect x="0" y="0" width="24" height="65" fill="${F2}"/>` +
      `<rect x="20" y="0" width="4" height="65" fill="${BASE}"/>` +
      `<rect x="0" y="0" width="7" height="65" fill="${TOP}"/>` +
      `<rect x="0" y="0" width="2.5" height="65" fill="${TOP_HI}"/>` +
      `<polygon points="8,0 20,0 20,31 8,25" fill="${F2}" stroke="${O}" stroke-width="1.1"/>` +
      `<polygon points="8,26 20,32 20,65 8,65" fill="${F1}" stroke="${O}" stroke-width="1.1"/>` +
      `<path d="M0.8 0 V65 M23.2 0 V65" stroke="${O}" stroke-width="1.5"/>`
  );

  const corner_nw = svgWrap(
    24,
    34,
    `<path d="M5 0 H24 V34 H0 V5 Z" fill="${F2}"/>` +
      `<path d="M5 0 H24 V10 H10 V34 H0 V5 Z" fill="${TOP}"/>` +
      `<polygon points="4,11 23,11 23,30 4,30" fill="${F1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="0" y="30" width="24" height="4" fill="${BASE}"/>` +
      `<path d="M0.8 34 V5 L5 0.8 H24" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_ne = svgWrap(
    24,
    34,
    `<path d="M0 0 H19 L24 5 V34 H0 Z" fill="${F2}"/>` +
      `<path d="M0 0 H19 L24 5 V34 H14 V10 H0 Z" fill="${TOP}"/>` +
      `<polygon points="1,11 20,11 20,30 1,30" fill="${F1}" stroke="${O}" stroke-width="1.2"/>` +
      `<rect x="0" y="30" width="24" height="4" fill="${BASE}"/>` +
      `<path d="M0 0.8 H19 L23.2 5 V34" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_sw = svgWrap(
    24,
    24,
    `<path d="M0 0 H24 V24 H5 L0 19 Z" fill="${F2}"/>` +
      `<path d="M0 0 H24 V8 H0 Z" fill="${TOP}"/>` +
      `<path d="M0 19 L5 24 H24 V20 H3 Z" fill="${BASE}"/>` +
      `<path d="M0.8 0 V19 L5 23.2 H24" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  const corner_se = svgWrap(
    24,
    24,
    `<path d="M0 0 H24 V19 L19 24 H0 Z" fill="${F2}"/>` +
      `<path d="M0 0 H24 V8 H0 Z" fill="${TOP}"/>` +
      `<path d="M0 20 H21 L24 19 L19 24 H0 Z" fill="${BASE}"/>` +
      `<path d="M23.2 0 V19 L19 23.2 H0" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>`
  );

  // Branching flat magma crack inlaid on north basalt face (zero blur!)
  const prop_magma_crack_a = svgWrap(
    58,
    32,
    `<path d="M6 27 L18 20 L27 23 L38 12 L48 16 L54 6" stroke="#dc2626" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M18 20 L14 9 M38 12 L34 4" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M6 27 L18 20 L27 23 L38 12 L48 16 L54 6" stroke="#f97316" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M18 20 L14 9 M38 12 L34 4" stroke="#f97316" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M18 20 L27 23 L38 12" stroke="#facc15" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`
  );

  // Vertical jagged magma fissure inlaid on east/west basalt strips
  const prop_magma_crack_b = svgWrap(
    22,
    56,
    `<path d="M11 4 L7 18 L15 28 L9 41 L13 52" stroke="#dc2626" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M15 28 L20 33" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M11 4 L7 18 L15 28 L9 41 L13 52" stroke="#f97316" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M7 18 L15 28 L9 41" stroke="#facc15" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`
  );

  // Compact glowing magma rock fissure for north/south rims
  const prop_magma_vent = svgWrap(
    42,
    28,
    `<path d="M5 20 L16 14 L24 17 L36 9" stroke="#dc2626" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M16 14 L18 6" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/>` +
      `<path d="M5 20 L16 14 L24 17 L36 9" stroke="#f97316" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M16 14 L24 17" stroke="#facc15" stroke-width="1.2" stroke-linecap="round"/>`
  );

  return {
    wall_n,
    wall_n_alt,
    wall_s,
    wall_w,
    wall_e,
    corner_nw,
    corner_ne,
    corner_sw,
    corner_se,
    prop_magma_crack_a,
    prop_magma_crack_b,
    prop_magma_vent,
  };
}

const BIOME_BUILDERS = {
  catacombs: buildCatacombs,
  enchanted_forest: buildEnchantedForest,
  spore_swamp: buildSporeSwamp,
  frozen_peak: buildFrozenPeak,
  volcanic_abyss: buildVolcanicAbyss,
};

let totalBytes = 0;
let fileCount = 0;

for (const [biomeDir, builder] of Object.entries(BIOME_BUILDERS)) {
  const dirPath = path.join(OUT_DIR, biomeDir);
  fs.mkdirSync(dirPath, { recursive: true });
  const files = builder();
  for (const [name, content] of Object.entries(files)) {
    const filePath = path.join(dirPath, `${name}.svg`);
    fs.writeFileSync(filePath, content, 'utf8');
    totalBytes += Buffer.byteLength(content, 'utf8');
    fileCount += 1;
  }
}

console.log(`Generated ${fileCount} biome SVG assets (${(totalBytes / 1024).toFixed(2)} KB total).`);
