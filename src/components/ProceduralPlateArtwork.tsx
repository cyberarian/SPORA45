import React, { useState } from 'react';
import { ARCHIVE_PLATES, ArchivePlate, formatPlatePublishDate } from '../data/reformasiArchive';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlate } from '../i18n/plateLocalization';

interface ProceduralPlateArtworkProps {
  plate: ArchivePlate;
  className?: string;
  priority?: boolean;
}

const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

const ACCENT_LINE_CLASS: Record<ArchivePlate['accentInk'], string> = {
  crimson: 'bg-[#b91c1c]',
  vermilion: 'bg-[#dc2626]',
  ochre: 'bg-[#b45309]',
  charcoal: 'bg-[#52525b]',
};

/**
 * Renders the digitized archival scan (WebP/AVIF/uploaded/external URL) or, when an archive
 * record has no digitized scan attached, a clean non-illustrative catalog reference card.
 */
export const PlateVisual: React.FC<ProceduralPlateArtworkProps> = ({
  plate,
  className = '',
  priority = false,
}) => {
  const { locale } = useLanguage();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgFailed = failedSrc === (plate.imagePath ?? null);
  const localized = getLocalizedPlate(plate, DEFAULT_PLATE_MAP.get(plate.id), locale);

  if (plate.imagePath && !imgFailed) {
    return (
      <img
        key={plate.imagePath}
        src={plate.imagePath}
        alt={`${localized.title}${
          localized.sloganPrimary &&
          localized.sloganPrimary.trim().toLowerCase() !== localized.title.trim().toLowerCase()
            ? ` — ${localized.sloganPrimary}`
            : ''
        }`}
        width={768}
        height={1024}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(plate.imagePath ?? null)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const accentClass = ACCENT_LINE_CLASS[plate.accentInk] ?? 'bg-[#dc2626]';
  const dateStamp = formatPlatePublishDate(plate, locale, true);
  const noScanShort = locale === 'id' ? 'TANPA PINDAIAN' : 'NO SCAN';
  const noScanFull =
    locale === 'id' ? 'REFERENSI KATALOG · BELUM ADA PINDAIAN' : 'CATALOG REFERENCE · NO DIGITIZED SCAN';

  return (
    <div
      className={`@container relative w-full h-full bg-[#101015] text-[#e4e1d8] border border-white/12 overflow-hidden select-none flex flex-col justify-between p-2.5 @[160px]:p-4 @[260px]:p-6 ${className}`}
      role="img"
      aria-label={`${localized.title} — ${noScanFull}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`h-[2px] w-5 @[160px]:w-8 shrink-0 ${accentClass}`} aria-hidden="true" />
        <span className="font-mono text-[0.5625rem] @[160px]:text-[0.625rem] tracking-wider text-[#9b98a1] truncate tabular-nums">
          {plate.catalogCode}
        </span>
      </div>

      <div className="my-auto flex flex-col items-start gap-2 @[260px]:gap-3">
        <span className="inline-block border border-white/15 bg-white/[0.03] px-1.5 py-0.5 @[160px]:px-2 @[160px]:py-1 font-mono text-[0.5rem] @[160px]:text-[0.625rem] tracking-widest uppercase text-[#c4c1b8]">
          <span className="@[160px]:hidden">{noScanShort}</span>
          <span className="hidden @[160px]:inline">{noScanFull}</span>
        </span>
        <p className="hidden @[150px]:line-clamp-4 font-display text-sm @[260px]:text-xl font-bold leading-snug tracking-wide text-[#f2f0eb]">
          {localized.title}
        </p>
        {localized.repository && (
          <p className="hidden @[220px]:line-clamp-2 font-mono text-[0.625rem] leading-relaxed text-[#9b98a1]">
            {localized.repository}
          </p>
        )}
      </div>

      <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 font-mono text-[0.5rem] @[160px]:text-[0.625rem] text-[#8a8792]">
        <span className="hidden @[150px]:inline truncate">{localized.city}</span>
        <span className="tabular-nums truncate ml-auto">{dateStamp}</span>
      </div>
    </div>
  );
};
