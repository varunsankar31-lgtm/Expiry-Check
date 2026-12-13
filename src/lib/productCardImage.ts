import type { LibraryItem } from '../types';

export interface ProductCardAsset {
  dataUrl: string;
  blob: Blob;
  filename: string;
}

function sanitizeFilename(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return `expiry-check-${slug || 'product'}.png`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    lines.length = maxLines;
  }
  const lastIdx = lines.length - 1;
  if (lastIdx >= 0 && ctx.measureText(lines[lastIdx]).width > maxWidth) {
    let trimmed = lines[lastIdx];
    while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    lines[lastIdx] = `${trimmed}…`;
  }
  return lines;
}

/**
 * Generates a neat, high-DPI visual PNG safety card image for a saved Library item.
 */
export async function generateProductCardImage(item: LibraryItem): Promise<ProductCardAsset> {
  const width = 1080;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const isSafe = item.status === 'ok';
  const isExpired = item.status === 'expired';
  const accent = isSafe ? '#10B981' : isExpired ? '#EF4444' : '#F59E0B';
  const accentSoft = isSafe
    ? 'rgba(16, 185, 129, 0.22)'
    : isExpired
      ? 'rgba(239, 68, 68, 0.22)'
      : 'rgba(245, 158, 11, 0.22)';
  const accentGlow = isSafe
    ? 'rgba(52, 211, 153, 0.34)'
    : isExpired
      ? 'rgba(248, 113, 113, 0.32)'
      : 'rgba(251, 191, 36, 0.30)';
  const statusLabel = isSafe ? 'SAFE TO USE' : isExpired ? 'EXPIRED' : 'CHECK LABEL';

  // Deep obsidian background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0E1311');
  bgGrad.addColorStop(0.55, '#0A0A0A');
  bgGrad.addColorStop(1, '#050706');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient side edge glow
  const leftGlow = ctx.createRadialGradient(80, height * 0.5, 20, 80, height * 0.5, 360);
  leftGlow.addColorStop(0, accentSoft);
  leftGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, width, height);

  const rightGlow = ctx.createRadialGradient(
    width - 100,
    height * 0.28,
    20,
    width - 100,
    height * 0.28,
    380
  );
  rightGlow.addColorStop(0, accentSoft);
  rightGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightGlow;
  ctx.fillRect(0, 0, width, height);

  // Elevated card frame
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 36);
  const cardGrad = ctx.createLinearGradient(48, 48, 48, height - 48);
  cardGrad.addColorStop(0, 'rgba(24, 33, 29, 0.92)');
  cardGrad.addColorStop(1, 'rgba(11, 15, 13, 0.96)');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.stroke();

  // Top brand eyebrow
  ctx.fillStyle = '#34D399';
  ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('EXPIRY CHECK', 100, 126);

  // Status badge pill (top right)
  ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const badgeTextW = ctx.measureText(statusLabel).width;
  const badgeW = badgeTextW + 56;
  const badgeH = 54;
  const badgeX = width - 100 - badgeW;
  const badgeY = 92;

  ctx.save();
  ctx.shadowColor = accentGlow;
  ctx.shadowBlur = 24;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 27);
  ctx.fillStyle = accentSoft;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = isSafe ? '#A7F3D0' : isExpired ? '#FECACA' : '#FDE68A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(statusLabel, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Product Name (large bold typography)
  ctx.fillStyle = '#F8FAF9';
  ctx.font = '700 62px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const nameLines = wrapTextLines(ctx, item.productName || 'Scanned Product', width - 210, 2);
  let cursorY = 264;
  nameLines.forEach((line) => {
    ctx.fillText(line, 100, cursorY);
    cursorY += 74;
  });

  // Divider accent hairline
  const dividerY = Math.max(365, cursorY + 12);
  const lineGrad = ctx.createLinearGradient(100, dividerY, width - 100, dividerY);
  lineGrad.addColorStop(0, accent);
  lineGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.14)');
  lineGrad.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
  ctx.fillStyle = lineGrad;
  ctx.fillRect(100, dividerY, width - 200, 2);

  // Valid Until date readout
  const untilValue = item.validUntil?.trim() || 'Check printed label';
  ctx.fillStyle = '#94A69F';
  ctx.font = '600 22px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('VALID UNTIL', 100, dividerY + 56);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 42px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(untilValue, 100, dividerY + 108);

  // Saved footer timestamp + disclaimer
  const savedDate = new Date(item.createdAt || Date.now()).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
  ctx.font = '500 20px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(`Saved ${savedDate} · Always verify printed labels before use.`, 100, height - 84);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Failed to encode product card image'));
    }, 'image/png');
  });

  return {
    dataUrl,
    blob,
    filename: sanitizeFilename(item.productName),
  };
}
