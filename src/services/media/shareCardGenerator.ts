import tokens from '../../styles/tokens.json';

export interface ShareCardInput {
  title: string;
  arabic?: string;
  transliteration?: string;
  translation: string;
  reference: string;
  language: 'id' | 'en';
}

interface ShareCardPalette {
  bg: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
  gold: string;
  accent: string;
  fontSans: string;
  fontMono: string;
  fontArabic: string;
}

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;
const PADDING_X = 88;

function readCssVar(style: CSSStyleDeclaration | null, name: string, fallback: string): string {
  if (!style) return fallback;
  const value = style.getPropertyValue(name).trim();
  return value.length > 0 ? value : fallback;
}

function resolvePalette(): ShareCardPalette {
  let rootStyle: CSSStyleDeclaration | null = null;
  let nightStyle: CSSStyleDeclaration | null = null;

  if (typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
    rootStyle = getComputedStyle(document.documentElement);
    const nightEl = document.querySelector('.mp-night');
    if (nightEl) {
      nightStyle = getComputedStyle(nightEl);
    }
  }

  const theme = nightStyle ?? rootStyle;

  return {
    bg: readCssVar(theme, '--mp-night-bg', readCssVar(nightStyle, '--mp-bg', tokens.color['dark-bg'])),
    surface: readCssVar(
      theme,
      '--mp-night-surface',
      readCssVar(nightStyle, '--mp-surface', tokens.color['dark-surface']),
    ),
    border: readCssVar(nightStyle, '--mp-border', tokens.color['dark-border']),
    text: readCssVar(
      theme,
      '--mp-night-text',
      readCssVar(nightStyle, '--mp-text', tokens.color['dark-text']),
    ),
    textMuted: readCssVar(
      theme,
      '--mp-night-text-muted',
      readCssVar(nightStyle, '--mp-text-muted', tokens.color['dark-text-muted']),
    ),
    gold: readCssVar(
      theme,
      '--mp-gold-decor',
      readCssVar(theme, '--mp-gold', tokens.color['dark-gold-decor']),
    ),
    accent: readCssVar(nightStyle, '--mp-accent', tokens.color['dark-accent']),
    fontSans: readCssVar(rootStyle, '--mp-font-sans', tokens.font.sans),
    fontMono: readCssVar(rootStyle, '--mp-font-mono', tokens.font.mono),
    fontArabic: readCssVar(rootStyle, '--mp-font-arabic', tokens.font.arabic),
  };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        const truncated =
          ctx.measureText(rest).width > maxWidth ? `${rest.slice(0, 72).trimEnd()}…` : rest;
        lines.push(truncated);
        return lines;
      }
    }
  }

  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  strokeColor: string,
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const angle = (Math.PI / 8) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.28;
  ctx.stroke();
  ctx.restore();
}

/**
 * Render an editorial verse or dua share card as a `1080x1350` PNG `Blob`
 * using live CSS custom properties (with `tokens.json` fallback — zero raw hex literals).
 */
export async function generateVerseOrDuaShareCard(
  input: ShareCardInput,
): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('Share card generation requires a browser DOM environment.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }

  const palette = resolvePalette();
  const contentWidth = CARD_WIDTH - PADDING_X * 2;

  // Base background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Subtle decorative glow
  const glow = ctx.createRadialGradient(
    CARD_WIDTH * 0.85,
    CARD_HEIGHT * 0.08,
    40,
    CARD_WIDTH * 0.85,
    CARD_HEIGHT * 0.08,
    620,
  );
  glow.addColorStop(0, palette.accent);
  glow.addColorStop(1, palette.bg);
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.restore();

  // Inner editorial card frame
  const cardX = 48;
  const cardY = 48;
  const cardW = CARD_WIDTH - 96;
  const cardH = CARD_HEIGHT - 96;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.save();
  ctx.fillStyle = palette.surface;
  ctx.globalAlpha = 0.72;
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Decorative 8-point star motifs in corners
  drawEightPointStar(ctx, CARD_WIDTH - 130, 140, 44, 20, palette.gold);
  drawEightPointStar(ctx, 130, CARD_HEIGHT - 140, 34, 15, palette.accent);

  // Eyebrow header
  let cursorY = 128;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = `600 22px ${palette.fontMono}`;
  ctx.fillStyle = palette.gold;
  ctx.fillText('//', PADDING_X, cursorY);
  ctx.fillStyle = palette.textMuted;
  ctx.fillText(
    input.language === 'id' ? 'MUSLIM PINTAR' : 'MUSLIM PINTAR',
    PADDING_X + 42,
    cursorY,
  );

  // Title
  cursorY += 52;
  ctx.font = `700 36px ${palette.fontSans}`;
  ctx.fillStyle = palette.text;
  const titleLines = wrapTextLines(ctx, input.title, contentWidth, 2);
  for (const line of titleLines) {
    ctx.fillText(line, PADDING_X, cursorY);
    cursorY += 46;
  }

  // Hairline gold divider
  cursorY += 20;
  ctx.fillStyle = palette.gold;
  ctx.fillRect(PADDING_X, cursorY, 96, 4);
  cursorY += 44;

  // Optional Arabic verse / dua (RTL)
  if (input.arabic && input.arabic.trim().length > 0) {
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = `400 50px ${palette.fontArabic}`;
    ctx.fillStyle = palette.text;
    const arabicLines = wrapTextLines(ctx, input.arabic, contentWidth, 6);
    for (const line of arabicLines) {
      ctx.fillText(line, CARD_WIDTH - PADDING_X, cursorY);
      cursorY += 86;
    }
    ctx.restore();
    cursorY += 24;
  }

  // Optional transliteration
  if (input.transliteration && input.transliteration.trim().length > 0) {
    ctx.textAlign = 'left';
    ctx.font = `italic 400 26px ${palette.fontSans}`;
    ctx.fillStyle = palette.accent;
    const translitLines = wrapTextLines(ctx, input.transliteration, contentWidth, 4);
    for (const line of translitLines) {
      ctx.fillText(line, PADDING_X, cursorY);
      cursorY += 38;
    }
    cursorY += 24;
  }

  // Translation body
  ctx.textAlign = 'left';
  ctx.font = `400 30px ${palette.fontSans}`;
  ctx.fillStyle = palette.textMuted;
  const translationLines = wrapTextLines(ctx, input.translation, contentWidth, 8);
  for (const line of translationLines) {
    if (cursorY > CARD_HEIGHT - 220) break;
    ctx.fillText(line, PADDING_X, cursorY);
    cursorY += 46;
  }

  // Reference pill & footer
  const footerY = CARD_HEIGHT - 138;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PADDING_X, footerY - 28);
  ctx.lineTo(CARD_WIDTH - PADDING_X, footerY - 28);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `600 24px ${palette.fontMono}`;
  ctx.fillStyle = palette.gold;
  ctx.fillText(input.reference, PADDING_X, footerY);

  ctx.textAlign = 'right';
  ctx.font = `400 20px ${palette.fontSans}`;
  ctx.fillStyle = palette.textMuted;
  ctx.fillText(
    input.language === 'id' ? 'Dibagikan dari Muslim Pintar' : 'Shared via Muslim Pintar',
    CARD_WIDTH - PADDING_X,
    footerY + 2,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode share card PNG blob.'));
      },
      'image/png',
    );
  });
}

/** Trigger a browser file download for a generated PNG share card blob. */
export function downloadShareCardPng(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('Downloading a share card requires a browser environment.');
  }
  const safeBase = filename.trim().replace(/[^a-zA-Z0-9._-]+/g, '-') || 'muslim-pintar-card';
  const finalName = safeBase.endsWith('.png') ? safeBase : `${safeBase}.png`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = finalName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
