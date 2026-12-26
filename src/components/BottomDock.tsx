import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Box as BoxIcon,
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe,
  Info,
  LayoutGrid,
  Library,
  Newspaper,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Shield,
  Shuffle,
  Waypoints,
} from 'lucide-react';
import {
  ArchiveProfile,
  LayoutMode,
  RENDER_STYLES,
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
  rubixActive: boolean;
  rubixSolved: boolean;
  onRubixAction: () => void;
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
const PRIMARY_VIEW_STYLES: RenderStyle[] = ['spatial', 'particles', 'filaments'];
const MORE_VIEW_STYLES: RenderStyle[] = ['slogans', 'constellation', 'rubix'];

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
  rubixActive,
  rubixSolved,
  onRubixAction,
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

  const actionsRef = useRef<HTMLDivElement | null>(null);
  const moreButtonRef = useRef<HTMLButtonElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [morePos, setMorePos] = useState<{ left: number; bottom: number } | null>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        moreButtonRef.current?.contains(target) ||
        moreMenuRef.current?.contains(target)
      ) {
        return;
      }
      setMoreOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [moreOpen]);

  // Roving tabindex fallback for browsers without native `focusgroup` support
  useEffect(() => {
    if ('focusGroup' in HTMLElement.prototype) return;
    const bar = actionsRef.current;
    if (!bar) return;
    const getItems = () =>
      Array.from(bar.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
    const setActive = (target: HTMLElement) => {
      getItems().forEach((b) => {
        b.tabIndex = b === target ? 0 : -1;
      });
    };
    const items = getItems();
    if (items.length) setActive(items[0]);

    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof HTMLButtonElement) setActive(e.target);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.target instanceof HTMLButtonElement)) return;
      const current = getItems();
      const idx = current.indexOf(e.target);
      if (idx < 0) return;
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % current.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + current.length) % current.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = current.length - 1;
      if (next >= 0) {
        e.preventDefault();
        current[next].focus();
      }
    };
    bar.addEventListener('focusin', onFocusIn);
    bar.addEventListener('keydown', onKeyDown);
    return () => {
      bar.removeEventListener('focusin', onFocusIn);
      bar.removeEventListener('keydown', onKeyDown);
    };
  }, [rubixActive]);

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
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 w-[min(1440px,96vw)] pointer-events-none flex flex-col items-center"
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
        <div className="px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-3 xl:flex-row xl:flex-wrap xl:items-center xl:justify-between">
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
                      className={`min-h-[40px] px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                        active
                          ? 'bg-[#dc2626] text-white border-b-[#f2f0eb]'
                          : 'text-[#d4d1c8] hover:text-white border-b-transparent'
                      }`}
                    >
                      {t.dock.layouts[id]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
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
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-mono text-[#9b98a1] whitespace-nowrap shrink-0">
                {t.dock.renderStyleLabel}
              </span>
              <div
                className="flex flex-wrap items-center bg-[#14141c] p-0.5 border border-white/12 min-w-0"
                role="group"
                aria-label={t.dock.renderStyleAria}
              >
                {PRIMARY_VIEW_STYLES.map((styleId) => {
                  const active = renderStyle === styleId;
                  return (
                    <button
                      key={styleId}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeRenderStyle(styleId)}
                      className={`min-h-[40px] flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                        active
                          ? 'bg-[#dc2626] text-white border-b-[#f2f0eb]'
                          : 'text-[#d4d1c8] hover:text-white border-b-transparent'
                      }`}
                    >
                      {styleId === 'spatial' ? (
                        <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : styleId === 'particles' ? (
                        <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Waypoints className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{t.dock.renderStyles[styleId]}</span>
                    </button>
                  );
                })}

                <div>
                  <button
                    ref={moreButtonRef}
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={moreOpen}
                    onClick={() => {
                      if (!moreOpen && moreButtonRef.current) {
                        const rect = moreButtonRef.current.getBoundingClientRect();
                        setMorePos({
                          left: Math.max(8, Math.min(rect.left, window.innerWidth - 168)),
                          bottom: window.innerHeight - rect.top + 6,
                        });
                      }
                      setMoreOpen((v) => !v);
                    }}
                    className={`min-h-[40px] flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                      MORE_VIEW_STYLES.includes(renderStyle)
                        ? 'bg-[#dc2626] text-white border-b-[#f2f0eb]'
                        : 'text-[#d4d1c8] hover:text-white border-b-transparent'
                    }`}
                  >
                    <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.dock.moreViews}</span>
                    <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                  {moreOpen && morePos &&
                    createPortal(
                      <div
                        ref={moreMenuRef}
                        role="menu"
                        style={{ left: morePos.left, bottom: morePos.bottom }}
                        className="fixed z-50 flex flex-col bg-[#0c0c11] border border-white/15 min-w-[160px] shadow-lg"
                      >
                        {MORE_VIEW_STYLES.map((styleId) => {
                          const active = renderStyle === styleId;
                          return (
                            <button
                              key={styleId}
                              type="button"
                              role="menuitem"
                              aria-pressed={active}
                              onClick={() => {
                                onChangeRenderStyle(styleId);
                                setMoreOpen(false);
                              }}
                              className={`min-h-[40px] flex items-center gap-2 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-[#dc2626] text-white'
                                  : 'text-[#d4d1c8] hover:text-white hover:bg-white/5'
                              }`}
                            >
                              {styleId === 'slogans' ? (
                                <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : styleId === 'constellation' ? (
                                <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <BoxIcon className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>{t.dock.renderStyles[styleId]}</span>
                            </button>
                          );
                        })}
                      </div>,
                      document.body
                    )}
                </div>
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

          {/* Rubix scramble/solve action (only when Rubix view is active) */}
          {rubixActive && (
            <div className="shrink-0 xl:ml-auto">
              <button
                type="button"
                onClick={onRubixAction}
                className="min-h-[40px] flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white bg-[#14141c] border border-white/12 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
                title={t.dock.rubixActionTitle}
              >
                <Shuffle className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
                <span>{rubixSolved ? t.dock.rubixScramble : t.dock.rubixSolve}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
