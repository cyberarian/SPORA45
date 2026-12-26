import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import {
  ARCHIVE_PLATES,
  ArchivePlate,
  STRAIN_CLUSTERS,
  StrainCluster,
  formatPlateEdtfDate,
  formatPlatePublishDate,
  getRightsPresetInfo,
  getSafeExternalUrl,
} from '../data/reformasiArchive';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlate } from '../i18n/plateLocalization';
import { getLocalizedClusterField } from '../i18n/translations';
import { NativeDialog } from './NativeDialog';
import { PlateVisual } from './ProceduralPlateArtwork';

const DEFAULT_CLUSTER_MAP = new Map(STRAIN_CLUSTERS.map((c) => [c.id, c]));
const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

interface PlateLightboxProps {
  plate: ArchivePlate | null;
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  onClose: () => void;
  onNavigate: (plate: ArchivePlate) => void;
  onJumpToCluster: (clusterId: string) => void;
}

export const PlateLightbox: React.FC<PlateLightboxProps> = ({
  plate,
  clusters,
  plates,
  onClose,
  onNavigate,
  onJumpToCluster,
}) => {
  const { locale, t } = useLanguage();

  useEffect(() => {
    if (!plate || plates.length === 0) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = plates.findIndex((p) => p.id === plate.id);
        if (idx < 0) return;
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % plates.length
            : (idx - 1 + plates.length) % plates.length;
        onNavigate(plates[nextIdx]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [plate, plates, onNavigate]);

  const isOpen = Boolean(plate && plates.length > 0);
  const cluster = plate ? clusters.find((c) => c.id === plate.clusterId) : null;
  const localizedPlate = plate
    ? getLocalizedPlate(plate, DEFAULT_PLATE_MAP.get(plate.id), locale)
    : null;
  const localizedCluster = cluster
    ? getLocalizedClusterField(cluster, DEFAULT_CLUSTER_MAP.get(cluster.id), locale)
    : null;
  const currentIdx = plate
    ? Math.max(
        0,
        plates.findIndex((p) => p.id === plate.id)
      )
    : 0;
  const prevPlate =
    plates.length > 0 ? plates[(currentIdx - 1 + plates.length) % plates.length] : null;
  const nextPlate = plates.length > 0 ? plates[(currentIdx + 1) % plates.length] : null;

  return (
    <NativeDialog
      open={isOpen}
      onClose={onClose}
      ariaLabel={t.lightbox.ariaLabel(localizedPlate?.title)}
      ariaLabelledBy="lightbox-dialog-title"
    >
      {plate && localizedPlate && (
        <div className="w-full max-w-5xl max-h-[94dvh] sm:max-h-[90dvh] bg-[#0d0d12] border border-white/15 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden">
          {/* Left: Archival Poster Plate Display */}
          <div className="lg:col-span-6 bg-[#070709] flex items-center justify-center p-4 sm:p-6 lg:p-8 border-b lg:border-b-0 lg:border-r border-white/10 shrink-0">
            <div className="h-[30dvh] sm:h-[36dvh] lg:h-auto lg:w-full max-w-[380px] aspect-[3/4] border border-white/15 shadow-2xl overflow-hidden bg-[#141418]">
              <PlateVisual plate={plate} priority />
            </div>
          </div>

          {/* Right: Complete Archival Catalog Sheet */}
          <div className="lg:col-span-6 flex-1 min-h-0 flex flex-col lg:max-h-[90dvh]">
            <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-b border-white/10 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
              <div className="font-mono text-xs text-[#b5b2aa] flex items-center gap-2">
                <span className="text-[#f87171] tabular-nums">{plate.catalogCode}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {t.lightbox.plateOf(currentIdx + 1, plates.length)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {prevPlate && (
                  <button
                    type="button"
                    onClick={() => onNavigate(prevPlate)}
                    aria-label={t.lightbox.prevAria}
                    className="w-10 h-10 flex items-center justify-center border border-white/12 text-[#d4d1c8] hover:text-white hover:border-white/35 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                {nextPlate && (
                  <button
                    type="button"
                    onClick={() => onNavigate(nextPlate)}
                    aria-label={t.lightbox.nextAria}
                    className="w-10 h-10 flex items-center justify-center border border-white/12 text-[#d4d1c8] hover:text-white hover:border-white/35 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.lightbox.closeAria}
                  className="ml-1 w-10 h-10 flex items-center justify-center border border-white/12 text-[#d4d1c8] hover:text-white hover:border-[#dc2626] transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto archival-scroll p-4 sm:p-6 space-y-5 sm:space-y-6">
              <div>
                <h1 id="lightbox-dialog-title" className="font-display text-2xl sm:text-4xl font-bold leading-tight text-[#f2f0eb]">
                  {localizedPlate.title}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#b5b2aa] font-mono">
                  <span className="tabular-nums">
                    {formatPlatePublishDate(plate, locale, false)}
                  </span>
                  <span
                    title={`${t.lightbox.edtfLabel}: ${formatPlateEdtfDate(plate)}`}
                    className="px-1.5 py-0.5 text-[0.6875rem] border border-white/15 bg-[#14141c] text-[#d4d1c8] tabular-nums"
                  >
                    EDTF {formatPlateEdtfDate(plate)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{localizedPlate.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>{plate.collective}</span>
                </div>
              </div>

              {/* Optional Inscription / Subtitle Translation Block */}
              {((localizedPlate.sloganPrimary.trim() !== '' &&
                localizedPlate.sloganPrimary.trim().toLowerCase() !==
                  localizedPlate.title.trim().toLowerCase()) ||
                (localizedPlate.sloganSecondary !== null &&
                  localizedPlate.sloganSecondary.trim() !== '' &&
                  localizedPlate.sloganSecondary.trim().toLowerCase() !==
                    localizedPlate.title.trim().toLowerCase())) && (
                <div className="py-4 border-y border-white/10 space-y-1.5">
                  <div className="font-mono text-xs text-[#9b98a1]">
                    {t.lightbox.inscribedSlogan}
                  </div>
                  {localizedPlate.sloganPrimary.trim() !== '' && (
                    <p className="font-display text-2xl font-bold tracking-wide text-[#f2f0eb]">
                      “{localizedPlate.sloganPrimary}”
                    </p>
                  )}
                  {localizedPlate.sloganSecondary !== null &&
                    localizedPlate.sloganSecondary.trim() !== '' &&
                    localizedPlate.sloganSecondary.trim().toLowerCase() !==
                      localizedPlate.sloganPrimary.trim().toLowerCase() && (
                      <p className="text-sm text-[#c4c1b8] italic">
                        “{localizedPlate.sloganSecondary}”
                      </p>
                    )}
                </div>
              )}

              {/* Historical Context */}
              <div>
                <h3 className="text-xs font-medium text-[#f2f0eb] mb-2">
                  {t.lightbox.archivalNote}
                </h3>
                <p className="text-sm leading-relaxed text-[#d4d1c8]">
                  {localizedPlate.description}
                </p>
              </div>

              {/* Technical Catalog Metadata Table */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-4 border-t border-white/10 text-xs">
                <div>
                  <dt className="font-mono text-[0.6875rem] text-[#9b98a1]">
                    {t.lightbox.medium}
                  </dt>
                  <dd className="mt-0.5 text-[#e4e1d8]">{localizedPlate.medium}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[0.6875rem] text-[#9b98a1]">
                    {t.lightbox.dimensions}
                  </dt>
                  <dd className="mt-0.5 font-mono text-[#e4e1d8] tabular-nums">
                    {localizedPlate.dimensions}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[0.6875rem] text-[#9b98a1]">
                    {t.lightbox.archivalReference}
                  </dt>
                  <dd className="mt-0.5 text-[#e4e1d8]">{localizedPlate.repository}</dd>
                </div>
                {(() => {
                  const rights = getRightsPresetInfo(plate.rightsUri, plate.repository);
                  const rightsLabel = locale === 'id' ? rights.labelId : rights.labelEn;
                  return (
                    <div>
                      <dt className="font-mono text-[0.6875rem] text-[#9b98a1]">
                        {t.lightbox.rightsLabel}
                      </dt>
                      <dd className="mt-0.5">
                        <a
                          href={rights.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={rights.uri}
                          className="inline-flex items-center gap-1.5 font-mono text-[#e4e1d8] hover:text-[#f87171] underline underline-offset-4 transition-colors"
                        >
                          <span>
                            {rights.code} · {rightsLabel}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </dd>
                    </div>
                  );
                })()}
                {(() => {
                  const safeOriginUrl = getSafeExternalUrl(plate.sourceUrl);
                  if (!safeOriginUrl) return null;
                  return (
                    <div>
                      <dt className="font-mono text-[0.6875rem] text-[#9b98a1]">
                        {t.lightbox.originBacklinkLabel}
                      </dt>
                      <dd className="mt-0.5">
                        <a
                          href={safeOriginUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-[#f87171] hover:text-white underline underline-offset-4 break-all transition-colors"
                        >
                          <span>{t.lightbox.openOriginAsset}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </dd>
                    </div>
                  );
                })()}
                <div>
                  <dt className="font-mono text-[0.6875rem] text-[#9b98a1]">
                    Dublin Core / Schema.org
                  </dt>
                  <dd className="mt-0.5">
                    <a
                      href={`/api/plates/${encodeURIComponent(plate.id)}.jsonld`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[#d4d1c8] hover:text-white underline underline-offset-4 transition-colors"
                    >
                      <span>{t.lightbox.jsonLdLink}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </dd>
                </div>
                {cluster && localizedCluster && (
                  <div>
                    <dt className="font-mono text-[0.6875rem] text-[#9b98a1]">
                      {t.lightbox.strainCluster}
                    </dt>
                    <dd className="mt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToCluster(cluster.id);
                          onClose();
                        }}
                        className="font-mono text-[#f87171] hover:text-white underline underline-offset-4 transition-colors"
                      >
                        {localizedCluster.archiveLabel} ({t.drawer.machinePrefix}{' '}
                        {localizedCluster.machineLabel})
                      </button>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>
      )}
    </NativeDialog>
  );
};
