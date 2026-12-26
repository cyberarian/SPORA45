import React from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import {
  ARCHIVE_PLATES,
  ArchivePlate,
  ArchiveProfile,
  STRAIN_CLUSTERS,
  StrainCluster,
  formatPlatePublishDate,
  getClusterPersistenceAtYear,
} from '../data/reformasiArchive';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlate } from '../i18n/plateLocalization';
import { getLocalizedClusterField } from '../i18n/translations';
import { PlateVisual } from './ProceduralPlateArtwork';

const DEFAULT_CLUSTER_MAP = new Map(STRAIN_CLUSTERS.map((c) => [c.id, c]));
const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

interface ClusterDrawerProps {
  cluster: StrainCluster | null;
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  profile: ArchiveProfile;
  activeYear: number;
  onClose: () => void;
  onSelectCluster: (clusterId: string) => void;
  onSelectPlate: (plate: ArchivePlate) => void;
  onJumpYear: (year: number) => void;
}

export const ClusterDrawer: React.FC<ClusterDrawerProps> = ({
  cluster,
  clusters,
  plates: allPlates,
  profile,
  activeYear,
  onClose,
  onSelectCluster,
  onSelectPlate,
  onJumpYear,
}) => {
  const { locale, t } = useLanguage();

  if (!cluster) return null;

  const localized = getLocalizedClusterField(
    cluster,
    DEFAULT_CLUSTER_MAP.get(cluster.id),
    locale
  );

  const plates = allPlates.filter((p) => p.clusterId === cluster.id);
  const connectedClusters = cluster.connections
    .map((id) => clusters.find((c) => c.id === id))
    .filter((c): c is StrainCluster => Boolean(c));

  const currentVitality = Math.round(getClusterPersistenceAtYear(cluster, activeYear) * 100);

  const curveYears = Object.keys(cluster.persistenceCurve)
    .map(Number)
    .filter((y) => Number.isFinite(y))
    .sort((a, b) => a - b);

  const curveOverlapsSpan = curveYears.some(
    (y) => y >= profile.spanStart && y <= profile.spanEnd
  );

  const chartYears =
    curveYears.length >= 2 && curveOverlapsSpan
      ? curveYears
      : Array.from({ length: 7 }, (_, idx) => {
          const span = Math.max(1, profile.spanEnd - profile.spanStart);
          return Math.round(profile.spanStart + (span * idx) / 6);
        }).filter((y, idx, arr) => arr.indexOf(y) === idx);

  const useFullYearLabels =
    profile.spanEnd - profile.spanStart >= 90 ||
    Math.floor(profile.spanStart / 100) !== Math.floor(profile.spanEnd / 100);

  return (
    <aside
      aria-label={t.drawer.ariaLabel(localized.archiveTitle)}
      className="fixed inset-x-2 bottom-2 top-auto max-h-[76dvh] z-30 sm:inset-auto sm:top-4 sm:right-4 sm:bottom-28 sm:max-h-none sm:w-[min(416px,92vw)] sm:z-20 bg-[#0b0b10]/96 border border-white/15 flex flex-col shadow-2xl"
    >
      {/* Header */}
      <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-3.5 sm:pb-4 border-b border-white/10 flex items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono text-[#b5b2aa]">
            <span className="tabular-nums">
              {t.drawer.strainOf(String(cluster.index).padStart(2, '0'), clusters.length)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{localized.originCity}</span>
          </div>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold leading-none tracking-wide text-[#f2f0eb]">
            {localized.archiveLabel}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#d4d1c8]">{localized.archiveTitle}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.drawer.closeAria}
          className="w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center text-[#d4d1c8] hover:text-white border border-white/12 hover:border-[#dc2626] transition-colors shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Archival Dossier Body */}
      <div className="flex-1 overflow-y-auto archival-scroll px-4 sm:px-5 pt-4 pb-24 sm:pb-28 space-y-6">
        {/* Quantitative Archival Summary */}
        <div className="grid grid-cols-3 gap-4 pb-4 border-b border-white/10 font-mono">
          <div>
            <div className="text-[0.6875rem] text-[#9b98a1]">{t.drawer.sheets}</div>
            <div className="mt-0.5 text-base font-medium text-[#f2f0eb] tabular-nums">
              {cluster.sheetCount}
            </div>
            <div className="text-[0.6875rem] text-[#9b98a1] tabular-nums">
              {t.drawer.datedCount(cluster.datedCount)}
            </div>
          </div>
          <div>
            <div className="text-[0.6875rem] text-[#9b98a1]">{t.drawer.peakYear}</div>
            <div className="mt-0.5 text-base font-medium text-[#f2f0eb] tabular-nums">
              {cluster.peakYear}
            </div>
            <div className="text-[0.6875rem] text-[#9b98a1]">{t.drawer.primarySurge}</div>
          </div>
          <div>
            <div className="text-[0.6875rem] text-[#9b98a1]">{t.drawer.inYear(activeYear)}</div>
            <div className="mt-0.5 text-base font-medium text-[#f87171] tabular-nums">
              {currentVitality}%
            </div>
            <div className="text-[0.6875rem] text-[#9b98a1]">{t.drawer.activeIndex}</div>
          </div>
        </div>

        {/* Taxonomy Clash: Curator vs Machine Vision */}
        <section>
          <h3 className="text-xs font-semibold text-[#f2f0eb] mb-2">
            {t.drawer.taxonomyDivergence}
          </h3>
          <div className="space-y-1.5 font-mono text-xs pb-3 border-b border-white/10">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[#9b98a1]">{t.drawer.archivePrefix}</span>
              <span className="text-[#f2f0eb] text-right">{localized.archiveLabel}</span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[#9b98a1]">{t.drawer.machinePrefix}</span>
              <span className="text-[#f87171] text-right">{localized.machineLabel}</span>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#c4c1b8]">
            {localized.taxonomyDivergence}
          </p>
        </section>

        {/* Dynamic Series Persistence Bar Chart */}
        <section>
          <div className="flex items-baseline justify-between mb-2.5">
            <h3 className="text-xs font-semibold text-[#f2f0eb]">
              {t.drawer.strainPersistence(profile.spanStart, profile.spanEnd)}
            </h3>
            <span className="text-[0.6875rem] font-mono text-[#9b98a1]">
              {t.drawer.selectYear}
            </span>
          </div>
          <div className="flex items-end gap-1.5 h-20 pt-2">
            {chartYears.map((yr) => {
              const val = getClusterPersistenceAtYear(cluster, yr);
              const isNear = Math.abs(yr - activeYear) <= 1;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onJumpYear(yr)}
                  aria-current={isNear ? 'step' : undefined}
                  aria-label={t.drawer.jumpToYearAria(yr, Math.round(val * 100))}
                  className="group flex-1 min-w-0 flex flex-col items-center h-full justify-end"
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full transition-colors ${
                        isNear
                          ? 'bg-[#dc2626]'
                          : 'bg-[#f2f0eb]/35 group-hover:bg-[#ef4444]/85'
                      }`}
                      style={{ height: `${Math.max(12, Math.round(val * 100))}%` }}
                    />
                  </div>
                  <span
                    className={`mt-1.5 font-mono text-[0.625rem] tabular-nums ${
                      isNear ? 'text-[#f87171] font-medium' : 'text-[#9b98a1]'
                    }`}
                  >
                    {useFullYearLabels ? yr : String(yr).slice(-2).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Archival Works in This Series */}
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-xs font-semibold text-[#f2f0eb]">
              {t.drawer.documentedPlates(plates.length)}
            </h3>
            {plates.length > 0 && (
              <span className="text-[0.6875rem] font-mono text-[#9b98a1]">
                {t.drawer.selectToInspect}
              </span>
            )}
          </div>
          {plates.length === 0 ? (
            <p className="text-xs text-[#9b98a1] py-3 px-3 border border-white/10 bg-[#101016]">
              {t.drawer.noPlatesYet}
            </p>
          ) : (
            <div className="space-y-3">
              {plates.map((plate) => {
                const localizedPlate = getLocalizedPlate(
                  plate,
                  DEFAULT_PLATE_MAP.get(plate.id),
                  locale
                );
                return (
                  <button
                    key={plate.id}
                    type="button"
                    onClick={() => onSelectPlate(plate)}
                    className="group w-full text-left flex gap-3 p-2.5 bg-[#121218] border border-white/12 hover:border-[#dc2626]/75 transition-colors"
                  >
                    <div className="w-16 aspect-[3/4] shrink-0 overflow-hidden bg-[#1a1a20]">
                      <PlateVisual plate={plate} />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[0.6875rem] font-mono text-[#9b98a1]">
                          <span className="tabular-nums">{plate.catalogCode}</span>
                          <span className="tabular-nums">
                            {formatPlatePublishDate(plate, locale, true)}
                          </span>
                        </div>
                        <h4 className="mt-1 text-xs font-semibold text-[#f2f0eb] group-hover:text-white line-clamp-2">
                          {localizedPlate.title}
                        </h4>
                        <p className="mt-1 text-xs text-[#b5b2aa] truncate">
                          {plate.collective}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-[#d4d1c8]">
                        <span className="truncate">{localizedPlate.city}</span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 text-[#9b98a1] group-hover:text-[#f87171] shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Connected Transmission Filaments */}
        <section className="pt-2 border-t border-white/10">
          <h3 className="text-xs font-semibold text-[#f2f0eb] mb-2.5">
            {t.drawer.connectedStrains}
          </h3>
          {connectedClusters.length === 0 ? (
            <p className="text-xs text-[#9b98a1]">{t.drawer.noConnectionsYet}</p>
          ) : (
            <div className="divide-y divide-white/10">
              {connectedClusters.map((linked) => {
                const localizedLinked = getLocalizedClusterField(
                  linked,
                  DEFAULT_CLUSTER_MAP.get(linked.id),
                  locale
                );
                return (
                  <button
                    key={linked.id}
                    type="button"
                    onClick={() => onSelectCluster(linked.id)}
                    className="w-full min-h-[44px] py-2 flex items-center justify-between gap-3 text-left hover:text-white group transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-mono text-[#d4d1c8] group-hover:text-[#f87171] transition-colors truncate">
                        {localizedLinked.archiveLabel}
                      </div>
                      <div className="text-[0.6875rem] text-[#9b98a1] truncate">
                        {t.drawer.machinePrefix} {localizedLinked.machineLabel}
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[#9b98a1] tabular-nums shrink-0">
                      {t.drawer.sheetsCount(linked.sheetCount)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
