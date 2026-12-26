import React, { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ExternalLink, Search, Share2, X } from 'lucide-react';
import {
  ARCHIVE_PLATES,
  ArchivePlate,
  ArchiveProfile,
  MONTH_NAMES_EN,
  MONTH_NAMES_ID,
  MONTH_NAMES_SHORT_EN,
  MONTH_NAMES_SHORT_ID,
  STRAIN_CLUSTERS,
  StrainCluster,
  formatPlatePublishDate,
  getSafeExternalUrl,
} from '../data/reformasiArchive';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlate } from '../i18n/plateLocalization';
import { getLocalizedClusterField } from '../i18n/translations';
import { NativeDialog } from './NativeDialog';
import { PlateVisual } from './ProceduralPlateArtwork';

const DEFAULT_CLUSTER_MAP = new Map(STRAIN_CLUSTERS.map((c) => [c.id, c]));
const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

export interface CalendarSelectionFocus {
  year?: number | null;
  month?: number | null;
}

interface CalendarModalProps {
  open: boolean;
  profile: ArchiveProfile;
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  initialFocus?: CalendarSelectionFocus | null;
  onClose: () => void;
  onSelectPlate: (plate: ArchivePlate) => void;
  onSelectCluster: (clusterId: string) => void;
  onOpenGraphForNode?: (nodeId: string) => void;
}

type PeriodFilter =
  | { kind: 'all' }
  | { kind: 'year'; year: number }
  | { kind: 'year-month'; year: number; month: number }
  | { kind: 'year-only'; year: number }
  | { kind: 'month-only'; month: number }
  | { kind: 'undated' };

function isSamePeriodFilter(a: PeriodFilter, b: PeriodFilter): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'year' && b.kind === 'year') return a.year === b.year;
  if (a.kind === 'year-only' && b.kind === 'year-only') return a.year === b.year;
  if (a.kind === 'month-only' && b.kind === 'month-only') return a.month === b.month;
  if (a.kind === 'year-month' && b.kind === 'year-month') {
    return a.year === b.year && a.month === b.month;
  }
  return true;
}

export const CalendarModal: React.FC<CalendarModalProps> = ({
  open,
  profile,
  clusters,
  plates,
  initialFocus,
  onClose,
  onSelectPlate,
  onSelectCluster,
  onOpenGraphForNode,
}) => {
  const { locale, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [clusterFilter, setClusterFilter] = useState('all');
  const [period, setPeriod] = useState<PeriodFilter>({ kind: 'all' });

  useEffect(() => {
    if (!open || !initialFocus) return;
    const hasYear = typeof initialFocus.year === 'number' && Number.isInteger(initialFocus.year);
    const hasMonth =
      typeof initialFocus.month === 'number' &&
      Number.isInteger(initialFocus.month) &&
      initialFocus.month >= 1 &&
      initialFocus.month <= 12;

    if (hasYear && hasMonth) {
      setPeriod({ kind: 'year-month', year: initialFocus.year!, month: initialFocus.month! });
    } else if (hasYear) {
      setPeriod({ kind: 'year', year: initialFocus.year! });
    } else if (hasMonth) {
      setPeriod({ kind: 'month-only', month: initialFocus.month! });
    } else {
      setPeriod({ kind: 'undated' });
    }
  }, [open, initialFocus]);

  const monthShort = locale === 'id' ? MONTH_NAMES_SHORT_ID : MONTH_NAMES_SHORT_EN;
  const monthLong = locale === 'id' ? MONTH_NAMES_ID : MONTH_NAMES_EN;

  // Plates filtered only by search + cluster (to populate matrix counts cleanly)
  const scopedPlates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plates.filter((plate) => {
      if (clusterFilter !== 'all' && plate.clusterId !== clusterFilter) return false;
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
        plate.catalogCode.toLowerCase().includes(q)
      );
    });
  }, [plates, query, clusterFilter, locale]);

  const stats = useMemo(() => {
    let fullDated = 0;
    let partialOrUndated = 0;
    const yearSet = new Set<number>();

    for (let y = profile.spanStart; y <= profile.spanEnd; y++) {
      yearSet.add(y);
    }

    const byYearMonth = new Map<string, ArchivePlate[]>();
    const byYearOnly = new Map<number, ArchivePlate[]>();
    const byMonthOnly = new Map<number, ArchivePlate[]>();
    const undatedList: ArchivePlate[] = [];

    for (const p of scopedPlates) {
      const hasY = typeof p.year === 'number' && Number.isInteger(p.year);
      const hasM =
        typeof p.month === 'number' && Number.isInteger(p.month) && p.month >= 1 && p.month <= 12;

      if (hasY) yearSet.add(p.year!);

      if (hasY && hasM) {
        fullDated += 1;
        const key = `${p.year}-${p.month}`;
        const list = byYearMonth.get(key) ?? [];
        list.push(p);
        byYearMonth.set(key, list);
      } else if (hasY && !hasM) {
        partialOrUndated += 1;
        const list = byYearOnly.get(p.year!) ?? [];
        list.push(p);
        byYearOnly.set(p.year!, list);
      } else if (!hasY && hasM) {
        partialOrUndated += 1;
        const list = byMonthOnly.get(p.month!) ?? [];
        list.push(p);
        byMonthOnly.set(p.month!, list);
      } else {
        partialOrUndated += 1;
        undatedList.push(p);
      }
    }

    const years = Array.from(yearSet).sort((a, b) => a - b);
    return {
      years,
      fullDated,
      partialOrUndated,
      byYearMonth,
      byYearOnly,
      byMonthOnly,
      undatedList,
    };
  }, [scopedPlates, profile.spanStart, profile.spanEnd]);

  const selectedLabel = useMemo(() => {
    switch (period.kind) {
      case 'all':
        return t.calendar.allYears;
      case 'year':
        return String(period.year);
      case 'year-month':
        return `${monthLong[period.month - 1]} ${period.year}`;
      case 'year-only':
        return `${period.year} (${t.calendar.yearOnlyCol})`;
      case 'month-only':
        return `${monthLong[period.month - 1]} (${t.calendar.monthOnlyRow})`;
      case 'undated':
        return t.calendar.undatedRow;
    }
  }, [period, monthLong, t.calendar]);

  const visiblePlates = useMemo(() => {
    return scopedPlates.filter((p) => {
      const hasY = typeof p.year === 'number' && Number.isInteger(p.year);
      const hasM =
        typeof p.month === 'number' && Number.isInteger(p.month) && p.month >= 1 && p.month <= 12;

      switch (period.kind) {
        case 'all':
          return true;
        case 'year':
          return hasY && p.year === period.year;
        case 'year-month':
          return hasY && hasM && p.year === period.year && p.month === period.month;
        case 'year-only':
          return hasY && !hasM && p.year === period.year;
        case 'month-only':
          return !hasY && hasM && p.month === period.month;
        case 'undated':
          return !hasY && !hasM;
      }
    });
  }, [scopedPlates, period]);

  const togglePeriod = (next: PeriodFilter) => {
    setPeriod((prev) => (isSamePeriodFilter(prev, next) ? { kind: 'all' } : next));
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      ariaLabel={t.calendar.ariaLabel(profile.siteTitle)}
      ariaLabelledBy="calendar-dialog-title"
    >
      <div className="w-full max-w-6xl h-[94dvh] sm:h-[88dvh] bg-[#0c0c11] border border-white/15 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <CalendarIcon className="w-5 h-5 text-[#f87171] mt-1 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h1 id="calendar-dialog-title" className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f2f0eb] leading-none">
                {t.calendar.title(profile.siteTitle)}
              </h1>
              <p className="mt-1 font-mono text-xs text-[#9b98a1] tabular-nums">
                {t.calendar.subtitle(stats.fullDated, stats.partialOrUndated)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.calendar.closeAria}
            className="w-10 h-10 flex items-center justify-center border border-white/15 text-[#d4d1c8] hover:text-white hover:border-[#dc2626] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="px-4 sm:px-6 py-3 border-b border-white/10 bg-[#0f0f15] flex flex-col md:flex-row md:items-center gap-2.5 sm:gap-3">
          <search className="relative flex-1">
            <label htmlFor="calendar-search" className="sr-only">
              {t.calendar.searchSr}
            </label>
            <Search
              className="w-4 h-4 text-[#9b98a1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="calendar-search"
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.calendar.searchPlaceholder}
              className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] placeholder:text-[#8e8b94] focus:border-[#dc2626]"
            />
          </search>

          <div className="flex items-center gap-2 flex-wrap">
            <label htmlFor="calendar-cluster-filter" className="sr-only">
              {t.calendar.clusterFilterSr}
            </label>
            <select
              id="calendar-cluster-filter"
              value={clusterFilter}
              onChange={(e) => setClusterFilter(e.target.value)}
              className="w-full sm:w-auto max-w-full min-w-0 min-h-[40px] px-3 py-2 text-xs font-mono bg-[#09090d] border border-white/15 text-[#e4e1d8] focus:border-[#dc2626]"
            >
              <option value="all">{t.calendar.allSeries(clusters.length)}</option>
              {clusters.map((c) => {
                const locC = getLocalizedClusterField(c, DEFAULT_CLUSTER_MAP.get(c.id), locale);
                return (
                  <option key={c.id} value={c.id}>
                    {locC.archiveLabel}
                  </option>
                );
              })}
            </select>

            {period.kind !== 'all' && (
              <button
                type="button"
                onClick={() => setPeriod({ kind: 'all' })}
                className="min-h-[40px] px-3 py-2 text-xs font-mono text-white bg-[#dc2626] hover:bg-[#b91c1c] transition-colors whitespace-nowrap shrink-0"
              >
                {t.calendar.allYears}
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Calendar Matrix + Works Grid */}
        <div className="flex-1 overflow-y-auto archival-scroll p-4 sm:p-6 space-y-5 sm:space-y-6">
          {/* Year x 12-Month Interactive Matrix */}
          <section className="overflow-x-auto border border-white/12 bg-[#09090d]">
            <table className="w-full border-collapse text-xs font-mono min-w-[760px]">
              <thead>
                <tr className="border-b border-white/10 bg-[#121218] text-[#9b98a1]">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 bg-[#121218] border-r border-white/10 text-left px-3 py-2.5 font-medium w-24"
                  >
                    {t.calendar.yearCol}
                  </th>
                  {monthShort.map((m, idx) => (
                    <th key={m} scope="col" className="text-center px-1.5 py-2.5 font-medium">
                      <span title={monthLong[idx]}>{m}</span>
                    </th>
                  ))}
                  <th scope="col" className="text-center px-2 py-2.5 font-medium border-l border-white/10">
                    {t.calendar.yearOnlyCol}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {stats.years.map((yr) => {
                  const yearActive = period.kind === 'year' && period.year === yr;
                  const yearOnlyCount = (stats.byYearOnly.get(yr) ?? []).length;
                  const yearOnlyActive =
                    period.kind === 'year-only' && period.year === yr;

                  return (
                    <tr key={yr} className="hover:bg-white/[0.02]">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-[#0c0c11] border-r border-white/10 text-left p-1"
                      >
                        <button
                          type="button"
                          aria-pressed={yearActive}
                          onClick={() => togglePeriod({ kind: 'year', year: yr })}
                          className={`w-full min-h-[40px] px-2.5 text-left font-medium tabular-nums transition-colors ${
                            yearActive
                              ? 'bg-[#dc2626] text-white'
                              : 'text-[#e4e1d8] hover:text-white hover:bg-[#16161e]'
                          }`}
                        >
                          {yr}
                        </button>
                      </th>

                      {Array.from({ length: 12 }, (_, mIdx) => {
                        const monthNum = mIdx + 1;
                        const count = (stats.byYearMonth.get(`${yr}-${monthNum}`) ?? []).length;
                        const active =
                          period.kind === 'year-month' &&
                          period.year === yr &&
                          period.month === monthNum;

                        return (
                          <td key={monthNum} className="p-1 text-center">
                            <button
                              type="button"
                              aria-pressed={active}
                              aria-label={t.calendar.cellAria(
                                `${monthLong[mIdx]} ${yr}`,
                                count
                              )}
                              onClick={() =>
                                togglePeriod({ kind: 'year-month', year: yr, month: monthNum })
                              }
                              className={`w-full min-h-[40px] flex items-center justify-center tabular-nums transition-colors ${
                                active
                                  ? 'bg-[#dc2626] text-white font-semibold'
                                  : count > 0
                                    ? 'bg-[#dc2626]/22 text-[#f2f0eb] hover:bg-[#dc2626]/45 border border-[#dc2626]/40'
                                    : 'text-[#6c6972] hover:text-[#d4d1c8] hover:bg-[#14141b]'
                              }`}
                            >
                              {count > 0 ? count : '·'}
                            </button>
                          </td>
                        );
                      })}

                      <td className="p-1 text-center border-l border-white/10">
                        <button
                          type="button"
                          aria-pressed={yearOnlyActive}
                          aria-label={t.calendar.cellAria(
                            `${yr} (${t.calendar.yearOnlyCol})`,
                            yearOnlyCount
                          )}
                          onClick={() => togglePeriod({ kind: 'year-only', year: yr })}
                          className={`w-full min-h-[40px] flex items-center justify-center tabular-nums transition-colors ${
                            yearOnlyActive
                              ? 'bg-[#dc2626] text-white font-semibold'
                              : yearOnlyCount > 0
                                ? 'bg-[#1c1c26] text-[#f2f0eb] hover:bg-[#dc2626]/35 border border-white/15'
                                : 'text-[#6c6972] hover:text-[#d4d1c8]'
                          }`}
                        >
                          {yearOnlyCount > 0 ? yearOnlyCount : '·'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Partial / Optional Date Shelves: Month-Only (no year) + Undated */}
            {(stats.byMonthOnly.size > 0 || stats.undatedList.length > 0) && (
              <div className="px-3 sm:px-4 py-3 border-t border-white/12 bg-[#111117] flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="text-[#9b98a1] mr-1">{t.calendar.specialShelfLabel}:</span>
                {Array.from(stats.byMonthOnly.entries())
                  .sort((a, b) => a[0] - b[0])
                  .map(([mNum, items]) => {
                    const active = period.kind === 'month-only' && period.month === mNum;
                    return (
                      <button
                        key={mNum}
                        type="button"
                        aria-pressed={active}
                        onClick={() => togglePeriod({ kind: 'month-only', month: mNum })}
                        className={`min-h-[40px] px-3 py-1.5 border transition-colors tabular-nums whitespace-nowrap ${
                          active
                            ? 'bg-[#dc2626] border-[#dc2626] text-white'
                            : 'bg-[#09090d] border-white/15 text-[#d4d1c8] hover:text-white hover:border-white/35'
                        }`}
                      >
                        {monthShort[mNum - 1]} ({items.length})
                      </button>
                    );
                  })}

                {stats.undatedList.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={period.kind === 'undated'}
                    onClick={() => togglePeriod({ kind: 'undated' })}
                    className={`min-h-[40px] px-3 py-1.5 border transition-colors tabular-nums whitespace-nowrap ${
                      period.kind === 'undated'
                        ? 'bg-[#dc2626] border-[#dc2626] text-white'
                        : 'bg-[#09090d] border-white/15 text-[#d4d1c8] hover:text-white hover:border-white/35'
                    }`}
                  >
                    {t.calendar.undatedRow} ({stats.undatedList.length})
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Active Selection Output Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <output
              htmlFor="calendar-search"
              className="font-mono text-xs text-[#e4e1d8] tabular-nums"
            >
              {t.calendar.selectedOutput(selectedLabel, visiblePlates.length)}
            </output>

            {onOpenGraphForNode && (
              <button
                type="button"
                onClick={() => {
                  let nodeId = '';
                  if (period.kind === 'year-month') {
                    nodeId = `date:${period.year}-${period.month}`;
                  } else if (period.kind === 'year' || period.kind === 'year-only') {
                    nodeId = `date:${period.year}-none`;
                  } else if (period.kind === 'month-only') {
                    nodeId = `date:none-${period.month}`;
                  } else if (period.kind === 'undated') {
                    nodeId = 'date:undated';
                  }
                  onClose();
                  onOpenGraphForNode(nodeId);
                }}
                className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-[#d4d1c8] hover:text-white border border-white/15 hover:border-[#dc2626] transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
                <span>{t.calendar.openInGraph}</span>
              </button>
            )}
          </div>

          {/* Matching Artworks Grid */}
          {visiblePlates.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#c4c1b8]">{t.calendar.emptySelection}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setClusterFilter('all');
                  setPeriod({ kind: 'all' });
                }}
                className="mt-4 min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-[#dc2626] hover:bg-[#b91c1c] transition-colors"
              >
                {t.calendar.resetFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {visiblePlates.map((plate) => {
                const cluster = clusters.find((c) => c.id === plate.clusterId);
                const loc = getLocalizedPlate(plate, DEFAULT_PLATE_MAP.get(plate.id), locale);
                const locCluster = cluster
                  ? getLocalizedClusterField(cluster, DEFAULT_CLUSTER_MAP.get(cluster.id), locale)
                  : null;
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
                            <span className="tabular-nums text-[#f87171]">{plate.catalogCode}</span>
                            <span className="tabular-nums text-[#e4e1d8]">
                              {formatPlatePublishDate(plate, locale, true)}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-semibold text-[#f2f0eb] group-hover:text-white leading-snug">
                            {loc.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#b5b2aa] truncate">
                            {plate.collective} · {loc.city}
                          </p>
                        </div>
                      </div>
                    </button>

                    <div className="px-4 pb-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-[#9b98a1] truncate min-w-0">
                        {locCluster?.archiveLabel ?? plate.clusterId}
                      </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {(() => {
                            const safeOriginUrl = getSafeExternalUrl(plate.sourceUrl);
                            if (!safeOriginUrl) return null;
                            return (
                              <a
                                href={safeOriginUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${t.calendar.openOriginAsset}: ${loc.title}`}
                                title={safeOriginUrl}
                                className="min-h-[40px] px-2 flex items-center gap-1 text-[#d4d1c8] hover:text-white transition-colors"
                              >
                                <span>{t.calendar.openOriginAsset}</span>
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
                              {t.calendar.locateIn3d}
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
