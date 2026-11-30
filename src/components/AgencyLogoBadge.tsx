import { useMemo } from 'react';
import type { AgencyCode } from '../types/tsunami';
import { AGENCY_BRANDS, getAgencyLogoDataUrl } from '../utils/brandGraphics';

interface AgencyLogoBadgeProps {
  agency: AgencyCode;
  size?: number;
  className?: string;
}

export function AgencyLogoBadge({ agency, size = 44, className = '' }: AgencyLogoBadgeProps) {
  const brand = AGENCY_BRANDS[agency];
  const src = useMemo(() => {
    if (typeof document === 'undefined') return '';
    return getAgencyLogoDataUrl(agency, size * 2);
  }, [agency, size]);

  if (!src) {
    return (
      <div
        style={{ width: size, height: size, backgroundColor: brand.primaryHex }}
        className={`flex items-center justify-center text-white font-mono text-xs font-bold shrink-0 ${className}`}
      >
        {agency}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Logo ${brand.officialName}`}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
