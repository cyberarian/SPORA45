import type {
  ArchivePlate,
  LayoutMode,
  ProceduralMotif,
  RenderStyle,
  StrainCluster,
} from '../data/reformasiArchive';

export type Locale = 'en' | 'id';

export interface ClusterLocaleOverride {
  archiveLabel?: string;
  archiveTitle: string;
  machineLabel: string;
  originCity?: string;
  summary: string;
  taxonomyDivergence: string;
}

export const CLUSTER_EN_OVERRIDES: Record<string, { archiveLabel: string }> = {
  'proklamasi-merdeka': { archiveLabel: 'PROCLAMATION 1945' },
  'kesetiaan-republik': { archiveLabel: 'REPUBLICAN LOYALTY' },
  'pers-merdeka': { archiveLabel: 'INDEPENDENT PRESS' },
  'grafiti-tembok': { archiveLabel: 'WALL GRAFFITI' },
  'boeroeh-tani': { archiveLabel: 'LABOR & PEASANTS' },
  'pengumuman-kilat': { archiveLabel: 'URGENT BULLETINS' },
  'satire-antikolonial': { archiveLabel: 'REVOLUTION SATIRE' },
  'propaganda-perdjoangan': { archiveLabel: 'PROPAGANDA CENTER' },
  'kontra-kolonial': { archiveLabel: 'COUNTER-PROPAGANDA' },
  'gerilya-kedaulatan': { archiveLabel: 'SOVEREIGNTY 1949–50' },
};

export const CLUSTER_ID_OVERRIDES: Record<string, ClusterLocaleOverride> = {
  'proklamasi-merdeka': {
    archiveLabel: 'PROKLAMASI 1945',
    archiveTitle: 'Proklamasi Agustus 1945 & Cetakan Peringatan',
    machineLabel: 'dokumen bendera & massa',
    originCity: 'Jakarta / Sidikalang',
    summary:
      'Foto-foto ikonik, grafis peringatan tulisan tangan, dan selebaran hari jadi yang menambatkan Proklamasi 17 Agustus 1945 di seluruh Nusantara.',
    taxonomyDivergence:
      'Visi komputer memisahkan foto pengibaran bendera lapangan dari lembaran tipografi tulisan tangan, melewatkan bagaimana kaligrafi “17-08-1945” menjembatani spanduk jalanan dan poster peringatan daerah.',
  },
  'kesetiaan-republik': {
    archiveLabel: 'SETIA REPUBLIK',
    archiveTitle: 'Poster Kesetiaan Republik & Pertahanan',
    machineLabel: 'poster figur & lambang',
    originCity: 'Yogyakarta / Ambarawa',
    summary:
      'Poster dinding Republik berdampak visual kuat yang menyerukan kesetiaan pada Republik muda (“Kita Tetap Setia Pada Republik”) serta kesiagaan perlawanan (“Siap Sedia. Menolak Belanda”).',
    taxonomyDivergence:
      'Embedding visual menyejajarkan poster figuratif berani bersama litografi komersial Eropa, menanggalkan konteks kelangkaan tinta masa perang, kertas daur ulang, dan penempelan di barak-barak.',
  },
  'pers-merdeka': {
    archiveLabel: 'PERS & MADJALLAH',
    archiveTitle: 'Serial Leiden / NIOD & Majalah Republik',
    machineLabel: 'kepala majalah berkala',
    originCity: 'Jakarta / Yogyakarta',
    summary:
      'Edisi Domain Publik Indonesia Merdeka (April–Juli 1945), Madjallah Tentara Keamanan Rakjat (1946), dan Madjallah Bergerak P.G.G.I. hasil digitalisasi koleksi NIOD Perpustakaan Universitas Leiden.',
    taxonomyDivergence:
      'Algoritma berbasis OCR mengelompokkannya semata sebagai sampul buku atau terbitan berkala, mengabaikan bagaimana sampul majalah bergambar berfungsi ganda sebagai poster nasionalis portabel di kereta dan taman bacaan.',
  },
  'grafiti-tembok': {
    archiveLabel: 'GRAFITI & TEMBOK',
    archiveTitle: 'Slogan Dinding Revolusi & Sektor Surabaya',
    machineLabel: 'teks stensil di dinding',
    originCity: 'Surabaya / Jawa',
    summary:
      'Dokumentasi foto slogan tembok dwibahasa—“Freedom. Is for us Indonesians Liberty or Death” dan “We love peace, but we love Freedom better”—yang dilukis langsung di fasad kota dan dinding pabrik.',
    taxonomyDivergence:
      'Klasifikator mesin membaca adukan bata dan kalimat bahasa Inggris sapuan kuas sebagai papan tanda bangunan atau pelapukan tembok, gagal mengenali bahwa slogan Inggris tersebut ditujukan langsung kepada pasukan Sekutu pada 1945–1948.',
  },
  'boeroeh-tani': {
    archiveLabel: 'BOEROEH & TANI',
    archiveTitle: 'Lembaran Solidaritas Boeroeh & Tani Marhaen',
    machineLabel: 'cetak timpa koran bekas',
    originCity: 'Sidikalang / Jawa',
    summary:
      'Selebaran akar rumput yang menyatukan kaum buruh dan petani (“Kaoem Boeroeh dan Kaoem-Tani Bersatoelah! Oleh Marhaen”) bersama seruan Hari Buruh 1 Mei yang dicetak ulang di atas kertas koran bekas.',
    taxonomyDivergence:
      'Visi komputer menyatukan cetakan timpa di atas koran bekas dengan surat kabar dagang menurut tekstur kertas, mengaburkan ekonomi darurat perang ketika lembaran koran lama dimanfaatkan untuk propaganda serikat pekerja.',
  },
  'pengumuman-kilat': {
    archiveLabel: 'PENGOEMOEMAN KILAT',
    archiveTitle: 'Buletin Tulisan Tangan & Lembaran Negara',
    machineLabel: 'papan pengumuman tulis tangan',
    originCity: 'Jawa / Sumatra',
    summary:
      'Pemberitahuan kilat tulisan tangan pada papan kayu umum (“Pengumuman Kilat”) bersama lembaran Berita Repoeblik Indonesia yang menerjemahkan maklumat radio ke ruang kota.',
    taxonomyDivergence:
      'Model visi mengategorikan papan pengumuman kayu sebagai tanda jalan vernakular, melewatkan peran vital poster tinta cepat sebagai jaringan siaran kota saat pemadaman listrik.',
  },
  'satire-antikolonial': {
    archiveLabel: 'SATIRE REVOLUSI',
    archiveTitle: 'Komik Satire Antikolonial & Lembaran Karikatur',
    machineLabel: 'panel komik berurutan',
    originCity: 'Sumatra / Yogyakarta',
    summary:
      'Narasi visual berurutan seperti “Sunglap Belanda: Sedjarah Sepintas-Lalu” serta satire lukis anti-agresi yang berkorespondensi dengan kode simpan Perpustakaan Universitas Leiden Or. 27.649.',
    taxonomyDivergence:
      'Pelabelan mesin memasukkan lembaran multi-panel bersama strip komik hiburan koran, menghapus kritik sejarah tajam terhadap manipulasi perjanjian kolonial di tiap panel gambar.',
  },
  'propaganda-perdjoangan': {
    archiveLabel: 'POESAT PROPAGANDA',
    archiveTitle: 'Poster Nasionalis & Garis Belakang Leiden Or. 27.011',
    machineLabel: 'tipografi slogan tebal',
    originCity: 'Yogyakarta / Madiun',
    summary:
      'Galur terkatalog dari seri Perpustakaan Universitas Leiden berkode Or. 27.011—termasuk “Kita tjinta damai tetapi lebih tjinta kemerdekaan” (PESINDO) dan “Marilah mendjamin makanan Pahlawan2 kita”.',
    taxonomyDivergence:
      'Sejarawan arsip memasangkan lembaran Leiden Or. 27.011 dengan foto tembok Surabaya yang memuat frasa identik “damai vs. kemerdekaan”; pencarian algoritmik memisahkan litografi kertas dari grafiti dinding batu.',
  },
  'kontra-kolonial': {
    archiveLabel: 'KONTRA-PROPAGANDA',
    archiveTitle: 'Dinas Penerangan Belanda & Poster Tandingan',
    machineLabel: 'poster helm & peringatan',
    originCity: 'Batavia / Den Haag',
    summary:
      'Poster kontra-propaganda dan disiplin militer terbitan Dienst voor Legercontacten (“Veiligheid”, “Overdrijf niet, wéét wat gij schrijft”) serta Stichting Indië in Nood (Leiden Or. 27.011-4).',
    taxonomyDivergence:
      'Visi komputer mendeteksi siluet helm dan tipografi peringatan rapi sebagai poster keselamatan kerja militer netral, melewatkan bagaimana poster tandingan kolonial memperebutkan dinding dan mesin cetak yang sama dengan seniman Republik.',
  },
  'gerilya-kedaulatan': {
    archiveLabel: 'KEDAULATAN 1949–50',
    archiveTitle: 'Efemera Mobilisasi hingga Pengakuan Kedaulatan',
    machineLabel: 'segel arsip & poster kesehatan',
    originCity: 'Yogyakarta / Den Haag',
    summary:
      'Lembaran mobilisasi akhir revolusi, poster kesehatan lapangan (Leiden Or. 27.011-24), serta reli daerah yang menjembatani kampanye 1948–1949 menuju pengakuan kedaulatan Indonesia.',
    taxonomyDivergence:
      'Algoritma mengisolasi grafis medis dan rekrutmen berdasarkan ikon objeknya, sedangkan arsiparis menyandingkannya dengan buletin diplomatik untuk memetakan ekologi material utuh konflik 1945–1949.',
  },
};

export const MILESTONE_ID_LABELS: Record<number, { label: string; context: string }> = {
  1945: {
    label: 'Proklamasi & Slogan Tembok',
    context: 'Pasca Proklamasi 17 Agustus 1945, grafiti tembok dwibahasa, plakat lukis tangan, dan majalah awal kemerdekaan menyebar cepat di Jawa dan Sumatra.',
  },
  1946: {
    label: 'Ibu Kota Jogjakarta & Front Pers',
    context: 'Seiring pindahnya ibu kota ke Yogyakarta, Poesat Propaganda, PESINDO, majalah TKR, dan pengumuman kilat mengoordinasikan mobilisasi rakyat.',
  },
  1947: {
    label: 'Agresi Militer I & Perang Poster',
    context: 'Agresi Militer Belanda I memicu perang visual sengit antara poster Republik (“Siap Sedia. Menolak Belanda”) dan selebaran dinas penerangan kolonial.',
  },
  1948: {
    label: 'Bumi Hangus & Cetak Gerilya',
    context: 'Dinding pabrik di Surabaya memampang peringatan bumi hangus dan slogan “We love peace, but we love Freedom better” menjelang serangan Desember 1948.',
  },
  1949: {
    label: 'Peringatan Sidikalang & Kedaulatan',
    context: 'Poster peringatan 3 Tahun Proklamasi, selebaran solidaritas Marhaen, dan komik “Sunglap Belanda” menyongsong Konferensi Meja Bundar.',
  },
  1950: {
    label: 'Republik Bersatu & Warisan Visual',
    context: 'Pembentukan Negara Kesatuan tahun 1950 mengonsolidasikan arsip poster revolusi ke perpustakaan dan museum nasional.',
  },
};

export function getLocalizedClusterField(
  cluster: StrainCluster,
  defaultCluster: StrainCluster | undefined,
  locale: Locale
): {
  archiveLabel: string;
  archiveTitle: string;
  machineLabel: string;
  originCity: string;
  summary: string;
  taxonomyDivergence: string;
} {
  const labelUnedited = !defaultCluster || cluster.archiveLabel === defaultCluster.archiveLabel;

  if (locale === 'en') {
    const enOverride = CLUSTER_EN_OVERRIDES[cluster.id];
    return {
      archiveLabel:
        labelUnedited && enOverride ? enOverride.archiveLabel : cluster.archiveLabel,
      archiveTitle: cluster.archiveTitle,
      machineLabel: cluster.machineLabel,
      originCity: cluster.originCity,
      summary: cluster.summary,
      taxonomyDivergence: cluster.taxonomyDivergence,
    };
  }
  const override = CLUSTER_ID_OVERRIDES[cluster.id];
  if (!override) {
    return {
      archiveLabel: cluster.archiveLabel,
      archiveTitle: cluster.archiveTitle,
      machineLabel: cluster.machineLabel,
      originCity: cluster.originCity,
      summary: cluster.summary,
      taxonomyDivergence: cluster.taxonomyDivergence,
    };
  }
  // Preserve live Admin edits if an admin modified the cluster text away from default seed
  const titleUnedited = !defaultCluster || cluster.archiveTitle === defaultCluster.archiveTitle;
  const machineUnedited = !defaultCluster || cluster.machineLabel === defaultCluster.machineLabel;
  const originUnedited = !defaultCluster || cluster.originCity === defaultCluster.originCity;
  const summaryUnedited = !defaultCluster || cluster.summary === defaultCluster.summary;
  const divergenceUnedited =
    !defaultCluster || cluster.taxonomyDivergence === defaultCluster.taxonomyDivergence;

  return {
    archiveLabel:
      labelUnedited && override.archiveLabel ? override.archiveLabel : cluster.archiveLabel,
    archiveTitle: titleUnedited ? override.archiveTitle : cluster.archiveTitle,
    machineLabel: machineUnedited ? override.machineLabel : cluster.machineLabel,
    originCity: originUnedited && override.originCity ? override.originCity : cluster.originCity,
    summary: summaryUnedited ? override.summary : cluster.summary,
    taxonomyDivergence: divergenceUnedited
      ? override.taxonomyDivergence
      : cluster.taxonomyDivergence,
  };
}

export interface TranslationDictionary {
  pageTitle: string;
  languageSwitchAria: string;
  header: {
    clustersSubtitle: (count: number, subtitleText: string) => string;
    sheetsSummary: (total: string, dated: string, undated: string) => string;
    liveAnnounce: (modeLabel: string, year: number, clusterTitle?: string) => string;
  };
  viewport: {
    clusterLabelsAria: string;
    canvasAria: string;
    machinePrefix: string;
    archivePrefix: string;
    contextLostTitle: string;
    contextLostBody: string;
    clickTileHint: string;
    undatedShort: string;
  };
  dock: {
    regionAria: string;
    toggleControlsTitle: string;
    showControls: string;
    hideControls: string;
    taxonomy: string;
    layoutModeAria: string;
    layouts: Record<LayoutMode, string>;
    renderStyleLabel: string;
    renderStyleAria: string;
    renderStyles: Record<RenderStyle, string>;
    pauseTimelineAria: string;
    playTimelineAria: string;
    persistenceYearAria: string;
    rubixScramble: string;
    rubixSolve: string;
    rubixActionTitle: string;
    actionsAria: string;
    toggleLabelsTitle: string;
    labels: string;
    resetTitle: string;
    reset: string;
    aboutTitle: (siteTitle: string) => string;
    about: string;
    calendarTitle: string;
    calendar: string;
    graphTitle: string;
    graph: string;
    adminTitle: string;
    admin: string;
    archiveIndex: string;
    moreViews: string;
  };
  drawer: {
    ariaLabel: (title: string) => string;
    strainOf: (index: string, total: number) => string;
    closeAria: string;
    sheets: string;
    datedCount: (n: number) => string;
    peakYear: string;
    primarySurge: string;
    inYear: (year: number) => string;
    activeIndex: string;
    taxonomyDivergence: string;
    archivePrefix: string;
    machinePrefix: string;
    strainPersistence: (start: number, end: number) => string;
    selectYear: string;
    jumpToYearAria: (year: number, pct: number) => string;
    documentedPlates: (count: number) => string;
    selectToInspect: string;
    noPlatesYet: string;
    connectedStrains: string;
    noConnectionsYet: string;
    sheetsCount: (n: number) => string;
  };
  lightbox: {
    ariaLabel: (title?: string) => string;
    plateOf: (idx: number, total: number) => string;
    prevAria: string;
    nextAria: string;
    closeAria: string;
    undatedYear: (year: number) => string;
    inscribedSlogan: string;
    archivalNote: string;
    medium: string;
    dimensions: string;
    archivalReference: string;
    rightsLabel: string;
    edtfLabel: string;
    jsonLdLink: string;
    originBacklinkLabel: string;
    openOriginAsset: string;
    strainCluster: string;
  };
  indexModal: {
    ariaLabel: (siteTitle: string) => string;
    title: (siteTitle: string) => string;
    subtitle: (total: string, dated: string, undated: string, featured: number) => string;
    closeAria: string;
    searchSr: string;
    searchPlaceholder: string;
    eraFilterAria: string;
    allYears: string;
    clusterFilterSr: string;
    allStrains: (count: number) => string;
    noMatches: string;
    resetFilters: string;
    inspectPlateAria: (title: string) => string;
    locateIn3d: string;
    openOriginAsset: string;
  };
  about: {
    ariaLabel: (siteTitle: string) => string;
    kicker: string;
    closeAria: string;
    summaryCounts: (start: number, end: number, sheets: string, clusters: number) => string;
    section1Title: string;
    section1Before: string;
    section1Between: string;
    section1After: string;
    section2Title: string;
    metricClusters: string;
    metricPlates: string;
    metricSheets: string;
    metricSpan: string;
    section3Title: string;
    creatorLabel: string;
    buildLabel: string;
    buildBody: (curatorName: string) => string;
    navGuideLabel: string;
    navGuideBody: (start: number, end: number) => string;
    browseIndex: string;
    return3d: string;
  };
  admin: {
    ariaLabel: string;
    title: string;
    signedInSubtitle: (user: string) => string;
    unclaimedSubtitle: string;
    signInSubtitle: string;
    signOut: string;
    closeAria: string;
    checkingStatus: string;
    unclaimedIntroBefore: string;
    unclaimedIntroAfter: string;
    envManagedNotice: string;
    username: string;
    password: string;
    passwordPlaceholderNew: string;
    passwordPlaceholderCurrent: string;
    confirmPassword: string;
    confirmPasswordPlaceholder: string;
    passwordsMismatch: string;
    authFailed: string;
    verifying: string;
    createCredentialBtn: string;
    signInBtn: string;
    claimedMessage: (user: string) => string;
    signedInMessage: (user: string) => string;
    sectionsAria: string;
    platesTab: (count: number) => string;
    clustersTab: (count: number) => string;
    settingsTab: string;
    newPlate: string;
    newCluster: string;
    addPlateHeading: string;
    editPlateHeading: (code: string) => string;
    addClusterHeading: string;
    editClusterHeading: (label: string) => string;
    cancel: string;
    catalogCode: string;
    strainCluster: string;
    plateTitle: string;
    plateTitlePlaceholder: string;
    sloganId: string;
    sloganEn: string;
    year: string;
    yearPlaceholder: string;
    monthLabel: string;
    monthUnspecified: string;
    yearMonthOptionalHint: string;
    openCalendarPicker: string;
    closeCalendarPicker: string;
    calendarPickerTitle: string;
    clearYear: string;
    clearMonth: string;
    prevYear: string;
    nextYear: string;
    datedSheet: string;
    cityOrigin: string;
    collectiveCreator: string;
    medium: string;
    dimensions: string;
    repositoryRef: string;
    rightsPresetLabel: string;
    rightsCustomOption: string;
    rightsUriLabel: string;
    rightsUriPlaceholder: string;
    verifyRightsLink: string;
    edtfPreviewLabel: string;
    sourceUrlLabel: string;
    sourceUrlPlaceholder: string;
    sourceUrlHint: string;
    openOriginAsset: string;
    artworkMediaHeading: string;
    uploadImageBtn: string;
    uploadingImage: string;
    uploadReadyHint: string;
    uploadedGalleryLabel: string;
    uploadedNoneOption: string;
    customImageUrlLabel: string;
    customImageUrlPlaceholder: string;
    clearImageBtn: string;
    imagePreviewLabel: string;
    uploadSuccessMsg: (filename: string) => string;
    uploadError: string;
    avifPreset: string;
    avifNoneOption: string;
    woodcutMotif: string;
    accentInk: string;
    archivalNoteContext: string;
    saving: string;
    savePlateSqlite: string;
    updatePlate: string;
    addedPlateMsg: (code: string) => string;
    updatedPlateMsg: (code: string) => string;
    savePlateErr: string;
    deletedPlateMsg: string;
    deletedUploadMsg: (filename: string) => string;
    deletePlateErr: string;
    updatedClusterMsg: (label: string) => string;
    createdClusterMsg: (label: string) => string;
    deletedClusterMsg: (label: string) => string;
    updateClusterErr: string;
    deleteClusterBtn: string;
    confirmDeleteClusterBtn: string;
    filterPlatesSr: string;
    filterPlatesPlaceholder: string;
    filterClusterSr: string;
    allStrains: (count: number) => string;
    edit: string;
    confirm: string;
    deleteAria: (title: string) => string;
    sheetsCount: (n: number) => string;
    archiveLabelHud: string;
    machineLabelHud: string;
    fullArchivalTitle: string;
    originCityRegion: string;
    peakYear: string;
    clusterWorkCount: string;
    clusterScale: string;
    clusterConnections: string;
    strainSummary: string;
    taxonomyDivergenceNote: string;
    updating: string;
    createClusterBtn: string;
    saveStrainMetadata: string;
    emptyClustersHint: string;
    archiveIdentityHeading: string;
    siteTitleLabel: string;
    curatorNameLabel: string;
    subtitleEnLabel: string;
    subtitleIdLabel: string;
    sourceCreditEnLabel: string;
    sourceCreditIdLabel: string;
    aboutLeadEnLabel: string;
    aboutLeadIdLabel: string;
    aboutBodyEnLabel: string;
    aboutBodyIdLabel: string;
    timelineSpanHeading: string;
    spanStartLabel: string;
    spanEndLabel: string;
    defaultYearLabel: string;
    milestonesHeading: string;
    addMilestoneBtn: string;
    removeMilestoneBtn: string;
    milestoneYear: string;
    milestoneLabelEn: string;
    milestoneLabelId: string;
    milestoneContextEn: string;
    milestoneContextId: string;
    saveSettingsBtn: string;
    savedSettingsMsg: string;
    saveSettingsErr: string;
    collectionToolsHeading: string;
    exportArchiveBtn: string;
    importArchiveBtn: string;
    exportOkfBtn: string;
    importOkfBtn: string;
    exportDublinCoreBtn: string;
    exportDublinCoreXmlBtn: string;
    dublinCoreExportErrorMsg: string;
    okfBundleHint: string;
    okfExportErrorMsg: string;
    okfImportSuccessMsg: (clustersCount: number, platesCount: number) => string;
    okfImportErrorMsg: string;
    importSuccessMsg: (clustersCount: number, platesCount: number) => string;
    importErrorMsg: string;
    blankStarterHeading: string;
    blankStarterDesc: string;
    blankStarterTitlePlaceholder: string;
    blankStarterBtn: string;
    confirmBlankStarter: string;
    resetShowcaseBtn: string;
    confirmResetShowcase: string;
    blankStarterDoneMsg: string;
    resetShowcaseDoneMsg: string;
    collectionStats: (
      clustersCount: number,
      platesCount: number,
      spanStart: number,
      spanEnd: number
    ) => string;
    motifs: Record<ProceduralMotif, string>;
    inks: Record<ArchivePlate['accentInk'], string>;
    emptyDefaults: {
      collective: string;
      medium: string;
      repositorySuffix: string;
      clusterOriginCity: string;
      previewTitle: string;
      previewSlogan: string;
      previewDesc: string;
      milestoneLabel: (year: number) => string;
      milestoneContext: string;
      blankArchiveTitle: string;
    };
  };
  calendar: {
    ariaLabel: (siteTitle: string) => string;
    title: (siteTitle: string) => string;
    subtitle: (fullDated: number, partialOrUndated: number) => string;
    closeAria: string;
    searchSr: string;
    searchPlaceholder: string;
    clusterFilterSr: string;
    allSeries: (count: number) => string;
    allYears: string;
    yearCol: string;
    specialShelfLabel: string;
    yearOnlyCol: string;
    monthOnlyRow: string;
    undatedRow: string;
    cellAria: (label: string, count: number) => string;
    selectedOutput: (label: string, count: number) => string;
    worksCount: (count: number) => string;
    emptySelection: string;
    resetFilters: string;
    locateIn3d: string;
    openInGraph: string;
    openOriginAsset: string;
  };
  graph: {
    ariaLabel: (siteTitle: string) => string;
    title: (siteTitle: string) => string;
    subtitle: (nodes: number, edges: number) => string;
    closeAria: string;
    searchSr: string;
    searchPlaceholder: string;
    layersLabel: string;
    layerFilaments: string;
    layerArtworks: string;
    layerCollectives: string;
    layerCities: string;
    layerDates: string;
    zoomInAria: string;
    zoomOutAria: string;
    resetView: string;
    relayout: string;
    clearFocus: string;
    nodeTypes: {
      cluster: string;
      plate: string;
      collective: string;
      city: string;
      date: string;
    };
    edgeLabels: {
      filament: string;
      belongsTo: string;
      createdBy: string;
      locatedIn: string;
      publishedIn: string;
    };
    inspectorHint: string;
    connectionsCount: (count: number) => string;
    connectedNodesHeading: string;
    inspectArtwork: string;
    openOriginAsset: string;
    focusIn3d: string;
    viewInCalendar: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationDictionary> = {
  en: {
    pageTitle: 'SPORA 45 — Curated 3D Artwork Archive',
    languageSwitchAria: 'Switch application language',
    header: {
      clustersSubtitle: (count, subtitleText) => `${count} clusters · ${subtitleText}`,
      sheetsSummary: (total, dated, undated) =>
        `${total} works · ${dated} dated · ${undated} undated`,
      liveAnnounce: (modeLabel, year, clusterTitle) =>
        `Layout mode: ${modeLabel}. Active year: ${year}.${
          clusterTitle ? ` Inspecting ${clusterTitle}.` : ''
        }`,
    },
    viewport: {
      clusterLabelsAria: 'Cluster spatial labels',
      canvasAria: 'Interactive 3D archive view of artwork clusters',
      machinePrefix: 'machine:',
      archivePrefix: 'archive:',
      contextLostTitle: 'WebGL Viewport Paused',
      contextLostBody:
        'The graphics context was interrupted. Reload the view or browse the cataloged artworks directly through the Archive Index below.',
      clickTileHint: 'Click tile to inspect artwork',
      undatedShort: 'Undated',
    },
    dock: {
      regionAria: 'Archive viewport controls',
      toggleControlsTitle: 'Toggle controls (H)',
      showControls: 'Show Controls',
      hideControls: 'Hide Controls',
      taxonomy: 'Taxonomy',
      layoutModeAria: 'Cluster layout mode',
      layouts: {
        archive: 'Archive',
        machine: 'Machine',
        timeline: 'Timeline',
      },
      renderStyleLabel: 'View',
      renderStyleAria: '3D cluster visualization style',
      moreViews: 'More',
      renderStyles: {
        spatial: 'Spheres',
        particles: 'Particles',
        filaments: 'Filaments',
        slogans: 'Slogans',
        constellation: 'Constellation',
        rubix: 'Rubix',
      },
      pauseTimelineAria: 'Pause timeline sweep',
      playTimelineAria: 'Play timeline sweep',
      persistenceYearAria: 'Series persistence year',
      rubixScramble: 'Scramble',
      rubixSolve: 'Solve',
      rubixActionTitle: 'Scramble or solve all Rubix cubes',
      actionsAria: 'Dock action controls',
      toggleLabelsTitle: 'Toggle 3D taxonomy annotations',
      labels: 'Labels',
      resetTitle: 'Reset camera overview',
      reset: 'Reset',
      aboutTitle: (siteTitle) => `About ${siteTitle}`,
      about: 'About',
      calendarTitle: 'Publication Calendar (Year & Month Matrix)',
      calendar: 'Calendar',
      graphTitle: 'Knowledge Graph of Connected Entities',
      graph: 'Graph',
      adminTitle: 'Admin Archive & Curation Manager',
      admin: 'Admin',
      archiveIndex: 'Archive Index',
    },
    drawer: {
      ariaLabel: (title) => `Cluster details: ${title}`,
      strainOf: (index, total) => `Series ${index} / ${total}`,
      closeAria: 'Close series inspector',
      sheets: 'Works',
      datedCount: (n) => `${n} dated`,
      peakYear: 'Peak Year',
      primarySurge: 'Primary surge',
      inYear: (year) => `In ${year}`,
      activeIndex: 'Active index',
      taxonomyDivergence: 'Taxonomy Divergence',
      archivePrefix: 'archive:',
      machinePrefix: 'machine:',
      strainPersistence: (start, end) => `Series Persistence (${start}–${end})`,
      selectYear: 'Select year',
      jumpToYearAria: (year, pct) => `Jump to ${year}, persistence ${pct} percent`,
      documentedPlates: (count) => `Documented Works (${count})`,
      selectToInspect: 'Select to inspect',
      noPlatesYet: 'No cataloged works in this series yet. Add artworks via Admin.',
      connectedStrains: 'Connected Visual Series',
      noConnectionsYet: 'No connected series linked yet.',
      sheetsCount: (n) => `${n} works`,
    },
    lightbox: {
      ariaLabel: (title) => (title ? `Archival work: ${title}` : 'Artwork viewer'),
      plateOf: (idx, total) => `Work ${idx} / ${total}`,
      prevAria: 'Previous work',
      nextAria: 'Next work',
      closeAria: 'Close artwork lightbox',
      undatedYear: (year) => `c. ${year} (undated)`,
      inscribedSlogan: 'Inscription / Title Variant (Original / Translation)',
      archivalNote: 'Curatorial Note',
      medium: 'Medium',
      dimensions: 'Dimensions',
      archivalReference: 'Repository / Source',
      rightsLabel: 'Rights / License',
      edtfLabel: 'EDTF Date',
      jsonLdLink: 'JSON-LD Record',
      originBacklinkLabel: 'Origin Asset Backlink',
      openOriginAsset: 'Open Original Source',
      strainCluster: 'Series Cluster',
    },
    indexModal: {
      ariaLabel: (siteTitle) => `${siteTitle} Archive Index`,
      title: (siteTitle) => `${siteTitle} — Catalog Index`,
      subtitle: (total, dated, undated, featured) =>
        `${total} cataloged works · ${dated} dated · ${undated} undated · ${featured} featured study plates`,
      closeAria: 'Close archive index',
      searchSr: 'Search cataloged artworks',
      searchPlaceholder: 'Search titles, artists, inscriptions, cities, catalog codes...',
      eraFilterAria: 'Filter by year span',
      allYears: 'All Years',
      clusterFilterSr: 'Filter by series cluster',
      allStrains: (count) => `All ${count} Series`,
      noMatches: 'No artworks match your current search criteria.',
      resetFilters: 'Reset Filters',
      inspectPlateAria: (title) => `Inspect work ${title}`,
      locateIn3d: 'Locate in 3D',
      openOriginAsset: 'Origin',
    },
    about: {
      ariaLabel: (siteTitle) => `About ${siteTitle}`,
      kicker: 'About · Archival Colophon',
      closeAria: 'Close about page',
      summaryCounts: (start, end, sheets, clusters) =>
        `Spanning ${start} to ${end}, this living collection maps ${sheets} cataloged works across ${clusters} thematic series in an interactive 3D spatial archive.`,
      section1Title: '01. Curatorial vs. Machine Taxonomy',
      section1Before: 'Each 3D cluster pairs two readings: human curatorial classification (',
      section1Between: ') against automated visual labeling (',
      section1After:
        '). Switching layout modes in the bottom dock morphs the constellation between archival lineage, computer-vision similarity, and chronological drift.',
      section2Title: '02. Provenance & Visual Lineage',
      metricClusters: 'Series Clusters',
      metricPlates: 'Study Plates',
      metricSheets: 'Cataloged Works',
      metricSpan: 'Time Span',
      section3Title: '03. Credits & Navigation',
      creatorLabel: 'Curator',
      buildLabel: 'Platform & Curation Engine',
      buildBody: (curatorName) =>
        `Curated by ${curatorName} on a reusable 3D artwork archive engine with SQLite persistence, custom image uploads, and portable JSON collections.`,
      navGuideLabel: 'Navigation Guide',
      navGuideBody: (start, end) =>
        `Drag to orbit · Scroll to zoom · Click any sphere to inspect works · Scrub years ${start}–${end} to track series activity · Press H to hide or show controls`,
      browseIndex: 'Browse Archive Index',
      return3d: 'Return to 3D Archive',
    },
    admin: {
      ariaLabel: 'Admin Archive & Curation Manager',
      title: 'Archive Admin',
      signedInSubtitle: (user) => `Signed in as ${user} · SQLite live catalog`,
      unclaimedSubtitle: 'First-run setup · Claim administrator credential',
      signInSubtitle: 'Sign in to manage artworks, series, and archive settings',
      signOut: 'Sign Out',
      closeAria: 'Close admin panel',
      checkingStatus: 'Checking admin status…',
      unclaimedIntroBefore:
        'No admin password is set yet. Choose your administrator username and password below to initialize and lock the archive manager in SQLite. You can also override this anytime via ',
      unclaimedIntroAfter: ' in server secrets.',
      envManagedNotice: 'Admin authentication is managed by server environment credentials.',
      username: 'Username',
      password: 'Password',
      passwordPlaceholderNew: 'Minimum 8 characters',
      passwordPlaceholderCurrent: 'Enter password',
      confirmPassword: 'Confirm Password',
      confirmPasswordPlaceholder: 'Re-enter password',
      passwordsMismatch: 'Passwords do not match.',
      authFailed: 'Authentication failed.',
      verifying: 'Verifying…',
      createCredentialBtn: 'Create Admin Credential',
      signInBtn: 'Sign In',
      claimedMessage: (user) => `Admin account "${user}" claimed and signed in.`,
      signedInMessage: (user) => `Signed in as ${user}.`,
      sectionsAria: 'Admin sections',
      platesTab: (count) => `Artworks (${count})`,
      clustersTab: (count) => `Series (${count})`,
      settingsTab: 'Settings & Collection',
      newPlate: 'New Artwork',
      newCluster: 'New Series',
      addPlateHeading: 'Add Artwork to Archive',
      editPlateHeading: (code) => `Edit Artwork · ${code}`,
      addClusterHeading: 'Create New Visual Series',
      editClusterHeading: (label) => `Edit Series · ${label}`,
      cancel: 'Cancel',
      catalogCode: 'Catalog Code',
      strainCluster: 'Series Cluster',
      plateTitle: 'Title',
      plateTitlePlaceholder: 'e.g. Untitled Study No. 4 — Ink on Rag Paper',
      sloganId: 'Subtitle / Primary Inscription',
      sloganEn: 'English Gloss / Translation',
      year: 'Year (optional)',
      yearPlaceholder: 'e.g. 1945 or leave blank',
      monthLabel: 'Month (optional)',
      monthUnspecified: '— Unspecified —',
      yearMonthOptionalHint: 'Year, month, or both are optional.',
      openCalendarPicker: 'Calendar',
      closeCalendarPicker: 'Hide',
      calendarPickerTitle: 'Publish Date Calendar Picker (Year / Month)',
      clearYear: 'Clear Year',
      clearMonth: 'Clear Month',
      prevYear: 'Previous year',
      nextYear: 'Next year',
      datedSheet: 'Dated work',
      cityOrigin: 'City / Origin',
      collectiveCreator: 'Artist / Collective',
      medium: 'Medium',
      dimensions: 'Dimensions',
      repositoryRef: 'Repository / Collection Source',
      rightsPresetLabel: 'Rights / License Preset',
      rightsCustomOption: 'Custom Rights URI…',
      rightsUriLabel: 'Rights Statement URI (dcterms:rights)',
      rightsUriPlaceholder: 'https://creativecommons.org/publicdomain/mark/1.0/',
      verifyRightsLink: 'Verify',
      edtfPreviewLabel: 'EDTF:',
      sourceUrlLabel: 'Origin Asset URL / Weblink (optional)',
      sourceUrlPlaceholder: 'https://digitalcollections.universiteitleiden.nl/view/item/...',
      sourceUrlHint: 'Backlink to original institutional record or source page (https:// or http://).',
      openOriginAsset: 'Origin',
      artworkMediaHeading: 'Artwork Image (Upload or External URL)',
      uploadImageBtn: 'Upload Image File',
      uploadingImage: 'Uploading…',
      uploadReadyHint: 'Supports AVIF, WebP, PNG, JPEG, GIF up to 5 MB. Stored locally in data/uploads/.',
      uploadedGalleryLabel: 'Previously Uploaded Files',
      uploadedNoneOption: 'Select from uploaded images…',
      customImageUrlLabel: 'Active Image URL or Path',
      customImageUrlPlaceholder: '/uploads/my-art.webp or https://example.com/art.jpg',
      clearImageBtn: 'Clear Image',
      imagePreviewLabel: 'Live Artwork Preview',
      uploadSuccessMsg: (filename) => `Uploaded "${filename}" and attached to this artwork.`,
      uploadError: 'Could not upload artwork image.',
      avifPreset: 'Starter Showcase Scan (optional)',
      avifNoneOption: 'None (Catalog reference only)',
      woodcutMotif: 'Archival Tag Motif',
      accentInk: 'Accent Ink',
      archivalNoteContext: 'Curatorial Note / Context',
      saving: 'Saving…',
      savePlateSqlite: 'Save Artwork to SQLite',
      updatePlate: 'Update Artwork',
      addedPlateMsg: (code) => `Added artwork ${code} to SQLite archive.`,
      updatedPlateMsg: (code) => `Updated artwork ${code}.`,
      savePlateErr: 'Could not save artwork.',
      deletedPlateMsg: 'Artwork deleted from SQLite archive.',
      deletedUploadMsg: (filename) => `Removed uploaded file "${filename}".`,
      deletePlateErr: 'Could not delete artwork.',
      updatedClusterMsg: (label) => `Updated series "${label}".`,
      createdClusterMsg: (label) => `Created new 3D series "${label}".`,
      deletedClusterMsg: (label) => `Deleted series "${label}" and its artworks.`,
      updateClusterErr: 'Could not save series.',
      deleteClusterBtn: 'Delete Series',
      confirmDeleteClusterBtn: 'Confirm Delete Series',
      filterPlatesSr: 'Filter artworks',
      filterPlatesPlaceholder: 'Filter artworks by code, title, artist, or inscription…',
      filterClusterSr: 'Filter artworks by series',
      allStrains: (count) => `All ${count} Series`,
      edit: 'Edit',
      confirm: 'Confirm',
      deleteAria: (title) => `Delete ${title}`,
      sheetsCount: (n) => `${n} works`,
      archiveLabelHud: 'Archive Label (3D HUD)',
      machineLabelHud: 'Machine Vision Label (3D HUD)',
      fullArchivalTitle: 'Full Series Title',
      originCityRegion: 'Origin City / Region',
      peakYear: 'Peak Year',
      clusterWorkCount: 'Cataloged Works Count',
      clusterScale: '3D Sphere Scale (1.0–2.4)',
      clusterConnections: 'Connected Visual Series',
      strainSummary: 'Series Summary',
      taxonomyDivergenceNote: 'Taxonomy Divergence Note (Curator vs. Machine)',
      updating: 'Saving…',
      createClusterBtn: 'Create 3D Series',
      saveStrainMetadata: 'Save Series Changes',
      emptyClustersHint: 'Create your first series before adding individual artworks.',
      archiveIdentityHeading: 'Archive Identity & Curatorial Copy',
      siteTitleLabel: 'Archive Brand Title',
      curatorNameLabel: 'Curator / Owner Name',
      subtitleEnLabel: 'Subtitle (English)',
      subtitleIdLabel: 'Subtitle (Indonesian)',
      sourceCreditEnLabel: 'Footer Attribution (English)',
      sourceCreditIdLabel: 'Footer Attribution (Indonesian)',
      aboutLeadEnLabel: 'About Lead Paragraph (English)',
      aboutLeadIdLabel: 'About Lead Paragraph (Indonesian)',
      aboutBodyEnLabel: 'About Provenance / Collection Body (English)',
      aboutBodyIdLabel: 'About Provenance / Collection Body (Indonesian)',
      timelineSpanHeading: 'Timeline Span & Milestones',
      spanStartLabel: 'Start Year',
      spanEndLabel: 'End Year',
      defaultYearLabel: 'Initial Focus Year',
      milestonesHeading: 'Timeline Milestones',
      addMilestoneBtn: 'Add Milestone',
      removeMilestoneBtn: 'Remove',
      milestoneYear: 'Year',
      milestoneLabelEn: 'Milestone Label (EN)',
      milestoneLabelId: 'Milestone Label (ID)',
      milestoneContextEn: 'Historical Context (EN)',
      milestoneContextId: 'Historical Context (ID)',
      saveSettingsBtn: 'Save Archive Settings',
      savedSettingsMsg: 'Archive branding, timeline, and settings saved.',
      saveSettingsErr: 'Could not save archive settings.',
      collectionToolsHeading: 'Collection Portability & Starter Templates',
      exportArchiveBtn: 'Export JSON',
      importArchiveBtn: 'Import JSON',
      exportOkfBtn: 'Export OKF v0.3 (.zip)',
      importOkfBtn: 'Import OKF v0.3 (.zip / .md)',
      exportDublinCoreBtn: 'Export Dublin Core (JSON-LD)',
      exportDublinCoreXmlBtn: 'Dublin Core (RDF/XML)',
      dublinCoreExportErrorMsg: 'Could not export Dublin Core / Schema.org metadata.',
      okfBundleHint:
        'Open Knowledge Format v0.3 exports an asset-complete Markdown + YAML knowledge base (index.md, log.md, series/*.md, artworks/*.md, assets/index.md, and bundled image files in assets/), alongside Dublin Core + Schema.org JSON-LD / RDF-XML exports for GLAM catalogs.',
      okfExportErrorMsg: 'Could not export OKF v0.3 bundle.',
      okfImportSuccessMsg: (clustersCount, platesCount) =>
        `Imported OKF v0.3 bundle (${clustersCount} series, ${platesCount} artworks).`,
      okfImportErrorMsg: 'Invalid OKF v0.3 bundle (.zip or Markdown files).',
      importSuccessMsg: (clustersCount, platesCount) =>
        `Imported collection (${clustersCount} series, ${platesCount} artworks).`,
      importErrorMsg: 'Invalid archive JSON file.',
      blankStarterHeading: 'Start a Clean Custom Artwork Archive',
      blankStarterDesc:
        'Replaces the showcase dataset with a single clean starter series so you can upload and curate any painting, photography, design, or sculptural collection from scratch.',
      blankStarterTitlePlaceholder: 'New Archive Title (e.g. Studio Monograph 2026)',
      blankStarterBtn: 'Start Blank Archive',
      confirmBlankStarter: 'Confirm Blank Reset',
      resetShowcaseBtn: 'Restore 1945 Showcase',
      confirmResetShowcase: 'Confirm Restore Showcase',
      blankStarterDoneMsg: 'Initialized clean blank starter archive.',
      resetShowcaseDoneMsg: 'Restored default SPORA 45 (1945 Independence) showcase archive.',
      collectionStats: (clustersCount, platesCount, spanStart, spanEnd) =>
        `${clustersCount} clusters · ${platesCount} works · ${spanStart}–${spanEnd}`,
      motifs: {
        barricade: 'Barricade',
        wayang: 'Wayang Shadow Puppet',
        fist: 'Raised Fist',
        dome: 'Civic Dome',
        candle: 'Vigil Candle',
        banner: 'Proclamation Banner',
        stencil: 'Wall Stencil',
        rice: 'Rice Harvest Sheaf',
        megaphone: 'Street Megaphone',
        type: 'Letterpress Type',
        puppet: 'Satire Figure',
        umbrella: 'State Umbrella',
      },
      inks: {
        crimson: 'Crimson Red',
        vermilion: 'Vermilion Ink',
        ochre: 'Archival Ochre',
        charcoal: 'Charcoal Black',
      },
      emptyDefaults: {
        collective: 'Studio Collective',
        medium: 'Mixed media archival work',
        repositorySuffix: 'Collection',
        clusterOriginCity: 'Studio Archive',
        previewTitle: 'Artwork Preview',
        previewSlogan: 'STUDY PREVIEW',
        previewDesc: 'Preview',
        milestoneLabel: (year) => `${year} Milestone`,
        milestoneContext: 'Key exhibition or historical turning point.',
        blankArchiveTitle: 'Curated Artwork Archive',
      },
    },
    calendar: {
      ariaLabel: (siteTitle) => `${siteTitle} Publication Calendar`,
      title: (siteTitle) => `${siteTitle} — Archive Calendar`,
      subtitle: (fullDated, partialOrUndated) =>
        `${fullDated} month-dated works · ${partialOrUndated} year-only, month-only, or undated works`,
      closeAria: 'Close publication calendar',
      searchSr: 'Filter calendar works',
      searchPlaceholder: 'Filter artworks by title, artist, city, or catalog code…',
      clusterFilterSr: 'Filter calendar by series',
      allSeries: (count) => `All ${count} Series`,
      allYears: 'All Years',
      yearCol: 'Year',
      specialShelfLabel: 'Partial / Undated',
      yearOnlyCol: 'Year only',
      monthOnlyRow: 'Month only (no year)',
      undatedRow: 'Undated (no month/year)',
      cellAria: (label, count) => `${label}: ${count} artworks`,
      selectedOutput: (label, count) => `${label} — ${count} works shown`,
      worksCount: (count) => `${count} ${count === 1 ? 'work' : 'works'}`,
      emptySelection: 'No artworks match the selected month, year, or filter.',
      resetFilters: 'Show All Periods',
      locateIn3d: 'Locate in 3D',
      openInGraph: 'View in Graph',
      openOriginAsset: 'Origin',
    },
    graph: {
      ariaLabel: (siteTitle) => `${siteTitle} Knowledge Graph`,
      title: (siteTitle) => `${siteTitle} — Knowledge Graph`,
      subtitle: (nodes, edges) =>
        `${nodes} interconnected nodes · ${edges} relationships across series, works, creators, places & dates`,
      closeAria: 'Close knowledge graph',
      searchSr: 'Search nodes in knowledge graph',
      searchPlaceholder: 'Jump to series, artwork, artist, city, or date…',
      layersLabel: 'Graph Layers',
      layerFilaments: 'Series Links',
      layerArtworks: 'Artworks',
      layerCollectives: 'Artists / Collectives',
      layerCities: 'Cities',
      layerDates: 'Dates',
      zoomInAria: 'Zoom in graph',
      zoomOutAria: 'Zoom out graph',
      resetView: 'Fit View',
      relayout: 'Re-balance',
      clearFocus: 'Clear Focus',
      nodeTypes: {
        cluster: 'Series Cluster',
        plate: 'Artwork',
        collective: 'Artist / Collective',
        city: 'City / Origin',
        date: 'Publish Period',
      },
      edgeLabels: {
        filament: 'Linked Series',
        belongsTo: 'In Series',
        createdBy: 'Creator',
        locatedIn: 'Origin',
        publishedIn: 'Published',
      },
      inspectorHint:
        'Click any node to spotlight its connected neighborhood across series, creators, origins, and dates. Drag nodes to rearrange or use mouse wheel to zoom.',
      connectionsCount: (count) => `${count} direct connections`,
      connectedNodesHeading: 'Connected Nodes',
      inspectArtwork: 'Inspect Artwork',
      openOriginAsset: 'Open Origin Link',
      focusIn3d: 'Focus in 3D Scene',
      viewInCalendar: 'View in Calendar',
    },
  },
  id: {
    pageTitle: 'SPORA 45 — Arsip Karya Seni 3D Terkurasi',
    languageSwitchAria: 'Ganti bahasa aplikasi',
    header: {
      clustersSubtitle: (count, subtitleText) => `${count} klaster · ${subtitleText}`,
      sheetsSummary: (total, dated, undated) =>
        `${total} karya · ${dated} bertanggal · ${undated} tanpa tanggal`,
      liveAnnounce: (modeLabel, year, clusterTitle) =>
        `Mode tata letak: ${modeLabel}. Tahun aktif: ${year}.${
          clusterTitle ? ` Memeriksa ${clusterTitle}.` : ''
        }`,
    },
    viewport: {
      clusterLabelsAria: 'Label spasial klaster',
      canvasAria: 'Tampilan arsip 3D interaktif dari klaster karya',
      machinePrefix: 'mesin:',
      archivePrefix: 'arsip:',
      contextLostTitle: 'Viewport WebGL Dijeda',
      contextLostBody:
        'Konteks grafis terputus. Muat ulang tampilan atau telusuri langsung karya terkatalog melalui Indeks Arsip di bawah.',
      clickTileHint: 'Klik ubin untuk periksa karya',
      undatedShort: 'Tanpa tanggal',
    },
    dock: {
      regionAria: 'Kontrol viewport arsip',
      toggleControlsTitle: 'Sembunyikan/tampilkan kontrol (H)',
      showControls: 'Tampilkan Kontrol',
      hideControls: 'Sembunyikan Kontrol',
      taxonomy: 'Taksonomi',
      layoutModeAria: 'Mode tata letak klaster',
      layouts: {
        archive: 'Arsip',
        machine: 'Mesin',
        timeline: 'Linimasa',
      },
      renderStyleLabel: 'Gaya',
      renderStyleAria: 'Gaya visualisasi klaster 3D',
      moreViews: 'Lainnya',
      renderStyles: {
        spatial: 'Bola',
        particles: 'Partikel',
        filaments: 'Filamen',
        slogans: 'Slogan',
        constellation: 'Konstelasi',
        rubix: 'Rubix',
      },
      pauseTimelineAria: 'Jeda putaran linimasa',
      playTimelineAria: 'Putar linimasa',
      persistenceYearAria: 'Tahun persistensi seri',
      rubixScramble: 'Acak',
      rubixSolve: 'Selesaikan',
      rubixActionTitle: 'Acak atau selesaikan semua kubus Rubix',
      actionsAria: 'Kontrol aksi dock',
      toggleLabelsTitle: 'Tampilkan/sembunyikan anotasi taksonomi 3D',
      labels: 'Label',
      resetTitle: 'Atur ulang sudut kamera',
      reset: 'Atur Ulang',
      aboutTitle: (siteTitle) => `Tentang ${siteTitle}`,
      about: 'Tentang',
      calendarTitle: 'Kalender Publikasi (Matriks Tahun & Bulan)',
      calendar: 'Kalender',
      graphTitle: 'Graf Pengetahuan Keterhubungan Node',
      graph: 'Graf',
      adminTitle: 'Pengelola Arsip & Kurasi Admin',
      admin: 'Admin',
      archiveIndex: 'Indeks Arsip',
    },
    drawer: {
      ariaLabel: (title) => `Detail klaster: ${title}`,
      strainOf: (index, total) => `Seri ${index} / ${total}`,
      closeAria: 'Tutup inspektor seri',
      sheets: 'Karya',
      datedCount: (n) => `${n} bertanggal`,
      peakYear: 'Tahun Puncak',
      primarySurge: 'Lonjakan utama',
      inYear: (year) => `Pada ${year}`,
      activeIndex: 'Indeks aktif',
      taxonomyDivergence: 'Divergensi Taksonomi',
      archivePrefix: 'arsip:',
      machinePrefix: 'mesin:',
      strainPersistence: (start, end) => `Persistensi Seri (${start}–${end})`,
      selectYear: 'Pilih tahun',
      jumpToYearAria: (year, pct) => `Lompat ke ${year}, persistensi ${pct} persen`,
      documentedPlates: (count) => `Karya Terdokumentasi (${count})`,
      selectToInspect: 'Pilih untuk periksa',
      noPlatesYet: 'Belum ada karya terkatalog di seri ini. Tambahkan melalui Admin.',
      connectedStrains: 'Seri Visual Terhubung',
      noConnectionsYet: 'Belum ada seri terhubung.',
      sheetsCount: (n) => `${n} karya`,
    },
    lightbox: {
      ariaLabel: (title) => (title ? `Karya arsip: ${title}` : 'Penampil karya'),
      plateOf: (idx, total) => `Karya ${idx} / ${total}`,
      prevAria: 'Karya sebelumnya',
      nextAria: 'Karya berikutnya',
      closeAria: 'Tutup penampil karya',
      undatedYear: (year) => `sek. ${year} (tanpa tanggal)`,
      inscribedSlogan: 'Inskripsi / Varian Judul (Asli / Terjemahan)',
      archivalNote: 'Catatan Kuratorial',
      medium: 'Medium',
      dimensions: 'Dimensi',
      archivalReference: 'Repositori / Sumber',
      rightsLabel: 'Hak Cipta / Lisensi',
      edtfLabel: 'Tanggal EDTF',
      jsonLdLink: 'Rekord JSON-LD',
      originBacklinkLabel: 'Tautan Balik Aset Asal',
      openOriginAsset: 'Buka Sumber Asli',
      strainCluster: 'Klaster Seri',
    },
    indexModal: {
      ariaLabel: (siteTitle) => `Indeks Arsip ${siteTitle}`,
      title: (siteTitle) => `${siteTitle} — Indeks Katalog`,
      subtitle: (total, dated, undated, featured) =>
        `${total} karya terkatalog · ${dated} bertanggal · ${undated} tanpa tanggal · ${featured} pelat kajian pilihan`,
      closeAria: 'Tutup indeks arsip',
      searchSr: 'Cari karya arsip',
      searchPlaceholder: 'Cari judul, seniman, inskripsi, kota, atau kode katalog...',
      eraFilterAria: 'Saring menurut rentang tahun',
      allYears: 'Semua Tahun',
      clusterFilterSr: 'Saring menurut klaster seri',
      allStrains: (count) => `Semua ${count} Seri`,
      noMatches: 'Tidak ada karya yang cocok dengan kriteria pencarian Anda.',
      resetFilters: 'Atur Ulang Filter',
      inspectPlateAria: (title) => `Periksa karya ${title}`,
      locateIn3d: 'Temukan di 3D',
      openOriginAsset: 'Asal',
    },
    about: {
      ariaLabel: (siteTitle) => `Tentang ${siteTitle}`,
      kicker: 'Tentang · Kolofon Arsip',
      closeAria: 'Tutup halaman tentang',
      summaryCounts: (start, end, sheets, clusters) =>
        `Membentang dari ${start} hingga ${end}, koleksi ini memetakan ${sheets} karya terkatalog ke dalam ${clusters} seri tematik pada arsip spasial 3D interaktif.`,
      section1Title: '01. Taksonomi Kuratorial vs. Mesin',
      section1Before: 'Setiap klaster 3D memasangkan dua pembacaan: klasifikasi kurator manusia (',
      section1Between: ') berhadapan dengan pelabelan visual otomatis (',
      section1After:
        '). Mengganti mode tata letak di bilah bawah mengubah bentuk konstelasi antara silsilah arsip, kemiripan visi komputer, dan pergeseran kronologis.',
      section2Title: '02. Provenansi & Silsilah Visual',
      metricClusters: 'Klaster Seri',
      metricPlates: 'Pelat Kajian',
      metricSheets: 'Karya Terkatalog',
      metricSpan: 'Rentang Waktu',
      section3Title: '03. Kredit & Panduan',
      creatorLabel: 'Kurator',
      buildLabel: 'Platform & Mesin Kurasi',
      buildBody: (curatorName) =>
        `Dikurasi oleh ${curatorName} pada mesin arsip karya seni 3D serbaguna dengan penyimpanan SQLite, unggah gambar langsung, dan koleksi JSON portabel.`,
      navGuideLabel: 'Panduan Navigasi',
      navGuideBody: (start, end) =>
        `Seret untuk mengorbit · Gulir untuk memperbesar · Klik bola mana saja untuk memeriksa karya · Geser tahun ${start}–${end} untuk melacak aktivitas seri · Tekan H untuk menyembunyikan atau menampilkan kontrol`,
      browseIndex: 'Jelajahi Indeks Arsip',
      return3d: 'Kembali ke Arsip 3D',
    },
    admin: {
      ariaLabel: 'Pengelola Arsip & Kurasi Admin',
      title: 'Admin Arsip',
      signedInSubtitle: (user) => `Masuk sebagai ${user} · Katalog SQLite langsung`,
      unclaimedSubtitle: 'Pengaturan awal · Klaim kredensial administrator',
      signInSubtitle: 'Masuk untuk mengelola karya seni, seri, dan pengaturan arsip',
      signOut: 'Keluar',
      closeAria: 'Tutup panel admin',
      checkingStatus: 'Memeriksa status admin…',
      unclaimedIntroBefore:
        'Belum ada kata sandi admin yang ditetapkan. Pilih nama pengguna dan kata sandi administrator di bawah untuk menginisialisasi dan mengunci pengelola arsip di SQLite. Anda juga dapat menimpanya kapan saja melalui ',
      unclaimedIntroAfter: ' di rahasia server.',
      envManagedNotice:
        'Autentikasi admin dikelola melalui kredensial variabel lingkungan server.',
      username: 'Nama Pengguna',
      password: 'Kata Sandi',
      passwordPlaceholderNew: 'Minimal 8 karakter',
      passwordPlaceholderCurrent: 'Masukkan kata sandi',
      confirmPassword: 'Konfirmasi Kata Sandi',
      confirmPasswordPlaceholder: 'Masukkan ulang kata sandi',
      passwordsMismatch: 'Kata sandi tidak cocok.',
      authFailed: 'Autentikasi gagal.',
      verifying: 'Memverifikasi…',
      createCredentialBtn: 'Buat Kredensial Admin',
      signInBtn: 'Masuk',
      claimedMessage: (user) => `Akun admin "${user}" berhasil diklaim dan masuk.`,
      signedInMessage: (user) => `Berhasil masuk sebagai ${user}.`,
      sectionsAria: 'Bagian admin',
      platesTab: (count) => `Karya Seni (${count})`,
      clustersTab: (count) => `Seri (${count})`,
      settingsTab: 'Pengaturan & Koleksi',
      newPlate: 'Karya Baru',
      newCluster: 'Seri Baru',
      addPlateHeading: 'Tambah Karya ke Arsip',
      editPlateHeading: (code) => `Sunting Karya · ${code}`,
      addClusterHeading: 'Buat Seri Visual Baru',
      editClusterHeading: (label) => `Sunting Seri · ${label}`,
      cancel: 'Batal',
      catalogCode: 'Kode Katalog',
      strainCluster: 'Klaster Seri',
      plateTitle: 'Judul Karya',
      plateTitlePlaceholder: 'mis. Studi Tanpa Judul No. 4 — Tinta di atas Kertas',
      sloganId: 'Subjudul / Inskripsi Utama',
      sloganEn: 'Terjemahan / Keterangan Tambahan',
      year: 'Tahun (opsional)',
      yearPlaceholder: 'mis. 1945 atau kosongkan',
      monthLabel: 'Bulan (opsional)',
      monthUnspecified: '— Tidak ditentukan —',
      yearMonthOptionalHint: 'Tahun, bulan, atau keduanya boleh dikosongkan.',
      openCalendarPicker: 'Kalender',
      closeCalendarPicker: 'Tutup',
      calendarPickerTitle: 'Pemilih Kalender Terbit (Tahun / Bulan)',
      clearYear: 'Hapus Tahun',
      clearMonth: 'Hapus Bulan',
      prevYear: 'Tahun sebelumnya',
      nextYear: 'Tahun berikutnya',
      datedSheet: 'Karya bertanggal',
      cityOrigin: 'Kota / Asal',
      collectiveCreator: 'Seniman / Kolektif',
      medium: 'Medium',
      dimensions: 'Dimensi',
      repositoryRef: 'Repositori / Sumber Koleksi',
      rightsPresetLabel: 'Preset Hak Cipta / Lisensi',
      rightsCustomOption: 'URI Hak Khusus…',
      rightsUriLabel: 'URI Pernyataan Hak (dcterms:rights)',
      rightsUriPlaceholder: 'https://creativecommons.org/publicdomain/mark/1.0/',
      verifyRightsLink: 'Periksa',
      edtfPreviewLabel: 'EDTF:',
      sourceUrlLabel: 'URL / Tautan Web Aset Asal (opsional)',
      sourceUrlPlaceholder: 'https://digitalcollections.universiteitleiden.nl/view/item/...',
      sourceUrlHint: 'Tautan balik ke halaman institusi asal atau sumber katalog (https:// atau http://).',
      openOriginAsset: 'Asal',
      artworkMediaHeading: 'Gambar Karya (Unggah atau URL Eksternal)',
      uploadImageBtn: 'Unggah Berkas Gambar',
      uploadingImage: 'Mengunggah…',
      uploadReadyHint: 'Mendukung AVIF, WebP, PNG, JPEG, GIF hingga 5 MB. Disimpan lokal di data/uploads/.',
      uploadedGalleryLabel: 'Berkas yang Pernah Diunggah',
      uploadedNoneOption: 'Pilih dari gambar terunggah…',
      customImageUrlLabel: 'URL atau Jalur Gambar Aktif',
      customImageUrlPlaceholder: '/uploads/karya-saya.webp atau https://contoh.com/karya.jpg',
      clearImageBtn: 'Hapus Gambar',
      imagePreviewLabel: 'Pratinjau Karya Langsung',
      uploadSuccessMsg: (filename) => `"${filename}" berhasil diunggah dan ditautkan ke karya ini.`,
      uploadError: 'Gagal mengunggah gambar karya.',
      avifPreset: 'Preset Pindaian Bawaan (opsional)',
      avifNoneOption: 'Tidak ada (Referensi katalog saja)',
      woodcutMotif: 'Tag Motif Arsip',
      accentInk: 'Tinta Aksen',
      archivalNoteContext: 'Catatan Kuratorial / Konteks',
      saving: 'Menyimpan…',
      savePlateSqlite: 'Simpan Karya ke SQLite',
      updatePlate: 'Perbarui Karya',
      addedPlateMsg: (code) => `Karya ${code} ditambahkan ke arsip SQLite.`,
      updatedPlateMsg: (code) => `Karya ${code} diperbarui.`,
      savePlateErr: 'Gagal menyimpan karya.',
      deletedPlateMsg: 'Karya dihapus dari arsip SQLite.',
      deletedUploadMsg: (filename) => `Berkas unggahan "${filename}" dihapus.`,
      deletePlateErr: 'Gagal menghapus karya.',
      updatedClusterMsg: (label) => `Seri "${label}" diperbarui.`,
      createdClusterMsg: (label) => `Seri 3D baru "${label}" dibuat.`,
      deletedClusterMsg: (label) => `Seri "${label}" dan seluruh karyanya dihapus.`,
      updateClusterErr: 'Gagal menyimpan seri.',
      deleteClusterBtn: 'Hapus Seri',
      confirmDeleteClusterBtn: 'Konfirmasi Hapus Seri',
      filterPlatesSr: 'Saring karya',
      filterPlatesPlaceholder: 'Saring karya menurut kode, judul, seniman, atau inskripsi…',
      filterClusterSr: 'Saring karya menurut seri',
      allStrains: (count) => `Semua ${count} Seri`,
      edit: 'Sunting',
      confirm: 'Konfirmasi',
      deleteAria: (title) => `Hapus ${title}`,
      sheetsCount: (n) => `${n} karya`,
      archiveLabelHud: 'Label Arsip (HUD 3D)',
      machineLabelHud: 'Label Visi Mesin (HUD 3D)',
      fullArchivalTitle: 'Judul Lengkap Seri',
      originCityRegion: 'Kota / Wilayah Asal',
      peakYear: 'Tahun Puncak',
      clusterWorkCount: 'Jumlah Karya Terkatalog',
      clusterScale: 'Skala Bola 3D (1.0–2.4)',
      clusterConnections: 'Seri Visual Terhubung',
      strainSummary: 'Ringkasan Seri',
      taxonomyDivergenceNote: 'Catatan Divergensi Taksonomi (Kurator vs. Mesin)',
      updating: 'Menyimpan…',
      createClusterBtn: 'Buat Seri 3D',
      saveStrainMetadata: 'Simpan Perubahan Seri',
      emptyClustersHint: 'Buat seri pertama Anda terlebih dahulu sebelum menambahkan karya.',
      archiveIdentityHeading: 'Identitas Arsip & Naskah Kuratorial',
      siteTitleLabel: 'Nama Merek Arsip',
      curatorNameLabel: 'Nama Kurator / Pemilik',
      subtitleEnLabel: 'Subjudul (Inggris)',
      subtitleIdLabel: 'Subjudul (Indonesia)',
      sourceCreditEnLabel: 'Atribusi Footer (Inggris)',
      sourceCreditIdLabel: 'Atribusi Footer (Indonesia)',
      aboutLeadEnLabel: 'Paragraf Pembuka Tentang (Inggris)',
      aboutLeadIdLabel: 'Paragraf Pembuka Tentang (Indonesia)',
      aboutBodyEnLabel: 'Penjelasan Provenansi / Koleksi (Inggris)',
      aboutBodyIdLabel: 'Penjelasan Provenansi / Koleksi (Indonesia)',
      timelineSpanHeading: 'Rentang Linimasa & Tonggak Sejarah',
      spanStartLabel: 'Tahun Awal',
      spanEndLabel: 'Tahun Akhir',
      defaultYearLabel: 'Tahun Fokus Awal',
      milestonesHeading: 'Tonggak Tahun Linimasa',
      addMilestoneBtn: 'Tambah Tonggak',
      removeMilestoneBtn: 'Hapus',
      milestoneYear: 'Tahun',
      milestoneLabelEn: 'Label Tonggak (EN)',
      milestoneLabelId: 'Label Tonggak (ID)',
      milestoneContextEn: 'Konteks Sejarah (EN)',
      milestoneContextId: 'Konteks Sejarah (ID)',
      saveSettingsBtn: 'Simpan Pengaturan Arsip',
      savedSettingsMsg: 'Identitas, linimasa, dan pengaturan arsip tersimpan.',
      saveSettingsErr: 'Gagal menyimpan pengaturan arsip.',
      collectionToolsHeading: 'Portabilitas Koleksi & Templat Awal',
      exportArchiveBtn: 'Ekspor JSON',
      importArchiveBtn: 'Impor JSON',
      exportOkfBtn: 'Ekspor OKF v0.3 (.zip)',
      importOkfBtn: 'Impor OKF v0.3 (.zip / .md)',
      exportDublinCoreBtn: 'Ekspor Dublin Core (JSON-LD)',
      exportDublinCoreXmlBtn: 'Dublin Core (RDF/XML)',
      dublinCoreExportErrorMsg: 'Gagal mengekspor metadata Dublin Core / Schema.org.',
      okfBundleHint:
        'Open Knowledge Format v0.3 mengekspor basis pengetahuan Markdown + YAML lengkap beserta aset gambar (index.md, log.md, series/*.md, artworks/*.md, assets/index.md, dan berkas gambar di assets/), berdampingan dengan ekspor Dublin Core + Schema.org JSON-LD / RDF-XML untuk katalog GLAM.',
      okfExportErrorMsg: 'Gagal mengekspor bundel OKF v0.3.',
      okfImportSuccessMsg: (clustersCount, platesCount) =>
        `Bundel OKF v0.3 diimpor (${clustersCount} seri, ${platesCount} karya).`,
      okfImportErrorMsg: 'Bundel OKF v0.3 tidak valid (.zip atau berkas Markdown).',
      importSuccessMsg: (clustersCount, platesCount) =>
        `Koleksi diimpor (${clustersCount} seri, ${platesCount} karya).`,
      importErrorMsg: 'Berkas JSON koleksi tidak valid.',
      blankStarterHeading: 'Mulai Arsip Karya Baru yang Kosong',
      blankStarterDesc:
        'Mengganti data pameran bawaan dengan satu seri awal bersih agar Anda dapat mengunggah dan mengkurasi koleksi lukisan, fotografi, desain, atau patung apa pun dari awal.',
      blankStarterTitlePlaceholder: 'Judul Arsip Baru (mis. Monografi Studio 2026)',
      blankStarterBtn: 'Mulai Arsip Kosong',
      confirmBlankStarter: 'Konfirmasi Reset Kosong',
      resetShowcaseBtn: 'Pulihkan Pameran 1945',
      confirmResetShowcase: 'Konfirmasi Pulihkan Pameran',
      blankStarterDoneMsg: 'Arsip awal kosong yang bersih berhasil diinisialisasi.',
      resetShowcaseDoneMsg: 'Arsip pameran bawaan SPORA 45 (Era Kemerdekaan 1945) berhasil dipulihkan.',
      collectionStats: (clustersCount, platesCount, spanStart, spanEnd) =>
        `${clustersCount} klaster · ${platesCount} karya · ${spanStart}–${spanEnd}`,
      motifs: {
        barricade: 'Barikade',
        wayang: 'Wayang Kulit',
        fist: 'Kepalan Tangan',
        dome: 'Kubah Sipil',
        candle: 'Lilin Tirakatan',
        banner: 'Spanduk Proklamasi',
        stencil: 'Stensil Dinding',
        rice: 'Ikatan Padi',
        megaphone: 'Pengeras Suara',
        type: 'Huruf Cetak Timah',
        puppet: 'Figur Satire',
        umbrella: 'Payung Kebesaran',
      },
      inks: {
        crimson: 'Merah Marun',
        vermilion: 'Tinta Merah Terang',
        ochre: 'Oker Arsip',
        charcoal: 'Hitam Arang',
      },
      emptyDefaults: {
        collective: 'Kolektif Studio',
        medium: 'Karya arsip media campuran',
        repositorySuffix: 'Koleksi',
        clusterOriginCity: 'Arsip Studio',
        previewTitle: 'Pratinjau Karya',
        previewSlogan: 'PRATINJAU KAJIAN',
        previewDesc: 'Pratinjau',
        milestoneLabel: (year) => `Tonggak ${year}`,
        milestoneContext: 'Pameran penting atau titik balik sejarah.',
        blankArchiveTitle: 'Arsip Karya Terkurasi',
      },
    },
    calendar: {
      ariaLabel: (siteTitle) => `Kalender Publikasi ${siteTitle}`,
      title: (siteTitle) => `${siteTitle} — Kalender Arsip`,
      subtitle: (fullDated, partialOrUndated) =>
        `${fullDated} karya bertanggal bulan · ${partialOrUndated} karya tahun-saja, bulan-saja, atau tanpa tanggal`,
      closeAria: 'Tutup kalender publikasi',
      searchSr: 'Saring karya di kalender',
      searchPlaceholder: 'Saring karya menurut judul, seniman, kota, atau kode katalog…',
      clusterFilterSr: 'Saring kalender menurut seri',
      allSeries: (count) => `Semua ${count} Seri`,
      allYears: 'Semua Tahun',
      yearCol: 'Tahun',
      specialShelfLabel: 'Parsial / Tanpa Tanggal',
      yearOnlyCol: 'Tahun saja',
      monthOnlyRow: 'Bulan saja (tanpa tahun)',
      undatedRow: 'Tanpa tanggal',
      cellAria: (label, count) => `${label}: ${count} karya`,
      selectedOutput: (label, count) => `${label} — ${count} karya ditampilkan`,
      worksCount: (count) => `${count} karya`,
      emptySelection: 'Tidak ada karya yang cocok dengan bulan, tahun, atau filter terpilih.',
      resetFilters: 'Tampilkan Semua Periode',
      locateIn3d: 'Temukan di 3D',
      openInGraph: 'Lihat di Graf',
      openOriginAsset: 'Asal',
    },
    graph: {
      ariaLabel: (siteTitle) => `Graf Pengetahuan ${siteTitle}`,
      title: (siteTitle) => `${siteTitle} — Graf Pengetahuan`,
      subtitle: (nodes, edges) =>
        `${nodes} node saling terhubung · ${edges} relasi lintas seri, karya, kreator, lokasi & tanggal`,
      closeAria: 'Tutup graf pengetahuan',
      searchSr: 'Cari node di graf pengetahuan',
      searchPlaceholder: 'Lompat ke seri, karya, seniman, kota, atau tanggal…',
      layersLabel: 'Lapisan Graf',
      layerFilaments: 'Tautan Seri',
      layerArtworks: 'Karya Seni',
      layerCollectives: 'Seniman / Kolektif',
      layerCities: 'Kota Asal',
      layerDates: 'Tanggal',
      zoomInAria: 'Perbesar graf',
      zoomOutAria: 'Perkecil graf',
      resetView: 'Paskan Layar',
      relayout: 'Seimbangkan',
      clearFocus: 'Hapus Fokus',
      nodeTypes: {
        cluster: 'Klaster Seri',
        plate: 'Karya Seni',
        collective: 'Seniman / Kolektif',
        city: 'Kota / Asal',
        date: 'Periode Terbit',
      },
      edgeLabels: {
        filament: 'Seri Terhubung',
        belongsTo: 'Bagian Seri',
        createdBy: 'Kreator',
        locatedIn: 'Asal Lokasi',
        publishedIn: 'Terbit Pada',
      },
      inspectorHint:
        'Klik node mana pun untuk menyorot jejaring keterhubungannya lintas seri, kreator, kota asal, dan tanggal. Seret node atau gulir untuk memperbesar.',
      connectionsCount: (count) => `${count} koneksi langsung`,
      connectedNodesHeading: 'Node Terhubung',
      inspectArtwork: 'Periksa Karya',
      openOriginAsset: 'Buka Tautan Asal',
      focusIn3d: 'Fokus di Ruang 3D',
      viewInCalendar: 'Lihat di Kalender',
    },
  },
};
