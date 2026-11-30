import { SEVERITY_META, type EsriLayerId, type TsunamiEvent } from '../types/tsunami';
import {
  AGENCY_BRANDS,
  drawAgencyLogoOnCanvas,
  drawAppIconOnCanvas,
} from './brandGraphics';
import {
  buildOfficialEventBulletinText,
  extractBulletinExcerptForImage,
} from './bulletinText';
import {
  formatCoordinates,
  formatLocalDateTime,
  getLocalTimeZoneLabel,
} from './formatters';

export type CardThemeStyle = 'ocean-dark' | 'editorial-light' | 'high-alert';

export interface Card45Options {
  themeStyle: CardThemeStyle;
  esriLayer: EsriLayerId;
  showPropagationRings: boolean;
  showSummary: boolean;
  customNote?: string;
}

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;

function lonToTileX(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * Math.pow(2, zoom);
}

function latToTileY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return (
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
    Math.pow(2, zoom)
  );
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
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
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s+\S*$/, '') + '...';
  }
  return lines;
}

function truncateToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 6 && ctx.measureText(`${out}...`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderEventCard45(
  canvas: HTMLCanvasElement,
  event: TsunamiEvent,
  options: Card45Options
): Promise<void> {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const sev = SEVERITY_META[event.severity];
  const brand = AGENCY_BRANDS[event.agency];
  const isLight = options.themeStyle === 'editorial-light';
  const isAlertRed = options.themeStyle === 'high-alert';

  const bg = isLight ? '#F8FAFC' : isAlertRed ? '#12080A' : '#070B12';
  const panelBg = isLight ? '#FFFFFF' : isAlertRed ? '#1D0E12' : '#0F172A';
  const borderCol = isLight ? '#CBD5E1' : isAlertRed ? '#451A22' : '#1E293B';
  const textPrimary = isLight ? '#0F172A' : '#F8FAFC';
  const textSecondary = isLight ? '#475569' : '#94A3B8';
  const linkCol = isLight ? '#0369A1' : '#38BDF8';

  const pad = 52;
  const innerW = CARD_WIDTH - pad * 2;

  // Canvas Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Top Severity Stripe
  ctx.fillStyle = sev.hex;
  ctx.fillRect(0, 0, CARD_WIDTH, 14);

  // 1. Top App Brand Header with Representative App Icon
  drawAppIconOnCanvas(ctx, pad, 30, 50);

  ctx.fillStyle = textPrimary;
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TSUNAMI GUARD', pad + 64, 52);

  ctx.fillStyle = textSecondary;
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('v1.1 · MONITOREO OCEANOGRÁFICO INTERNACIONAL', pad + 64, 75);

  // Severity Badge on Top Right
  ctx.fillStyle = sev.hex;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  const sevBadgeText = `${sev.glyph} ${sev.label.toUpperCase()}`;
  const badgeWidth = ctx.measureText(sevBadgeText).width;
  ctx.fillText(sevBadgeText, CARD_WIDTH - pad - badgeWidth, 62);

  // Divider
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, 96);
  ctx.lineTo(CARD_WIDTH - pad, 96);
  ctx.stroke();

  // 2. Prominent Emitting Agency Spotlight Card (with Official Emblem + Agency Name)
  const agencyY = 112;
  const agencyH = 98;
  ctx.fillStyle = panelBg;
  ctx.strokeStyle = brand.accentHex;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, pad, agencyY, innerW, agencyH, 10);
  ctx.fill();
  ctx.stroke();

  // Agency emblem
  drawAgencyLogoOnCanvas(ctx, event.agency, pad + 16, agencyY + 13, 72);

  // Agency Kicker + Prominent Name
  ctx.fillStyle = linkCol;
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText(`AGENCIA EMISORA OFICIAL · ${event.agency}`, pad + 104, agencyY + 30);

  ctx.fillStyle = textPrimary;
  ctx.font = '700 27px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(truncateToWidth(ctx, brand.officialName, innerW - 320), pad + 104, agencyY + 61);

  ctx.fillStyle = textSecondary;
  ctx.font = '400 16px "DM Sans", sans-serif';
  ctx.fillText(truncateToWidth(ctx, brand.subtitle, innerW - 320), pad + 104, agencyY + 84);

  // Bulletin type callout on right side of agency card
  ctx.fillStyle = sev.hex;
  ctx.font = '700 16px "JetBrains Mono", monospace';
  const bTypeText = event.bulletinType.toUpperCase();
  const bTypeLines = wrapTextLines(ctx, bTypeText, 195, 2);
  bTypeLines.forEach((line, idx) => {
    const lw = ctx.measureText(line).width;
    ctx.fillText(line, pad + innerW - 18 - lw, agencyY + 42 + idx * 22);
  });

  // 3. Event Headline & Timestamp
  ctx.fillStyle = textPrimary;
  ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
  const titleLines = wrapTextLines(ctx, event.title, innerW, 2);
  let yCursor = 254;
  for (const line of titleLines) {
    ctx.fillText(line, pad, yCursor);
    yCursor += 46;
  }

  ctx.fillStyle = textSecondary;
  ctx.font = '500 19px "JetBrains Mono", monospace';
  const metaLine = `${event.region}  ·  ${formatLocalDateTime(event.issuedAt)}`;
  ctx.fillText(metaLine, pad, yCursor + 2);

  // 4. Esri Map Viewport Box
  const mapX = pad;
  const mapY = yCursor + 22;
  const mapW = innerW;
  const mapH = 380;

  ctx.save();
  drawRoundedRect(ctx, mapX, mapY, mapW, mapH, 12);
  ctx.clip();

  ctx.fillStyle = isLight ? '#DCE8F2' : '#0B1A2C';
  ctx.fillRect(mapX, mapY, mapW, mapH);

  const zoom = 5;
  const n = Math.pow(2, zoom);
  const exactX = lonToTileX(event.longitude, zoom);
  const exactY = latToTileY(Math.max(-80, Math.min(80, event.latitude)), zoom);
  const centerTileX = Math.floor(exactX);
  const centerTileY = Math.floor(exactY);
  const offsetX = (exactX - centerTileX) * 256;
  const offsetY = (exactY - centerTileY) * 256;
  const centerScreenX = mapX + mapW / 2;
  const centerScreenY = mapY + mapH / 2;

  const directEsriPaths: Record<EsriLayerId, string> = {
    ocean: 'Ocean/World_Ocean_Base',
    imagery: 'World_Imagery',
    'dark-gray': 'Canvas/World_Dark_Gray_Base',
    'light-gray': 'Canvas/World_Light_Gray_Base',
    topo: 'World_Topo_Map',
    natgeo: 'NatGeo_World_Map',
  };

  const tilePromises: Promise<void>[] = [];
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const tx = (((centerTileX + dx) % n) + n) % n;
      const ty = centerTileY + dy;
      if (ty < 0 || ty >= n) continue;

      const drawX = centerScreenX - offsetX + dx * 256;
      const drawY = centerScreenY - offsetY + dy * 256;
      const proxySrc = `api/map-tile/${options.esriLayer}/${zoom}/${ty}/${tx}`;
      const directSrc = `https://server.arcgisonline.com/ArcGIS/rest/services/${directEsriPaths[options.esriLayer]}/MapServer/tile/${zoom}/${ty}/${tx}`;

      tilePromises.push(
        loadImage(proxySrc)
          .then((img) => img ?? loadImage(directSrc))
          .then((img) => {
            if (img) {
              ctx.drawImage(img, drawX, drawY, 256, 256);
            }
          })
      );
    }
  }
  await Promise.all(tilePromises);

  // Subtle coordinate graticule overlay
  ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(248, 250, 252, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = mapX + 120; gx < mapX + mapW; gx += 160) {
    ctx.beginPath();
    ctx.moveTo(gx, mapY);
    ctx.lineTo(gx, mapY + mapH);
    ctx.stroke();
  }
  for (let gy = mapY + 80; gy < mapY + mapH; gy += 110) {
    ctx.beginPath();
    ctx.moveTo(mapX, gy);
    ctx.lineTo(mapX + mapW, gy);
    ctx.stroke();
  }

  // Concentric Tsunami Propagation Rings
  if (options.showPropagationRings) {
    const radii = [54, 114, 180];
    radii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(centerScreenX, centerScreenY, r, 0, Math.PI * 2);
      ctx.strokeStyle = sev.hex;
      ctx.globalAlpha = 0.72 - idx * 0.2;
      ctx.lineWidth = idx === 0 ? 3 : 2;
      if (idx > 0) ctx.setLineDash([8, 6]);
      else ctx.setLineDash([]);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // Epicenter Marker
  ctx.beginPath();
  ctx.arc(centerScreenX, centerScreenY, 15, 0, Math.PI * 2);
  ctx.fillStyle = sev.hex;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Map HUD footer
  ctx.fillStyle = 'rgba(7, 11, 18, 0.8)';
  ctx.fillRect(mapX, mapY + mapH - 42, mapW, 42);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(
    `EPICENTRO: ${formatCoordinates(event.latitude, event.longitude)}`,
    mapX + 18,
    mapY + mapH - 14
  );
  ctx.fillStyle = '#94A3B8';
  const layerLabel = `CAPA ESRI: ${options.esriLayer.toUpperCase()}`;
  const layerW = ctx.measureText(layerLabel).width;
  ctx.fillText(layerLabel, mapX + mapW - layerW - 18, mapY + mapH - 14);
  ctx.restore();

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, mapX, mapY, mapW, mapH, 12);
  ctx.stroke();

  // 5. Telemetry 4-Column Metric Strip
  const gridY = mapY + mapH + 20;
  const colW = (innerW - 36) / 4;
  const metrics = [
    {
      label: 'MAGNITUD',
      value: event.magnitude !== null ? `${event.magnitude.toFixed(1)} ${event.magnitudeType || 'M'}` : 'N/D',
    },
    {
      label: 'PROFUNDIDAD',
      value: event.depthKm !== null ? `${event.depthKm.toFixed(1)} km` : 'Superficial',
    },
    {
      label: 'ESTADO TSUNAMI',
      value: event.tsunamiFlag ? 'EVALUACIÓN ACTIVA' : 'SIN AMENAZA',
    },
    {
      label: 'REGIÓN',
      value: event.region,
    },
  ];

  metrics.forEach((m, i) => {
    const bx = pad + i * (colW + 12);
    ctx.fillStyle = panelBg;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, bx, gridY, colW, 96, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textSecondary;
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText(m.label, bx + 14, gridY + 30);

    ctx.fillStyle = i === 2 && event.tsunamiFlag ? sev.hex : textPrimary;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(truncateToWidth(ctx, m.value, colW - 28), bx + 14, gridY + 68);
  });

  // 6. Official Bulletin / Warning / Advisory Text & Event Link Panel
  const summaryY = gridY + 114;
  const summaryH = CARD_HEIGHT - summaryY - 70;
  ctx.fillStyle = panelBg;
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, pad, summaryY, innerW, summaryH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textSecondary;
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText(
    `TEXTO DEL BOLETÍN / AVISO · ${event.agency} (${event.bulletinType.toUpperCase()})`,
    pad + 22,
    summaryY + 34
  );

  if (options.showSummary) {
    const rawBulletin = options.customNote?.trim()
      ? options.customNote.trim()
      : extractBulletinExcerptForImage(
          event.bulletinText?.trim() || buildOfficialEventBulletinText(event)
        );
    ctx.fillStyle = textPrimary;
    ctx.font = '400 20px "DM Sans", sans-serif';
    const maxBodyLines = Math.max(3, Math.floor((summaryH - 115) / 29));
    const bodyLines = wrapTextLines(ctx, rawBulletin, innerW - 44, maxBodyLines);
    let sy = summaryY + 70;
    for (const line of bodyLines) {
      ctx.fillText(line, pad + 22, sy);
      sy += 29;
    }
  }

  // Official Event Link Row inside Bulletin Panel
  const linkRowY = summaryY + summaryH - 46;
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad + 22, linkRowY);
  ctx.lineTo(pad + innerW - 22, linkRowY);
  ctx.stroke();

  const eventUrl = event.bulletinUrl || brand.portalUrl;
  ctx.fillStyle = textSecondary;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('ENLACE OFICIAL:', pad + 22, linkRowY + 28);

  ctx.fillStyle = linkCol;
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(truncateToWidth(ctx, eventUrl, innerW - 195), pad + 174, linkRowY + 28);

  // 7. Footer Attribution
  ctx.fillStyle = textSecondary;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(
    `ZONA LOCAL: ${getLocalTimeZoneLabel()}  ·  ID: ${event.id.slice(0, 20)}`,
    pad,
    CARD_HEIGHT - 28
  );
  const brandRight = 'TSUNAMI GUARD v1.1 · 4:5';
  const brW = ctx.measureText(brandRight).width;
  ctx.fillText(brandRight, CARD_WIDTH - pad - brW, CARD_HEIGHT - 28);
}
