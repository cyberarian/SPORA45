import React, { useMemo, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import {
  ARCHIVE_PLATES,
  ArchivePlate,
  ArchiveProfile,
  STRAIN_CLUSTERS,
  StrainCluster,
  formatPlatePublishDate,
  getSafeExternalUrl,
} from '../data/reformasiArchive';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlate } from '../i18n/plateLocalization';
import { getLocalizedClusterField } from '../i18n/translations';
import type { ArchiveSummaryData } from '../services/archiveApi';
import { NativeDialog } from './NativeDialog';
import { PlateVisual } from './ProceduralPlateArtwork';

const DEFAULT_CLUSTER_MAP = new Map(STRAIN_CLUSTERS.map((c) => [c.id, c]));
const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

interface ArchiveIndexModalProps {
  open: boolean;
  profile: ArchiveProfile;
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  summary: ArchiveSummaryData;
  onClose: () => void;
  onSelectCluster: (clusterId: string) => void;
  onSelectPlate: (plate: ArchivePlate) => void;
}

interface EraBucket {
  id: string;
  label: string;
  min: number;
  max: number;
}

function buildEraBuckets(spanStart: number, spanEnd: number, allLabel: string): EraBucket[] {
  const base: EraBucket[] = [{ id: 'all', label: allLabel, min: -Infinity, max: Infinity }];
  const span = spanEnd - spanStart;
  if (span < 3) {
    return base;
  }

  if (spanStart === 1945 && spanEnd === 1950) {
    return [
      ...base,
      { id: '1945-1946', label: '1945–46', min: 1945, max: 1946 },
      { id: '1947-1948', label: '1947–48', min: 1947, max: 1948 },
      { id: '1949-1950', label: '1949–50', min: 1949, max: 1950 },
    ];
  }

  const cut1 = Math.floor(spanStart + span / 3);
  const cut2 = Math.floor(spanStart + (2 * span) / 3);
  const fmtRange = (a: number, b: number) =>
    a === b
      ? `${a}`
      : Math.floor(a / 100) === Math.floor(b / 100)
        ? `${a}–${String(b).slice(-2)}`
        : `${a}–${b}`;

  const buckets: EraBucket[] = [
    { id: 'era-1', label: fmtRange(spanStart, cut1), min: spanStart, max: cut1 },
  ];
  if (cut1 + 1 <= cut2) {
    buckets.push({ id: 'era-2', label: fmtRange(cut1 + 1, cut2), min: cut1 + 1, max: cut2 });
  }
  if (cut2 + 1 <= spanEnd) {
    buckets.push({ id: 'era-3', label: fmtRange(cut2 + 1, spanEnd), min: cut2 + 1, max: spanEnd });
  }

  return [...base, ...buckets];
}

export const ArchiveIndexModal: React.FC<ArchiveIndexModalProps> = ({
  open,
  profile,
  clusters,
  plates,
  summary,
  onClose,
  onSelectCluster,
  onSelectPlate,
}) => {
  const { locale, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [eraFilter, setEraFilter] = useState<string>('all');
  const [clusterFilter, setClusterFilter] = useState<string>('all');

  const numberLocale = locale === 'id' ? 'id-ID' : 'en-US';

  const eraBuckets = useMemo(
    () => buildEraBuckets(summary.spanStart, summary.spanEnd, t.indexModal.allYears),
    [summary.spanStart, summary.spanEnd, t.indexModal.allYears]
  );

  const activeBucket = eraBuckets.find((b) => b.id === eraFilter) ?? eraBuckets[0];

  const filteredPlates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plates.filter((plate) => {
      if (clusterFilter !== 'all' && plate.clusterId !== clusterFilter) {
        return false;
      }
      if (activeBucket.id !== 'all') {
        if (
          plate.year === null ||
          plate.year < activeBucket.min ||
          plate.year > activeBucket.max
        ) {
          return false;
        }
      }
      if (!q) return true;
      const loc = getLocalizedPlate(plate, DEFAULT_PLATE_MAP.get(plate.id), locale);
      return (
        plate.title.toLowerCase().includes(q) ||
        loc.title.toLowerCase().includes(q) ||
        plate.sloganId.toLowerCase().includes(q) ||
        plate.sloganEn.toLowerCase().includes(q) ||
        loc.sloganPrimary.toLowerCase().includes(q) ||
        (loc.sloganSecondary ?? '').toLowerCase().includes(q) ||
        plate.collective.toLowerCase().includes(q) ||
        plate.city.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q) ||
        loc.medium.toLowerCase().includes(q) ||
        plate.catalogCode.toLowerCase().includes(q)
      );
    });
  }, [plates, query, activeBucket, clusterFilter, locale]);

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      ariaLabel={t.indexModal.ariaLabel(profile.siteTitle)}
      ariaLabelledBy="index-dialog-title"
    >
      <div className="w-full max-w-6xl h-[94dvh] sm:h-[86dvh] bg-[#0c0c11] border border-white/15 flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 flex items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h1 id="index-dialog-title" className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f2f0eb]">
              {t.indexModal.title(profile.siteTitle)}
            </h1>
            <p className="mt-0.5 font-mono text-xs text-[#9b98a1] tabular-nums">
              {t.indexModal.subtitle(
                summary.totalSheets.toLocaleString(numberLocale),
                summary.datedSheets.toLocaleString(numberLocale),
                summary.undatedSheets.toLocaleString(numberLocale),
                plates.length
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.indexModal.closeAria}
            className="w-10 h-10 flex items-center justify-center border border-white/15 text-[#d4d1c8] hover:text-white hover:border-[#dc2626] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="px-4 sm:px-6 py-3 border-b border-white/10 flex flex-col md:flex-row md:items-center gap-2.5 sm:gap-3 bg-[#0f0f15]">
          <search className="relative flex-1">
            <label htmlFor="archive-index-search" className="sr-only">
              {t.indexModal.searchSr}
            </label>
            <Search
              className="w-4 h-4 text-[#9b98a1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="archive-index-search"
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.indexModal.searchPlaceholder}
              className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] placeholder:text-[#8e8b94] focus:border-[#dc2626]"
            />
          </search>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
            <div
              className="flex items-center bg-[#09090d] p-0.5 border border-white/10 overflow-x-auto max-w-full"
              role="group"
              aria-label={t.indexModal.eraFilterAria}
            >
              {eraBuckets.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={activeBucket.id === tab.id}
                  onClick={() => setEraFilter(tab.id)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                    activeBucket.id === tab.id
                      ? 'bg-[#dc2626] text-white'
                      : 'text-[#d4d1c8] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label htmlFor="archive-cluster-filter" className="sr-only">
              {t.indexModal.clusterFilterSr}
            </label>
            <select
              id="archive-cluster-filter"
              value={clusterFilter}
              onChange={(e) => setClusterFilter(e.target.value)}
              className="w-full sm:w-auto max-w-full min-w-0 min-h-[40px] px-3 py-2 text-xs font-mono bg-[#09090d] border border-white/15 text-[#e4e1d8] focus:border-[#dc2626]"
            >
              <option value="all">{t.indexModal.allStrains(clusters.length)}</option>
              {clusters.map((c) => {
                const locC = getLocalizedClusterField(c, DEFAULT_CLUSTER_MAP.get(c.id), locale);
                return (
                  <option key={c.id} value={c.id}>
                    {locC.archiveLabel} ({c.sheetCount})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Artworks Grid */}
        <div className="flex-1 overflow-y-auto archival-scroll p-4 sm:p-6">
          {filteredPlates.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-[#c4c1b8]">{t.indexModal.noMatches}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setEraFilter('all');
                  setClusterFilter('all');
                }}
                className="mt-4 min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-[#dc2626] hover:bg-[#b91c1c] transition-colors"
              >
                {t.indexModal.resetFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPlates.map((plate) => {
                const cluster = clusters.find((c) => c.id === plate.clusterId);
                const loc = getLocalizedPlate(plate, DEFAULT_PLATE_MAP.get(plate.id), locale);
                return (
                  <article
                    key={plate.id}
                    className="archival-card-cv group border border-white/12 bg-[#111117] hover:border-[#dc2626]/70 transition-colors flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPlate(plate)}
                      aria-label={t.indexModal.inspectPlateAria(loc.title)}
                      className="w-full text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#dc2626]"
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden bg-[#09090c] border-b border-white/10">
                        <PlateVisual
                          plate={plate}
                          className="group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-2 w-full">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#9b98a1]">
                            <span className="tabular-nums">{plate.catalogCode}</span>
                            <span className="tabular-nums">
                              {formatPlatePublishDate(plate, locale, true)}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-semibold text-[#f2f0eb] group-hover:text-white leading-snug">
                            {loc.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#b5b2aa] line-clamp-2">
                            {loc.sloganPrimary.trim() !== '' &&
                            loc.sloganPrimary.trim().toLowerCase() !== loc.title.trim().toLowerCase()
                              ? `“${loc.sloganPrimary}”`
                              : `${plate.collective} · ${loc.medium}`}
                          </p>
                        </div>
                      </div>
                    </button>

                    <div className="px-4 pb-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-[#9b98a1] truncate min-w-0">{loc.city}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {(() => {
                            const safeOriginUrl = getSafeExternalUrl(plate.sourceUrl);
                            if (!safeOriginUrl) return null;
                            return (
                              <a
                                href={safeOriginUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${t.indexModal.openOriginAsset}: ${loc.title}`}
                                title={safeOriginUrl}
                                className="min-h-[40px] px-2 flex items-center gap-1 text-[#d4d1c8] hover:text-white transition-colors"
                              >
                                <span>{t.indexModal.openOriginAsset}</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            );
                          })()}
                          {cluster && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectCluster(cluster.id);
                                onClose();
                              }}
                              className="min-h-[40px] px-2 text-[#f87171] hover:text-white whitespace-nowrap shrink-0 transition-colors"
                            >
                              {t.indexModal.locateIn3d}
                            </button>
                          )}
                        </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </NativeDialog>
  );
};
