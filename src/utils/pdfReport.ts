import { jsPDF } from 'jspdf';
import { SEVERITY_META, type HistoryFilters, type TsunamiEvent } from '../types/tsunami';
import {
  AGENCY_BRANDS,
  getAgencyLogoDataUrl,
  getAppIconDataUrl,
} from './brandGraphics';
import { buildOfficialEventBulletinText } from './bulletinText';
import {
  formatCoordinates,
  formatLocalDateInput,
  formatLocalDateTime,
  formatUtcDateTime,
} from './formatters';

export function exportSingleEventPdf(event: TsunamiEvent, cardDataUrl?: string | null) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const sev = SEVERITY_META[event.severity];
  const brand = AGENCY_BRANDS[event.agency];
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentW = pageWidth - margin * 2;
  const eventLink = event.bulletinUrl || brand.portalUrl;

  const appIconUrl = typeof document !== 'undefined' ? getAppIconDataUrl(128) : '';
  const agencyLogoUrl = typeof document !== 'undefined' ? getAgencyLogoDataUrl(event.agency, 128) : '';

  // 1. Header Band with App Icon
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 26, 'F');
  if (appIconUrl) {
    doc.addImage(appIconUrl, 'PNG', margin, 4.5, 17, 17);
  }
  const titleX = appIconUrl ? margin + 21 : margin;
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('TSUNAMI GUARD v1.1 — REPORTE TÉCNICO DE TSUNAMI', titleX, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Emitido por plataforma de vigilancia · ${formatLocalDateTime(new Date().toISOString())}`,
    titleX,
    18.5
  );

  // 2. Severity Accent Banner
  const hex = sev.hex.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  doc.setFillColor(r, g, b);
  doc.rect(margin, 31, contentW, 8.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    `NIVEL DE RIESGO: ${sev.label.toUpperCase()} (${event.bulletinType.toUpperCase()})`,
    margin + 4,
    36.8
  );

  // 3. Prominent Emitting Agency Spotlight Card (with Logo + Event Link)
  const agencyBoxY = 43;
  const agencyBoxH = 25;
  doc.setDrawColor(14, 165, 233);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, agencyBoxY, contentW, agencyBoxH, 'FD');

  if (agencyLogoUrl) {
    doc.addImage(agencyLogoUrl, 'PNG', margin + 3.5, agencyBoxY + 3, 19, 19);
  }
  const agTextX = agencyLogoUrl ? margin + 26 : margin + 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(3, 105, 161);
  doc.text(`AGENCIA EMISORA OFICIAL · ${event.agency}`, agTextX, agencyBoxY + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(brand.officialName, agTextX, agencyBoxY + 12.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(brand.subtitle, agTextX, agencyBoxY + 17);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Enlace oficial:', agTextX, agencyBoxY + 22);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(2, 132, 199);
  const linkLabel = doc.splitTextToSize(eventLink, contentW - 50)[0] || eventLink;
  doc.textWithLink(linkLabel, agTextX + 21, agencyBoxY + 22, { url: eventLink });

  // 4. Event Title
  let y = 76;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  const titleLines = doc.splitTextToSize(event.title, contentW);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6 + 2;

  // 5. Metadata Grid
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, contentW, 28, 'FD');

  const rows: [string, string, string, string][] = [
    ['Fecha / Hora Local', formatLocalDateTime(event.issuedAt), 'Magnitud', event.magnitude !== null ? `${event.magnitude.toFixed(1)} ${event.magnitudeType || 'M'}` : 'N/D'],
    ['Referencia UTC', formatUtcDateTime(event.issuedAt), 'Profundidad', event.depthKm !== null ? `${event.depthKm.toFixed(1)} km` : 'No especificada'],
    ['Coordenadas', formatCoordinates(event.latitude, event.longitude), 'Región Oceánica', `${event.region} · ${event.tsunamiFlag ? 'Eval. Activa' : 'Informativo'}`],
  ];

  doc.setFontSize(8.2);
  rows.forEach(([l1, v1, l2, v2], idx) => {
    const ry = y + 6.8 + idx * 8.2;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(`${l1}:`, margin + 3, ry);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(doc.splitTextToSize(v1, 62)[0] || '', margin + 33, ry);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(`${l2}:`, margin + 100, ry);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(doc.splitTextToSize(v2, 52)[0] || '', margin + 129, ry);
  });

  y += 34;

  // 6. Embedded 4:5 Graphic Card + Summary
  if (cardDataUrl) {
    const imgW = 68;
    const imgH = 85; // exact 4:5 ratio
    doc.addImage(cardDataUrl, 'PNG', margin, y, imgW, imgH);

    const textX = margin + imgW + 6;
    const textW = contentW - imgW - 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Resumen Ejecutivo del Evento', textX, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    const sumLines = doc.splitTextToSize(event.summary, textW);
    doc.text(sumLines, textX, y + 10.5);

    const descStartY = Math.max(y + 44, y + 14 + sumLines.length * 4.2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('Protocolo de Nivel de Riesgo', textX, descStartY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(doc.splitTextToSize(sev.description, textW), textX, descStartY + 5.5);

    y += imgH + 7;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Resumen Ejecutivo del Evento', margin, y + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const sumLines = doc.splitTextToSize(event.summary, contentW);
    doc.text(sumLines, margin, y + 9.5);
    y += 13 + sumLines.length * 4.5;
  }

  // 7. Full Official Bulletin / Warning / Advisory Text
  const fullBulletin = buildOfficialEventBulletinText(event);
  if (y > 248) {
    doc.addPage();
    y = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  doc.text(`Texto Oficial del Boletín / Aviso (${event.agency})`, margin, y);
  y += 5;

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(30, 41, 59);
  const bLines = doc.splitTextToSize(fullBulletin.slice(0, 6000), contentW);
  for (const line of bLines) {
    if (y > 282) {
      doc.addPage();
      y = 18;
    }
    doc.text(line, margin, y);
    y += 3.6;
  }

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`ID Evento: ${event.id} · Generado por Tsunami Guard v1.1`, margin, 290);

  doc.save(`TsunamiGuard_Reporte_${event.agency}_${event.id.slice(0, 12)}.pdf`);
}

export function exportHistoryPdf(events: TsunamiEvent[], filters: HistoryFilters) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageWidth - margin * 2;
  const appIconUrl = typeof document !== 'undefined' ? getAppIconDataUrl(96) : '';

  const drawHeader = () => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 21, 'F');
    if (appIconUrl) {
      doc.addImage(appIconUrl, 'PNG', margin, 3.5, 14, 14);
    }
    const tx = appIconUrl ? margin + 17.5 : margin;
    doc.setTextColor(248, 250, 252);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('TSUNAMI GUARD v1.1 — REPORTE HISTÓRICO DE BOLETINES Y EVENTOS DE TSUNAMI', tx, 9.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(148, 163, 184);
    const filterInfo = `Región: ${filters.region === 'ALL' ? 'Todas' : filters.region} | Agencia: ${filters.agency === 'ALL' ? 'Todas' : filters.agency} | Severidades: ${filters.severities.map((s) => SEVERITY_META[s].shortLabel).join(', ')} | Total: ${events.length}`;
    doc.text(filterInfo, tx, 15.8);
  };

  drawHeader();

  const counts = {
    warning: events.filter((e) => e.severity === 'warning').length,
    watch: events.filter((e) => e.severity === 'watch').length,
    advisory: events.filter((e) => e.severity === 'advisory').length,
    information: events.filter((e) => e.severity === 'information').length,
  };

  let y = 27;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Resumen del Filtro — Alerta: ${counts.warning}   |   Vigilancia: ${counts.watch}   |   Aviso: ${counts.advisory}   |   Boletín Informativo: ${counts.information}   |   Generado: ${formatLocalDateTime(new Date().toISOString())}`,
    margin,
    y
  );

  y += 6;

  const cols = [
    { label: 'FECHA / HORA LOCAL', x: margin, w: 34 },
    { label: 'SEVERIDAD', x: margin + 34, w: 25 },
    { label: 'AGENCIA EMISORA', x: margin + 59, w: 28 },
    { label: 'MAG', x: margin + 87, w: 14 },
    { label: 'PROF.', x: margin + 101, w: 16 },
    { label: 'REGIÓN OCEÁNICA', x: margin + 117, w: 34 },
    { label: 'UBICACIÓN / ENLACE OFICIAL', x: margin + 151, w: 80 },
    { label: 'COORDENADAS', x: margin + 231, w: 38 },
  ];

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(226, 232, 240);
    doc.rect(margin, topY, contentW, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(30, 41, 59);
    cols.forEach((c) => doc.text(c.label, c.x + 1.5, topY + 4.8));
    return topY + 7;
  };

  y = drawTableHeader(y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);

  events.slice(0, 250).forEach((ev, index) => {
    if (y > pageHeight - 14) {
      doc.addPage();
      drawHeader();
      y = drawTableHeader(25);
    }

    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentW, 7.5, 'F');
    }

    const sev = SEVERITY_META[ev.severity];
    const agBrand = AGENCY_BRANDS[ev.agency];
    doc.setTextColor(15, 23, 42);
    doc.text(formatLocalDateTime(ev.issuedAt, false), cols[0].x + 1.5, y + 5);

    const hex = sev.hex.replace('#', '');
    doc.setTextColor(parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16));
    doc.setFont('helvetica', 'bold');
    doc.text(sev.shortLabel.toUpperCase(), cols[1].x + 1.5, y + 5);

    doc.setTextColor(agBrand.primaryHex);
    doc.text(`${ev.agency}`, cols[2].x + 1.5, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(ev.magnitude !== null ? ev.magnitude.toFixed(1) : '—', cols[3].x + 1.5, y + 5);
    doc.text(ev.depthKm !== null ? `${ev.depthKm.toFixed(0)} km` : '—', cols[4].x + 1.5, y + 5);
    doc.text(ev.region.slice(0, 20), cols[5].x + 1.5, y + 5);

    const locText = ev.location.slice(0, 44);
    const linkTarget = ev.bulletinUrl || agBrand.portalUrl;
    doc.setTextColor(2, 132, 199);
    doc.textWithLink(locText, cols[6].x + 1.5, y + 5, { url: linkTarget });

    doc.setTextColor(71, 85, 105);
    doc.text(`${ev.latitude.toFixed(2)}, ${ev.longitude.toFixed(2)}`, cols[7].x + 1.5, y + 5);

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 7.5, margin + contentW, y + 7.5);
    y += 7.5;
  });

  doc.save(`TsunamiGuard_Historial_${formatLocalDateInput(new Date())}.pdf`);
}
