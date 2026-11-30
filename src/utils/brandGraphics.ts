import type { AgencyCode } from '../types/tsunami';

export interface AgencyBrandInfo {
  code: AgencyCode;
  officialName: string;
  subtitle: string;
  primaryHex: string;
  accentHex: string;
  portalUrl: string;
}

export const AGENCY_BRANDS: Record<AgencyCode, AgencyBrandInfo> = {
  PTWC: {
    code: 'PTWC',
    officialName: 'Pacific Tsunami Warning Center',
    subtitle: 'NOAA · National Weather Service · Honolulu, HI',
    primaryHex: '#003087',
    accentHex: '#009CDE',
    portalUrl: 'https://www.tsunami.gov/',
  },
  NTWC: {
    code: 'NTWC',
    officialName: 'National Tsunami Warning Center',
    subtitle: 'NOAA · National Weather Service · Palmer, AK',
    primaryHex: '#003B73',
    accentHex: '#0EA5E9',
    portalUrl: 'https://www.tsunami.gov/',
  },
  NWS: {
    code: 'NWS',
    officialName: 'U.S. National Weather Service (CAP)',
    subtitle: 'NOAA · Common Alerting Protocol',
    primaryHex: '#005596',
    accentHex: '#38BDF8',
    portalUrl: 'https://www.weather.gov/',
  },
  JMA: {
    code: 'JMA',
    officialName: 'Japan Meteorological Agency',
    subtitle: 'Agencia Meteorológica de Japón · Tokio',
    primaryHex: '#1E3A8A',
    accentHex: '#EF4444',
    portalUrl: 'https://www.jma.go.jp/bosai/tsunami/',
  },
  USGS: {
    code: 'USGS',
    officialName: 'U.S. Geological Survey (NEIC)',
    subtitle: 'National Earthquake Information Center',
    primaryHex: '#065F46',
    accentHex: '#10B981',
    portalUrl: 'https://earthquake.usgs.gov/',
  },
  EMSC: {
    code: 'EMSC',
    officialName: 'European-Mediterranean Seismological Centre',
    subtitle: 'CSEM · NEAMTWS Euro-Mediterráneo',
    primaryHex: '#1D4ED8',
    accentHex: '#F59E0B',
    portalUrl: 'https://www.emsc-csem.org/',
  },
  GeoNet: {
    code: 'GeoNet',
    officialName: 'GeoNet / GNS Science New Zealand',
    subtitle: 'Monitoreo Geológico Pacífico Sur · Nueva Zelanda',
    primaryHex: '#0F766E',
    accentHex: '#14B8A6',
    portalUrl: 'https://www.geonet.org.nz/',
  },
};

function roundedRectPath(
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

export function drawAppIconOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  ctx.save();
  // Deep ocean badge background
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, '#0284C7');
  grad.addColorStop(1, '#0C4A6E');
  ctx.fillStyle = grad;
  roundedRectPath(ctx, x, y, size, size, size * 0.2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(1.5, size * 0.035);
  ctx.stroke();

  // Wave crest silhouette
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, size * 0.09);

  // Upper wave
  ctx.beginPath();
  ctx.moveTo(x + size * 0.16, y + size * 0.44);
  ctx.bezierCurveTo(
    x + size * 0.34,
    y + size * 0.22,
    x + size * 0.56,
    y + size * 0.22,
    x + size * 0.72,
    y + size * 0.42
  );
  ctx.quadraticCurveTo(x + size * 0.8, y + size * 0.5, x + size * 0.86, y + size * 0.43);
  ctx.stroke();

  // Mid wave
  ctx.beginPath();
  ctx.moveTo(x + size * 0.16, y + size * 0.63);
  ctx.bezierCurveTo(
    x + size * 0.35,
    y + size * 0.46,
    x + size * 0.58,
    y + size * 0.52,
    x + size * 0.85,
    y + size * 0.62
  );
  ctx.stroke();

  // Base horizon wave
  ctx.strokeStyle = '#7DD3FC';
  ctx.lineWidth = Math.max(1.5, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(x + size * 0.2, y + size * 0.79);
  ctx.lineTo(x + size * 0.8, y + size * 0.79);
  ctx.stroke();

  ctx.restore();
}

export function drawAgencyLogoOnCanvas(
  ctx: CanvasRenderingContext2D,
  agency: AgencyCode,
  x: number,
  y: number,
  size: number
) {
  const brand = AGENCY_BRANDS[agency];
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size * 0.46;

  ctx.save();

  if (agency === 'PTWC' || agency === 'NTWC' || agency === 'NWS') {
    // NOAA-inspired circular emblem with wave horizon & wing arc
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = brand.primaryHex;
    ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.04);
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Inner cyan ocean wave arc
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fillStyle = brand.accentHex;
    ctx.fill();

    // Crisp white gull/wave divider
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, size * 0.055);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.75, cy + r * 0.05);
    ctx.quadraticCurveTo(cx - r * 0.15, cy - r * 0.22, cx + r * 0.75, cy + r * 0.08);
    ctx.stroke();

    // Code badge inside upper arc
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(size * 0.24)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(agency, cx, cy - r * 0.26);
  } else if (agency === 'JMA') {
    // JMA-inspired meteorological compass + rising accent disc
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.05);
    ctx.strokeStyle = brand.primaryHex;
    ctx.stroke();

    // Crimson sun / wave core
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.14, r * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = brand.accentHex;
    ctx.fill();

    // Indigo waves beneath
    ctx.strokeStyle = brand.primaryHex;
    ctx.lineWidth = Math.max(2, size * 0.06);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.65, cy + r * 0.35);
    ctx.quadraticCurveTo(cx, cy + r * 0.12, cx + r * 0.65, cy + r * 0.35);
    ctx.stroke();

    ctx.fillStyle = brand.primaryHex;
    ctx.font = `700 ${Math.round(size * 0.22)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JMA', cx, cy + r * 0.62);
  } else if (agency === 'USGS') {
    // USGS-inspired shield/green badge with seismic waveform
    roundedRectPath(ctx, x + size * 0.05, y + size * 0.05, size * 0.9, size * 0.9, size * 0.18);
    ctx.fillStyle = brand.primaryHex;
    ctx.fill();
    ctx.strokeStyle = brand.accentHex;
    ctx.lineWidth = Math.max(1.5, size * 0.035);
    ctx.stroke();

    // Seismograph pulse
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, size * 0.055);
    ctx.beginPath();
    ctx.moveTo(x + size * 0.16, cy - size * 0.08);
    ctx.lineTo(x + size * 0.32, cy - size * 0.08);
    ctx.lineTo(x + size * 0.42, cy - size * 0.28);
    ctx.lineTo(x + size * 0.52, cy + size * 0.12);
    ctx.lineTo(x + size * 0.62, cy - size * 0.18);
    ctx.lineTo(x + size * 0.7, cy - size * 0.08);
    ctx.lineTo(x + size * 0.84, cy - size * 0.08);
    ctx.stroke();

    ctx.fillStyle = '#D1FAE5';
    ctx.font = `700 ${Math.round(size * 0.22)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('USGS', cx, y + size * 0.77);
  } else if (agency === 'EMSC') {
    // EMSC Euro-Med circular crest with epicenter rings
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = brand.primaryHex;
    ctx.fill();
    ctx.strokeStyle = brand.accentHex;
    ctx.lineWidth = Math.max(2, size * 0.045);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1.5, size * 0.03);
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.12, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(size * 0.23)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EMSC', cx, cy + r * 0.04);
  } else {
    // GeoNet New Zealand emblem
    roundedRectPath(ctx, x + size * 0.05, y + size * 0.05, size * 0.9, size * 0.9, size * 0.18);
    ctx.fillStyle = brand.primaryHex;
    ctx.fill();

    // Southern cross stars
    ctx.fillStyle = '#5EEAD4';
    const stars = [
      [0.3, 0.24],
      [0.5, 0.18],
      [0.7, 0.28],
      [0.5, 0.38],
    ];
    stars.forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(x + size * sx, y + size * sy, size * 0.035, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(size * 0.2)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GeoNet', cx, y + size * 0.72);
  }

  ctx.restore();
}

export function getAppIconDataUrl(size = 128): string {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) drawAppIconOnCanvas(ctx, 0, 0, size);
  return c.toDataURL('image/png');
}

export function getAgencyLogoDataUrl(agency: AgencyCode, size = 128): string {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) drawAgencyLogoOnCanvas(ctx, agency, 0, 0, size);
  return c.toDataURL('image/png');
}
