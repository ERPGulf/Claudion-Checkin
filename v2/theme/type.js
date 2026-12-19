/** Text styles from Figma. [size, lineHeight, letterSpacing %, weight]. */
const A = { 400: 'Archivo_400Regular', 500: 'Archivo_500Medium', 600: 'Archivo_600SemiBold' };
const M = { 500: 'IBMPlexMono_500Medium', 600: 'IBMPlexMono_600SemiBold' };
const N = { 400: 'NotoSansArabic_400Regular', 500: 'NotoSansArabic_500Medium', 600: 'NotoSansArabic_600SemiBold' };

// Titles are SemiBold, not Bold: size makes the hierarchy, so a screen uses three weights (400, 500, 600).
const STYLES = {
  clock: [80, 80, -3, 600, 'clock'],
  display: [40, 44, -2, 600],
  titleL: [28, 34, -1.5, 600],
  title: [20, 26, -1, 600],
  heading: [18, 24, -0.5, 600],
  headline: [16, 22, -0.3, 600],
  button: [16, 20, 0, 600],
  body: [15, 22, 0, 400],
  bodyM: [15, 22, 0, 500],
  bodyS: [14, 20, 0, 400],
  label: [14, 18, 0, 600],
  caption: [13, 18, 0, 500],
  badge: [13, 16, 1, 600],
  numL: [32, 36, -2, 600],
  numM: [22, 26, -1, 600],
  mono: [13, 18, 0, 500, 'mono'],
  monoM: [14, 20, 0, 500, 'mono'],
  code: [36, 40, -2, 600, 'mono'],
};

/** Clock digits and machine codes keep the Latin face in both languages. */
export const LATIN_ONLY = new Set(['clock', 'mono', 'monoM', 'code']);

export function textStyle(variant, arabic) {
  const [fontSize, lineHeight, tracking, weight, face] = STYLES[variant] || STYLES.body;
  const ar = arabic && !LATIN_ONLY.has(variant);
  return {
    fontFamily: face === 'clock' ? 'ArchivoClock_600SemiBold' : (face === 'mono' ? M : ar ? N : A)[weight],
    fontSize,
    lineHeight,
    letterSpacing: ar ? 0 : (fontSize * tracking) / 100,
    // Digits must not jitter in clocks, totals and tables.
    fontVariant: ['tabular-nums'],
  };
}
export const VARIANTS = Object.keys(STYLES);
