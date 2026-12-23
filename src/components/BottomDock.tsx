import React from 'react';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe,
  Info,
  LayoutGrid,
  Library,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Shield,
} from 'lucide-react';
import {
  ArchiveProfile,
  LayoutMode,
  RenderStyle,
  TIMELINE_MILESTONES,
  getNearestMilestone,
} from '../data/reformasiArchive';
import { useLanguage } from '../i18n/LanguageContext';
import { MILESTONE_ID_LABELS } from '../i18n/translations';

interface BottomDockProps {
  profile: ArchiveProfile;
  layoutMode: LayoutMode;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  renderStyle: RenderStyle;
  onChangeRenderStyle: (style: RenderStyle) => void;
  activeYear: number;
  onChangeYear: (year: number) => void;
  isPlayingTimeline: boolean;
  onTogglePlayTimeline: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  onOpenIndex: () => void;
  onOpenCalendar: () => void;
  onOpenGraph: () => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  isAdminAuthenticated: boolean;
  onResetCamera: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const LAYOUT_IDS: LayoutMode[] = ['archive', 'machine', 'timeline'];
const RENDER_STYLE_IDS: RenderStyle[] = ['spatial', 'particles'];

export const BottomDock: React.FC<BottomDockProps> = ({
  profile,
  layoutMode,
  onChangeLayoutMode,
  renderStyle,
  onChangeRenderStyle,
  activeYear,
  onChangeYear,
  isPlayingTimeline,
  onTogglePlayTimeline,
  showLabels,
  onToggleLabels,
  onOpenIndex,
  onOpenCalendar,
  onOpenGraph,
  onOpenAbout,
  onOpenAdmin,
  isAdminAuthenticated,
  onResetCamera,
  collapsed,
  onToggleCollapsed,
}) => {
  const { locale, t } = useLanguage();
  const milestone = getNearestMilestone(activeYear, profile.milestones);
  const isDefaultMilestone = TIMELINE_MILESTONES.some(
    (d) => d.year === milestone.year && d.label === milestone.label
  );
  const milestoneLabel =
    locale === 'id'
      ? milestone.labelId ||
        (isDefaultMilestone ? MILESTONE_ID_LABELS[milestone.year]?.label : undefined) ||
        milestone.label
      : milestone.label;

  const clampedYear = Math.min(profile.spanEnd, Math.max(profile.spanStart, activeYear));

  const handleLayoutTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = LAYOUT_IDS.indexOf(layoutMode);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChangeLayoutMode(LAYOUT_IDS[(idx + 1) % LAYOUT_IDS.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChangeLayoutMode(LAYOUT_IDS[(idx - 1 + LAYOUT_IDS.length) % LAYOUT_IDS.length]);
    }
  };

  return (
    <div
      className="fixed bottom-3 sm:bottom-4 left-1/2 z-20 -translate-x-1/2 w-[min(1440px,96vw)] pointer-events-none flex flex-col items-center"
      role="region"
      aria-label={t.dock.regionAria}
    >
      {/* Collapse / Expand Tab (Cinema / Zen Mode) */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        aria-controls="spora-control-dock"
        className="pointer-events-auto min-h-[40px] flex items-center gap-1.5 px-4 py-2 text-xs font-mono tracking-wide text-[#d4d1c8] hover:text-white bg-[#0d0d12]/95 border border-b-0 border-white/15 transition-colors whitespace-nowrap shrink-0"
        title={t.dock.toggleControlsTitle}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.dock.showControls}</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.dock.hideControls}</span>
          </>
        )}
      </button>

      {/* Main Dock Panel (solid surface, native inert when collapsed) */}
      <div
        id="spora-control-dock"
        inert={collapsed ? true : undefined}
        className={`pointer-events-auto w-full max-h-[68dvh] overflow-y-auto archival-scroll bg-[#0c0c11]/96 border border-white/15 transition-[opacity,transform] duration-200 ease-out ${
          collapsed
            ? 'hidden'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <div className="px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Taxonomy Layout + Viewport Style Segmented Controls */}
          <div className="flex items-center gap-3 flex-wrap shrink-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-mono text-[#9b98a1] whitespace-nowrap shrink-0">
                {t.dock.taxonomy}
              </span>
              <div
                className="flex items-center bg-[#14141c] p-0.5 border border-white/12"
                role="tablist"
                aria-label={t.dock.layoutModeAria}
                onKeyDown={handleLayoutTabKeyDown}
              >
                {LAYOUT_IDS.map((id) => {
                  const active = layoutMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      tabIndex={active ? 0 : -1}
                      aria-selected={active}
                      onClick={() => onChangeLayoutMode(id)}
                      className={`min-h-[40px] px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#dc2626] text-white'
                          : 'text-[#d4d1c8] hover:text-white'
                      }`}
                    >
                      {t.dock.layouts[id]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-mono text-[#9b98a1] whitespace-nowrap shrink-0">
                {t.dock.renderStyleLabel}
              </span>
              <div
                className="flex items-center bg-[#14141c] p-0.5 border border-white/12"
                role="group"
                aria-label={t.dock.renderStyleAria}
              >
                {RENDER_STYLE_IDS.map((styleId) => {
                  const active = renderStyle === styleId;
                  return (
                    <button
                      key={styleId}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeRenderStyle(styleId)}
                      className={`min-h-[40px] flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#dc2626] text-white'
                          : 'text-[#d4d1c8] hover:text-white'
                      }`}
                    >
                      {styleId === 'spatial' ? (
                        <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{t.dock.renderStyles[styleId]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Series Persistence Timeline Scrubber */}
          <div className="flex-1 min-w-[200px] flex items-center gap-3 xl:px-3 xl:border-x xl:border-white/10">
            <button
              type="button"
              onClick={onTogglePlayTimeline}
              aria-label={
                isPlayingTimeline ? t.dock.pauseTimelineAria : t.dock.playTimelineAria
              }
              aria-pressed={isPlayingTimeline}
              disabled={profile.spanStart >= profile.spanEnd}
              className="w-10 h-10 flex items-center justify-center border border-white/15 bg-[#14141c] text-[#f2f0eb] hover:border-[#dc2626] hover:text-white disabled:opacity-40 transition-colors shrink-0"
            >
              {isPlayingTimeline ? (
                <Pause className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 translate-x-[0.5px]" aria-hidden="true" />
              )}
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2 mb-0.5">
                <div className="flex items-baseline gap-2 min-w-0">
                  <output
                    htmlFor="spora-timeline-range"
                    className="font-mono text-sm font-medium text-[#f2f0eb] tabular-nums shrink-0"
                  >
                    {clampedYear}
                  </output>
                  <span className="text-xs text-[#d4d1c8] truncate">
                    {milestoneLabel}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#9b98a1] tabular-nums whitespace-nowrap shrink-0">
                  {profile.spanStart}–{profile.spanEnd}
                </span>
              </div>
              <input
                id="spora-timeline-range"
                type="range"
                min={profile.spanStart}
                max={profile.spanEnd}
                step={1}
                value={clampedYear}
                onChange={(e) => onChangeYear(Number(e.target.value))}
                aria-label={t.dock.persistenceYearAria}
                aria-valuetext={`${clampedYear}: ${milestoneLabel}`}
                className="archival-range w-full block"
              />
            </div>
          </div>

          {/* Action Controls (>= 40px height touch targets; 2-col grid on mobile) */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0 sm:flex-wrap">
            <button
              type="button"
              onClick={onToggleLabels}
              aria-pressed={showLabels}
              className="min-h-[40px] flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white bg-[#14141c] border border-white/12 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
              title={t.dock.toggleLabelsTitle}
            >
              {showLabels ? (
                <Eye className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-[#9b98a1]" aria-hidden="true" />
              )}
              <span>{t.dock.labels}</span>
            </button>

            <button
              type="button"
              onClick={onResetCamera}
              className="min-h-[40px] flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white bg-[#14141c] border border-white/12 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
              title={t.dock.resetTitle}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.dock.reset}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCalendar}
              className="min-h-[40px] flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white bg-[#14141c] border border-white/12 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
              title={t.dock.calendarTitle}
            >
              <CalendarIcon className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
              <span>{t.dock.calendar}</span>
            </button>

            <button
              type="button"
              onClick={onOpenGraph}
              className="min-h-[40px] flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white bg-[#14141c] border border-white/12 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
              title={t.dock.graphTitle}
            >
              <Share2 className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
              <span>{t.dock.graph}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAbout}
              className="min-h-[40px] flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white bg-[#14141c] border border-white/12 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
              title={t.dock.aboutTitle(profile.siteTitle)}
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.dock.about}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className={`min-h-[40px] flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                isAdminAuthenticated
                  ? 'text-white bg-[#dc2626]/25 border-[#dc2626]/70 hover:bg-[#dc2626]/40'
                  : 'text-[#d4d1c8] hover:text-white bg-[#14141c] border-white/12 hover:border-white/30'
              }`}
              title={t.dock.adminTitle}
            >
              <Shield
                className={`w-3.5 h-3.5 ${
                  isAdminAuthenticated ? 'text-[#f87171]' : 'text-[#b5b2aa]'
                }`}
                aria-hidden="true"
              />
              <span>{t.dock.admin}</span>
            </button>

            <button
              type="button"
              onClick={onOpenIndex}
              className="col-span-2 sm:col-span-1 min-h-[40px] flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#09090b] bg-[#f2f0eb] hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              <Library className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.dock.archiveIndex}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
