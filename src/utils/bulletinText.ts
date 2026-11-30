import { SEVERITY_META, type TsunamiEvent } from '../types/tsunami';
import { AGENCY_BRANDS } from './brandGraphics';
import { formatCoordinates, formatLocalDateTime, formatUtcDateTime } from './formatters';

const bulletinCache = new Map<string, string>();

export function formatJmaJsonToBulletinText(raw: any): string {
  if (!raw || typeof raw !== 'object') return '';
  const head = raw.Head || {};
  const body = raw.Body || {};
  const tsunami = body.Tsunami || {};
  const forecast = tsunami.Forecast || {};
  const items = Array.isArray(forecast.Item) ? forecast.Item : [];

  const lines: string[] = [];
  lines.push(head.Title || 'JMA TSUNAMI BULLETIN');
  if (head.ReportDateTime) lines.push(`Fecha de emisión: ${head.ReportDateTime}`);
  if (head.Headline?.Text) lines.push(`\n${head.Headline.Text}`);

  const eq = body.Earthquake;
  if (eq) {
    lines.push('\nPARÁMETROS SÍSMICOS:');
    if (eq.Hypocenter?.Area?.Name) lines.push(`• Epicentro: ${eq.Hypocenter.Area.Name}`);
    if (eq.Magnitude) lines.push(`• Magnitud: ${eq.Magnitude}`);
    if (eq.OriginTime) lines.push(`• Hora origen: ${eq.OriginTime}`);
  }

  if (items.length > 0) {
    lines.push('\nÁREAS COSTERAS Y PRONÓSTICO:');
    for (const item of items.slice(0, 25)) {
      const area = item.Area?.Name || 'Zona costera';
      const kind = item.Category?.Kind?.Name || '';
      const maxH = item.MaxHeight?.TsunamiHeight ? ` · Altura máx: ${item.MaxHeight.TsunamiHeight}` : '';
      lines.push(`• ${area}: ${kind}${maxH}`);
    }
  }

  if (body.Comments?.ForecastComment?.Text) {
    lines.push(`\nCOMENTARIOS OFICIALES:\n${body.Comments.ForecastComment.Text}`);
  }

  return lines.join('\n').trim();
}

export function buildOfficialEventBulletinText(event: TsunamiEvent): string {
  if (event.bulletinText && event.bulletinText.trim()) {
    return event.bulletinText.trim();
  }
  const sev = SEVERITY_META[event.severity];
  const brand = AGENCY_BRANDS[event.agency];
  const lines = [
    `${event.bulletinType.toUpperCase()} — ${sev.label.toUpperCase()}`,
    `Agencia emisora: ${brand.officialName} (${event.agency})`,
    `Región oceánica: ${event.region}`,
    `Ubicación: ${event.location}`,
    `Fecha / hora local: ${formatLocalDateTime(event.issuedAt)}`,
    `Referencia UTC: ${formatUtcDateTime(event.issuedAt)}`,
    `Coordenadas epicentro: ${formatCoordinates(event.latitude, event.longitude)}`,
    `Magnitud: ${event.magnitude !== null ? `${event.magnitude.toFixed(1)} ${event.magnitudeType || 'M'}` : 'No reportada'} · Profundidad: ${event.depthKm !== null ? `${event.depthKm.toFixed(1)} km` : 'No especificada'}`,
    '',
    'EVALUACIÓN Y RESUMEN DEL EVENTO:',
    event.summary,
    '',
    `PROTOCOLO DE NIVEL DE RIESGO (${sev.shortLabel.toUpperCase()}):`,
    sev.description,
  ];
  if (event.bulletinUrl) {
    lines.push('', `Enlace oficial del evento: ${event.bulletinUrl}`);
  }
  return lines.join('\n');
}

export function extractBulletinExcerptForImage(text: string): string {
  const cleaned = text
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^[-=*$_]{3,}$/.test(l) && !/^\.\.\..*\.\.\.$/.test(l))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned;
}

export async function resolveEventBulletinText(event: TsunamiEvent): Promise<string> {
  if (event.bulletinText && event.bulletinText.trim()) {
    bulletinCache.set(event.id, event.bulletinText.trim());
    return event.bulletinText.trim();
  }

  const cached = bulletinCache.get(event.id);
  if (cached) return cached;

  const url = event.bulletinUrl;
  const isFetchable =
    url &&
    (url.startsWith('https://www.tsunami.gov/') ||
      url.startsWith('https://www.jma.go.jp/') ||
      url.startsWith('https://api.weather.gov/'));

  if (isFetchable && url) {
    try {
      const res = await fetch(`api/bulletin-text?url=${encodeURIComponent(url)}`);
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data?.text && String(data.text).trim()) {
          const text = String(data.text).trim();
          bulletinCache.set(event.id, text);
          return text;
        }
      }
    } catch {
      // Fall through to direct CORS or structured bulletin
    }

    // Direct CORS fallback for static/GitHub Pages hosting (JMA / NWS)
    if (url.startsWith('https://www.jma.go.jp/') || url.startsWith('https://api.weather.gov/')) {
      try {
        const directRes = await fetch(url);
        if (directRes.ok) {
          const json = await directRes.json();
          if (url.startsWith('https://www.jma.go.jp/')) {
            const formatted = formatJmaJsonToBulletinText(json);
            if (formatted) {
              bulletinCache.set(event.id, formatted);
              return formatted;
            }
          } else if (json?.properties) {
            const p = json.properties;
            const formatted = [p.headline, p.description, p.instruction].filter(Boolean).join('\n\n');
            if (formatted) {
              bulletinCache.set(event.id, formatted);
              return formatted;
            }
          }
        }
      } catch {
        // Ignore CORS errors
      }
    }
  }

  const fallback = buildOfficialEventBulletinText(event);
  bulletinCache.set(event.id, fallback);
  return fallback;
}
