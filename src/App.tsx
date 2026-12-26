import { useCallback, useEffect, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AdminModal } from './components/AdminModal';
import { ArchiveIndexModal } from './components/ArchiveIndexModal';
import { BottomDock } from './components/BottomDock';
import { Library, Calendar, Share2, Info, Shield } from 'lucide-react';
import { CalendarModal, CalendarSelectionFocus } from './components/CalendarModal';
import { ClusterDrawer } from './components/ClusterDrawer';
import { KnowledgeGraphModal } from './components/KnowledgeGraphModal';
import { PlateLightbox } from './components/PlateLightbox';
import { SporaViewport } from './components/SporaViewport';
import {
  ARCHIVE_PLATES,
  ARCHIVE_SUMMARY,
  ArchivePlate,
  ArchiveProfile,
  DEFAULT_ARCHIVE_PROFILE,
  LayoutMode,
  RENDER_STYLES,
  RenderStyle,
  STRAIN_CLUSTERS,
  StrainCluster,
} from './data/reformasiArchive';
import { ArchiveSummaryData, fetchArchive } from './services/archiveApi';
import { useLanguage } from './i18n/LanguageContext';
import { getLocalizedClusterField } from './i18n/translations';

const RENDER_STYLE_STORAGE_KEY = 'spora-render-style';

export default function App() {
  const { locale, setLocale, t } = useLanguage();
  const [clusters, setClusters] = useState<StrainCluster[]>(STRAIN_CLUSTERS);
  const [plates, setPlates] = useState<ArchivePlate[]>(ARCHIVE_PLATES);
  const [summary, setSummary] = useState<ArchiveSummaryData>(ARCHIVE_SUMMARY);
  const [profile, setProfile] = useState<ArchiveProfile>(DEFAULT_ARCHIVE_PROFILE);

  const [layoutMode, setLayoutMode] = useState<LayoutMode>('archive');
  const [renderStyle, setRenderStyle] = useState<RenderStyle>(() => {
    try {
      const saved =
        typeof window !== 'undefined'
          ? window.localStorage.getItem(RENDER_STYLE_STORAGE_KEY)
          : null;
      return RENDER_STYLES.includes(saved as RenderStyle)
        ? (saved as RenderStyle)
        : 'spatial';
    } catch {
      return 'spatial';
    }
  });
  const [activeYear, setActiveYear] = useState<number>(DEFAULT_ARCHIVE_PROFILE.defaultYear);
  const [isPlayingTimeline, setIsPlayingTimeline] = useState<boolean>(false);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [activePlate, setActivePlate] = useState<ArchivePlate | null>(null);
  const [indexOpen, setIndexOpen] = useState<boolean>(false);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [calendarFocus, setCalendarFocus] = useState<CalendarSelectionFocus | null>(null);
  const [graphOpen, setGraphOpen] = useState<boolean>(false);
  const [graphFocusNodeId, setGraphFocusNodeId] = useState<string | null>(null);
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [rubixCommand, setRubixCommand] = useState<{
    type: 'scramble' | 'solve';
    id: number;
  } | null>(null);
  const [rubixSolved, setRubixSolved] = useState<boolean>(false);

  // Admin Bearer session stored strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<string | null>(null);

  // Hydrate live archive from node:sqlite backend on mount
  useEffect(() => {
    let cancelled = false;
    fetchArchive()
      .then((data) => {
        if (cancelled) return;
        setClusters(data.clusters);
        setPlates(data.plates);
        if (data.summary) setSummary(data.summary);
        if (data.profile) {
          setProfile(data.profile);
          setActiveYear(data.profile.defaultYear);
        }
      })
      .catch(() => {
        // Fallback smoothly to initial seeded dataset if backend is still starting
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep page <title> synchronized with customizable archive profile & active language
  useEffect(() => {
    const activeSubtitle = locale === 'id' ? profile.subtitleId : profile.subtitleEn;
    document.title = `${profile.siteTitle} — ${activeSubtitle}`;
  }, [locale, profile.siteTitle, profile.subtitleEn, profile.subtitleId]);

  const selectedCluster = selectedClusterId
    ? clusters.find((c) => c.id === selectedClusterId) ?? null
    : null;

  // Timeline playback sweep across dynamic spanStart -> spanEnd
  useEffect(() => {
    if (!isPlayingTimeline) return;
    const timer = window.setInterval(() => {
      setActiveYear((prev) =>
        prev >= summary.spanEnd ? summary.spanStart : prev + 1
      );
    }, 650);
    return () => window.clearInterval(timer);
  }, [isPlayingTimeline, summary.spanEnd, summary.spanStart]);

  // Global keyboard shortcuts: H toggles bottom dock, Escape closes active modal/drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      const modalOpen = Boolean(
        activePlate || adminOpen || aboutOpen || indexOpen || calendarOpen || graphOpen
      );
      if (modalOpen) return;

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape' && selectedClusterId) {
        setSelectedClusterId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePlate, adminOpen, aboutOpen, indexOpen, calendarOpen, graphOpen, selectedClusterId]);

  const handleResetCamera = useCallback(() => {
    setSelectedClusterId(null);
    setResetSignal((n) => n + 1);
  }, []);

  const handleChangeRenderStyle = useCallback((nextStyle: RenderStyle) => {
    setRenderStyle(nextStyle);
    try {
      window.localStorage.setItem(RENDER_STYLE_STORAGE_KEY, nextStyle);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, []);

  const handleSelectCluster = useCallback((clusterId: string | null) => {
    setSelectedClusterId(clusterId);
  }, []);

  const handleRubixAction = useCallback(() => {
    setRubixCommand((prev) => ({
      type: rubixSolved ? 'scramble' : 'solve',
      id: (prev?.id ?? 0) + 1,
    }));
  }, [rubixSolved]);

  const handleSelectPlate = useCallback((plate: ArchivePlate) => {
    setSelectedClusterId(plate.clusterId);
    setActivePlate(plate);
  }, []);

  const handleAuthChange = useCallback((token: string | null, username: string | null) => {
    setAdminToken(token);
    setAdminUser(username);
  }, []);

  const handleArchiveMutated = useCallback(
    (next: {
      clusters: StrainCluster[];
      plates: ArchivePlate[];
      summary: ArchiveSummaryData;
      profile?: ArchiveProfile;
    }) => {
      setClusters(next.clusters);
      setPlates(next.plates);
      setSummary(next.summary);
      if (next.profile) {
        const nextProfile = next.profile;
        setProfile(nextProfile);
        setActiveYear((prev) =>
          prev < nextProfile.spanStart || prev > nextProfile.spanEnd
            ? nextProfile.defaultYear
            : prev
        );
      }
      if (selectedClusterId && !next.clusters.some((c) => c.id === selectedClusterId)) {
        setSelectedClusterId(null);
      }
      if (activePlate) {
        const refreshed = next.plates.find((p) => p.id === activePlate.id) ?? null;
        setActivePlate(refreshed);
      }
    },
    [activePlate, selectedClusterId]
  );

  const selectedClusterLocalized = selectedCluster
    ? getLocalizedClusterField(
        selectedCluster,
        STRAIN_CLUSTERS.find((c) => c.id === selectedCluster.id),
        locale
      )
    : null;

  const numberLocale = locale === 'id' ? 'id-ID' : 'en-US';
  const activeSubtitle = locale === 'id' ? profile.subtitleId : profile.subtitleEn;
  const activeSourceCredit =
    locale === 'id' ? profile.sourceCreditId : profile.sourceCreditEn;

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#070709] text-[#f2f0eb]">
      {/* Accessible Live Region for Spatial Filter & Timeline Announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {t.header.liveAnnounce(
          t.dock.layouts[layoutMode],
          activeYear,
          selectedClusterLocalized?.archiveTitle
        )}
      </div>

      {/* Full-Viewport 3D Artwork Cluster Canvas */}
      <SporaViewport
        clusters={clusters}
        plates={plates}
        layoutMode={layoutMode}
        renderStyle={renderStyle}
        activeYear={activeYear}
        selectedClusterId={selectedClusterId}
        onSelectCluster={handleSelectCluster}
        onSelectPlate={handleSelectPlate}
        resetSignal={resetSignal}
        showLabels={showLabels}
        rubixCommand={rubixCommand}
        onRubixSolvedChange={setRubixSolved}
      />

      {/* Minimal Top-Left Editorial Title Block + Bilingual EN/ID Toggle */}
      <header className="fixed top-3 left-3 right-3 sm:right-auto sm:top-5 sm:left-6 z-20 pointer-events-none select-none sm:max-w-md">
        <div className="flex items-center justify-between sm:justify-start gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src="/spora45-logo.png"
              alt={`${profile.siteTitle} logo`}
              width={512}
              height={512}
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="w-9 h-9 sm:w-11 sm:h-11 lg:w-13 lg:h-13 object-contain shrink-0"
            />
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-[0.88] tracking-tight text-[#f2f0eb] break-words min-w-0">
              {profile.siteTitle}
            </h1>
          </div>
          <div
            className="pointer-events-auto flex items-center bg-[#0c0c11]/95 p-0.5 border border-white/15 shrink-0"
            role="group"
            aria-label={t.languageSwitchAria}
          >
            <button
              type="button"
              onClick={() => setLocale('en')}
              aria-pressed={locale === 'en'}
              lang="en"
              className={`min-h-[40px] min-w-[44px] px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                locale === 'en'
                  ? 'bg-[#dc2626] text-white'
                  : 'text-[#d4d1c8] hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale('id')}
              aria-pressed={locale === 'id'}
              lang="id"
              className={`min-h-[40px] min-w-[44px] px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                locale === 'id'
                  ? 'bg-[#dc2626] text-white'
                  : 'text-[#d4d1c8] hover:text-white'
              }`}
            >
              ID
            </button>
          </div>
        </div>
        <p className="mt-1.5 sm:mt-2 font-mono text-[0.6875rem] sm:text-xs tracking-wider text-[#d4d1c8]">
          {t.header.clustersSubtitle(summary.clusterCount, activeSubtitle)} (
          <span className="tabular-nums">
            {summary.spanStart} / {summary.spanEnd}
          </span>
          )
        </p>
        <p className="mt-0.5 sm:mt-1 font-mono text-[0.625rem] sm:text-[0.6875rem] text-[#9b98a1] tabular-nums">
          {t.header.sheetsSummary(
            summary.totalSheets.toLocaleString(numberLocale),
            summary.datedSheets.toLocaleString(numberLocale),
            summary.undatedSheets.toLocaleString(numberLocale)
          )}
        </p>
      </header>

      {/* Top-Right Icon Navigation */}
      <div className="fixed top-14 sm:top-5 right-3 sm:right-6 z-20 pointer-events-auto flex items-center gap-1.5 bg-[#0c0c11]/90 border border-white/15 p-1">
        <button
          type="button"
          onClick={() => setIndexOpen(true)}
          aria-label={t.dock.archiveIndex}
          title={t.dock.archiveIndex}
          className="w-9 h-9 flex items-center justify-center text-[#d4d1c8] hover:text-white hover:bg-white/5 transition-colors"
        >
          <Library className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            setCalendarFocus(null);
            setCalendarOpen(true);
          }}
          aria-label={t.dock.calendar}
          title={t.dock.calendar}
          className="w-9 h-9 flex items-center justify-center text-[#d4d1c8] hover:text-white hover:bg-white/5 transition-colors"
        >
          <Calendar className="w-4 h-4 text-[#f87171]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            setGraphFocusNodeId(selectedClusterId ? `cluster:${selectedClusterId}` : null);
            setGraphOpen(true);
          }}
          aria-label={t.dock.graph}
          title={t.dock.graph}
          className="w-9 h-9 flex items-center justify-center text-[#d4d1c8] hover:text-white hover:bg-white/5 transition-colors"
        >
          <Share2 className="w-4 h-4 text-[#f87171]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setAboutOpen(true)}
          aria-label={t.dock.about}
          title={t.dock.about}
          className="w-9 h-9 flex items-center justify-center text-[#d4d1c8] hover:text-white hover:bg-white/5 transition-colors"
        >
          <Info className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setAdminOpen(true)}
          aria-label={t.dock.admin}
          title={t.dock.admin}
          className={`w-9 h-9 flex items-center justify-center transition-colors ${
            adminToken && adminUser
              ? 'text-white bg-[#dc2626]/25 hover:bg-[#dc2626]/40'
              : 'text-[#d4d1c8] hover:text-white hover:bg-white/5'
          }`}
        >
          <Shield
            className={`w-4 h-4 ${adminToken && adminUser ? 'text-[#f87171]' : 'text-[#b5b2aa]'}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Subtle Bottom-Left Archival Source Attribution */}
      <div className="hidden xl:block fixed bottom-[calc(11rem+env(safe-area-inset-bottom,0px))] left-6 z-10 pointer-events-none max-w-[248px]">
        <p className="font-mono text-[0.6875rem] leading-relaxed text-[#9b98a1]">
          {activeSourceCredit}
        </p>
      </div>

      {/* On-Demand Right Series Inspector Drawer (opens only when a cluster is clicked) */}
      <ClusterDrawer
        cluster={selectedCluster}
        clusters={clusters}
        plates={plates}
        profile={profile}
        activeYear={activeYear}
        onClose={() => setSelectedClusterId(null)}
        onSelectCluster={handleSelectCluster}
        onSelectPlate={setActivePlate}
        onJumpYear={(yr) => {
          setIsPlayingTimeline(false);
          setActiveYear(yr);
        }}
      />

      {/* Unified Collapsible Bottom Control Dock */}
      <BottomDock
        profile={profile}
        layoutMode={layoutMode}
        onChangeLayoutMode={setLayoutMode}
        renderStyle={renderStyle}
        onChangeRenderStyle={handleChangeRenderStyle}
        activeYear={activeYear}
        onChangeYear={(yr) => {
          setIsPlayingTimeline(false);
          setActiveYear(yr);
        }}
        isPlayingTimeline={isPlayingTimeline}
        onTogglePlayTimeline={() => setIsPlayingTimeline((p) => !p)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((s) => !s)}
        rubixActive={renderStyle === 'rubix'}
        rubixSolved={rubixSolved}
        onRubixAction={handleRubixAction}
        onOpenIndex={() => setIndexOpen(true)}
        onOpenCalendar={() => {
          setCalendarFocus(null);
          setCalendarOpen(true);
        }}
        onOpenGraph={() => {
          setGraphFocusNodeId(selectedClusterId ? `cluster:${selectedClusterId}` : null);
          setGraphOpen(true);
        }}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        isAdminAuthenticated={Boolean(adminToken && adminUser)}
        onResetCamera={handleResetCamera}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((c) => !c)}
      />

      {/* About Page & Colophon Modal */}
      <AboutModal
        open={aboutOpen}
        profile={profile}
        summary={summary}
        plateCount={plates.length}
        onClose={() => setAboutOpen(false)}
        onOpenIndex={() => setIndexOpen(true)}
      />

      {/* Admin Authentication & SQLite Curation Modal */}
      <AdminModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        clusters={clusters}
        plates={plates}
        profile={profile}
        summary={summary}
        adminToken={adminToken}
        adminUser={adminUser}
        onAuthChange={handleAuthChange}
        onArchiveMutated={handleArchiveMutated}
      />

      {/* Searchable Archive Catalog Index Modal */}
      <ArchiveIndexModal
        open={indexOpen}
        profile={profile}
        clusters={clusters}
        plates={plates}
        summary={summary}
        onClose={() => setIndexOpen(false)}
        onSelectCluster={handleSelectCluster}
        onSelectPlate={setActivePlate}
      />

      {/* Archival Publication Calendar Modal */}
      <CalendarModal
        open={calendarOpen}
        profile={profile}
        clusters={clusters}
        plates={plates}
        initialFocus={calendarFocus}
        onClose={() => setCalendarOpen(false)}
        onSelectPlate={setActivePlate}
        onSelectCluster={handleSelectCluster}
        onOpenGraphForNode={(nodeId) => {
          setGraphFocusNodeId(nodeId || null);
          setGraphOpen(true);
        }}
      />

      {/* Interconnected Entity Knowledge Graph Modal */}
      <KnowledgeGraphModal
        open={graphOpen}
        profile={profile}
        clusters={clusters}
        plates={plates}
        initialFocusNodeId={graphFocusNodeId}
        onClose={() => setGraphOpen(false)}
        onSelectPlate={setActivePlate}
        onSelectCluster={handleSelectCluster}
        onOpenCalendarDate={(focus) => {
          setCalendarFocus(focus);
          setCalendarOpen(true);
        }}
      />

      {/* Museum Artwork Lightbox */}
      <PlateLightbox
        plate={activePlate}
        clusters={clusters}
        plates={plates}
        onClose={() => setActivePlate(null)}
        onNavigate={setActivePlate}
        onJumpToCluster={handleSelectCluster}
      />
    </main>
  );
}
