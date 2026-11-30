import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileImage,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { SEVERITY_META, type EsriLayerId, type TsunamiEvent } from '../types/tsunami';
import { AGENCY_BRANDS } from '../utils/brandGraphics';
import { resolveEventBulletinText } from '../utils/bulletinText';
import { renderEventCard45 } from '../utils/canvasCard45';
import { exportSingleEventPdf } from '../utils/pdfReport';
import { formatCoordinates, formatLocalDateTime, formatUtcDateTime } from '../utils/formatters';
import { AgencyLogoBadge } from './AgencyLogoBadge';

interface BulletinModalProps {
  event: TsunamiEvent | null;
  onClose: () => void;
  onOpenCard45: (ev: TsunamiEvent) => void;
  esriLayer: EsriLayerId;
  isDark: boolean;
}

export function BulletinModal({
  event,
  onClose,
  onOpenCard45,
  esriLayer,
  isDark,
}: BulletinModalProps) {
  const [bulletinText, setBulletinText] = useState<string>('');
  const [loadingText, setLoadingText] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);

  useEffect(() => {
    if (!event) return;
    let cancelled = false;
    setLoadingText(true);
    resolveEventBulletinText(event)
      .then((txt) => {
        if (!cancelled) setBulletinText(txt);
      })
      .finally(() => {
        if (!cancelled) setLoadingText(false);
      });
    return () => {
      cancelled = true;
    };
  }, [event]);

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const sev = SEVERITY_META[event.severity];
  const brand = AGENCY_BRANDS[event.agency];
  const eventLink = event.bulletinUrl || brand.portalUrl;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bulletinText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const enriched: TsunamiEvent = { ...event, bulletinText };
      const offscreen = document.createElement('canvas');
      await renderEventCard45(offscreen, enriched, {
        themeStyle: isDark ? 'ocean-dark' : 'editorial-light',
        esriLayer,
        showPropagationRings: true,
        showSummary: true,
      });
      const dataUrl = offscreen.toDataURL('image/png');
      exportSingleEventPdf(enriched, dataUrl);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulletin-modal-title"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Top Severity Accent Strip */}
        <div style={{ backgroundColor: sev.hex }} className="h-2 w-full shrink-0" />

        {/* Prominent Agency & Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 bg-slate-50 dark:bg-slate-900/70">
          <div className="flex items-center gap-3.5 min-w-0">
            <AgencyLogoBadge agency={event.agency} size={52} />
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Agencia Emisora Oficial · {event.agency}
              </div>
              <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                {brand.officialName}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                {brand.subtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar boletín"
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Event Title & Telemetry Metadata */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`font-bold ${sev.textClass}`}>
              {sev.glyph} {sev.label.toUpperCase()}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span className="font-mono text-slate-700 dark:text-slate-300">{event.bulletinType}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {formatLocalDateTime(event.issuedAt)}
            </span>
          </div>

          <h2
            id="bulletin-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {event.title}
          </h2>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <span>
              Magnitud:{' '}
              <strong>
                {event.magnitude !== null ? `${event.magnitude.toFixed(1)} ${event.magnitudeType || 'M'}` : 'N/D'}
              </strong>
            </span>
            <span>
              Profundidad:{' '}
              <strong>{event.depthKm !== null ? `${event.depthKm.toFixed(1)} km` : 'No especificada'}</strong>
            </span>
            <span>
              Epicentro: <strong>{formatCoordinates(event.latitude, event.longitude)}</strong>
            </span>
            <span>UTC: {formatUtcDateTime(event.issuedAt)}</span>
          </div>

          <div className="pt-1 flex items-center gap-2 text-xs">
            <span className="font-mono uppercase text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
              Enlace oficial:
            </span>
            <a
              href={eventLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 truncate"
            >
              <span className="truncate">{eventLink}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
        </div>

        {/* Scrollable Official Bulletin / Warning / Advisory Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-50 dark:bg-slate-950/70">
          {loadingText ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
              <span>Descargando texto íntegro del boletín oficial...</span>
            </div>
          ) : (
            <pre className="text-xs sm:text-[13px] font-mono leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
              {bulletinText}
            </pre>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={loadingText || !bulletinText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar texto'}</span>
            </button>

            <a
              href={eventLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir en {event.agency}</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCard45({ ...event, bulletinText });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
            >
              <FileImage className="w-3.5 h-3.5" />
              <span>Imagen 4:5</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf || loadingText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
