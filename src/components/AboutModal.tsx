import React from 'react';
import { X } from 'lucide-react';
import type { ArchiveProfile } from '../data/reformasiArchive';
import type { ArchiveSummaryData } from '../services/archiveApi';
import { useLanguage } from '../i18n/LanguageContext';
import { NativeDialog } from './NativeDialog';

interface AboutModalProps {
  open: boolean;
  profile: ArchiveProfile;
  summary: ArchiveSummaryData;
  plateCount: number;
  onClose: () => void;
  onOpenIndex: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  open,
  profile,
  summary,
  plateCount,
  onClose,
  onOpenIndex,
}) => {
  const { locale, t } = useLanguage();
  const numberLocale = locale === 'id' ? 'id-ID' : 'en-US';
  const subtitle = locale === 'id' ? profile.subtitleId : profile.subtitleEn;
  const aboutLead = locale === 'id' ? profile.aboutLeadId : profile.aboutLeadEn;
  const aboutBody = locale === 'id' ? profile.aboutBodyId : profile.aboutBodyEn;

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      ariaLabel={t.about.ariaLabel(profile.siteTitle)}
      ariaLabelledBy="about-dialog-title"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] sm:max-h-[88dvh] bg-[#0c0c11] border border-white/15 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 sm:px-8 py-4 sm:py-5 border-b border-white/10 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <img
              src="/spora45-logo.png"
              alt={`${profile.siteTitle} logo`}
              width={512}
              height={512}
              loading="lazy"
              decoding="async"
              fetchPriority="low"
              referrerPolicy="no-referrer"
              className="w-11 h-11 sm:w-14 sm:h-14 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="font-mono text-xs text-[#f87171]">{t.about.kicker}</p>
              <h1 id="about-dialog-title" className="mt-1 font-display text-2xl sm:text-4xl font-bold tracking-wide text-[#f2f0eb]">
                {profile.siteTitle} — {subtitle}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.about.closeAria}
            className="w-10 h-10 flex items-center justify-center border border-white/15 text-[#d4d1c8] hover:text-white hover:border-[#dc2626] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Editorial Body */}
        <div className="flex-1 overflow-y-auto archival-scroll px-4 sm:px-8 py-5 sm:py-7 space-y-6 sm:space-y-8">
          {/* Lead Thesis */}
          <section className="max-w-2xl">
            <p className="text-base sm:text-lg leading-relaxed text-[#e7e4dc]">
              {aboutLead}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#c4c1b8]">
              {t.about.summaryCounts(
                summary.spanStart,
                summary.spanEnd,
                summary.totalSheets.toLocaleString(numberLocale),
                summary.clusterCount
              )}
            </p>
          </section>

          {/* Two-Column Editorial Breakdown */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-white/10">
            <div>
              <h3 className="font-display text-xl font-bold tracking-wide text-[#f2f0eb]">
                {t.about.section1Title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#c4c1b8]">
                {t.about.section1Before}
                <span className="font-mono text-xs text-[#f2f0eb]">
                  {t.drawer.archivePrefix}
                </span>
                {t.about.section1Between}
                <span className="font-mono text-xs text-[#f87171]">
                  {t.drawer.machinePrefix}
                </span>
                {t.about.section1After}
              </p>
            </div>

            <div>
              <h3 className="font-display text-xl font-bold tracking-wide text-[#f2f0eb]">
                {t.about.section2Title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#c4c1b8]">{aboutBody}</p>
            </div>
          </section>

          {/* Archive Metrics Strip */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-white/10 font-mono">
            <div>
              <div className="text-xs text-[#9b98a1]">{t.about.metricClusters}</div>
              <div className="mt-1 text-2xl font-medium text-[#f2f0eb] tabular-nums">
                {summary.clusterCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9b98a1]">{t.about.metricPlates}</div>
              <div className="mt-1 text-2xl font-medium text-[#f2f0eb] tabular-nums">
                {plateCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9b98a1]">{t.about.metricSheets}</div>
              <div className="mt-1 text-2xl font-medium text-[#f2f0eb] tabular-nums">
                {summary.totalSheets.toLocaleString(numberLocale)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9b98a1]">{t.about.metricSpan}</div>
              <div className="mt-1 text-2xl font-medium text-[#f87171] tabular-nums">
                {summary.spanStart}–{summary.spanEnd}
              </div>
            </div>
          </section>

          {/* Credits & Creator Attribution */}
          <section className="pt-6 border-t border-white/10">
            <h3 className="font-display text-xl font-bold tracking-wide text-[#f2f0eb]">
              {t.about.section3Title}
            </h3>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
              <div>
                <dt className="font-mono text-xs text-[#9b98a1]">
                  {t.about.creatorLabel}
                </dt>
                <dd className="mt-1 text-base font-semibold text-[#f2f0eb]">
                  {profile.curatorName}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-xs text-[#9b98a1]">
                  {t.about.buildLabel}
                </dt>
                <dd className="mt-1 text-[#d4d1c8]">
                  {t.about.buildBody(profile.curatorName)}
                </dd>
              </div>
              <div className="sm:col-span-2 pt-2">
                <dt className="font-mono text-xs text-[#9b98a1]">
                  {t.about.navGuideLabel}
                </dt>
                <dd className="mt-1 font-mono text-xs text-[#b5b2aa]">
                  {t.about.navGuideBody(summary.spanStart, summary.spanEnd)}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-8 py-3.5 sm:py-4 border-t border-white/10 bg-[#09090d] flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <span className="font-mono text-xs text-[#9b98a1]">
            {profile.siteTitle} · {profile.curatorName}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenIndex();
              }}
              className="min-h-[40px] px-4 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white border border-white/15 hover:border-white/35 transition-colors whitespace-nowrap shrink-0"
            >
              {t.about.browseIndex}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 text-xs font-medium text-[#09090b] bg-[#f2f0eb] hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              {t.about.return3d}
            </button>
          </div>
        </div>
      </div>
    </NativeDialog>
  );
};
