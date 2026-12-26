import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderPlus,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ARCHIVE_PLATES,
  MONTH_NAMES_EN,
  MONTH_NAMES_ID,
  MONTH_NAMES_SHORT_EN,
  MONTH_NAMES_SHORT_ID,
  RIGHTS_PRESETS,
  STRAIN_CLUSTERS,
  formatPlateEdtfDate,
  formatPlatePublishDate,
  getRightsPresetInfo,
  getSafeExternalUrl,
  inferDefaultRightsUri,
} from '../data/reformasiArchive';
import type {
  ArchivePlate,
  ArchiveProfile,
  ProceduralMotif,
  StrainCluster,
  TimelineMilestone,
} from '../data/reformasiArchive';
import {
  AdminStatusResponse,
  ArchiveSummaryData,
  PlateFormPayload,
  createClusterApi,
  createPlateApi,
  deleteClusterApi,
  deletePlateApi,
  deleteUploadedImageApi,
  exportDublinCoreBundleBlob,
  exportOkfBundleBlob,
  fetchAdminStatus,
  importArchiveCollectionApi,
  importOkfBundleApi,
  listUploadedImages,
  loginAdminRequest,
  logoutAdminRequest,
  setupInitialAdmin,
  updateArchiveSettingsApi,
  updateClusterApi,
  updatePlateApi,
  uploadArtworkImage,
} from '../services/archiveApi';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlate } from '../i18n/plateLocalization';
import { getLocalizedClusterField, type TranslationDictionary } from '../i18n/translations';
import { NativeDialog } from './NativeDialog';
import { PlateVisual } from './ProceduralPlateArtwork';

const DEFAULT_CLUSTER_MAP = new Map(STRAIN_CLUSTERS.map((c) => [c.id, c]));
const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  profile: ArchiveProfile;
  summary: ArchiveSummaryData;
  adminToken: string | null;
  adminUser: string | null;
  onAuthChange: (token: string | null, username: string | null) => void;
  onArchiveMutated: (next: {
    clusters: StrainCluster[];
    plates: ArchivePlate[];
    summary: ArchiveSummaryData;
    profile?: ArchiveProfile;
  }) => void;
}

const AVIF_PRESET_IMAGES = (() => {
  const seen = new Set<string>();
  const presets: Array<{ value: string; plate?: ArchivePlate }> = [{ value: '' }];
  for (const plate of ARCHIVE_PLATES) {
    if (!plate.imagePath || seen.has(plate.imagePath)) continue;
    seen.add(plate.imagePath);
    presets.push({
      value: plate.imagePath,
      plate,
    });
  }
  return presets;
})();

const MOTIF_OPTIONS: ProceduralMotif[] = [
  'barricade',
  'wayang',
  'fist',
  'dome',
  'candle',
  'banner',
  'stencil',
  'rice',
  'megaphone',
  'type',
  'puppet',
  'umbrella',
];

const INK_OPTIONS: Array<ArchivePlate['accentInk']> = [
  'crimson',
  'vermilion',
  'ochre',
  'charcoal',
];

interface ClusterFormState {
  archiveLabel: string;
  archiveTitle: string;
  machineLabel: string;
  originCity: string;
  peakYear: number;
  sheetCount: number;
  radius: number;
  connections: string[];
  summary: string;
  taxonomyDivergence: string;
}

function buildEmptyPlateForm(
  defaultClusterId: string,
  profile: ArchiveProfile,
  defaults: TranslationDictionary['admin']['emptyDefaults'],
  originCity?: string
): PlateFormPayload {
  const prefix =
    profile.siteTitle
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || 'ART';
  return {
    clusterId: defaultClusterId,
    catalogCode: `${prefix}-${Math.floor(100 + Math.random() * 900)}`,
    title: '',
    sloganId: '',
    sloganEn: '',
    year: profile.defaultYear,
    month: null,
    dated: true,
    city: originCity || 'Studio',
    collective: profile.curatorName || defaults.collective,
    medium: defaults.medium,
    dimensions: '60 × 42 cm',
    repository: `${profile.siteTitle} ${defaults.repositorySuffix}`,
    rightsUri: 'https://rightsstatements.org/vocab/CNE/1.0/',
    sourceUrl: '',
    description: '',
    imagePath: '',
    proceduralMotif: 'stencil',
    accentInk: 'crimson',
  };
}

function buildEmptyClusterForm(
  profile: ArchiveProfile,
  defaults: TranslationDictionary['admin']['emptyDefaults']
): ClusterFormState {
  return {
    archiveLabel: '',
    archiveTitle: '',
    machineLabel: '',
    originCity: defaults.clusterOriginCity,
    peakYear: profile.defaultYear,
    sheetCount: 0,
    radius: 1.5,
    connections: [],
    summary: '',
    taxonomyDivergence: '',
  };
}

export const AdminModal: React.FC<AdminModalProps> = ({
  open,
  onClose,
  clusters,
  plates,
  profile,
  summary,
  adminToken,
  adminUser,
  onAuthChange,
  onArchiveMutated,
}) => {
  const { locale, t } = useLanguage();
  const [authStatus, setAuthStatus] = useState<AdminStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Auth form fields
  const [username, setUsername] = useState('adnuri');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Admin workspace tabs & feedback
  const [activeTab, setActiveTab] = useState<'plates' | 'clusters' | 'settings'>('plates');
  const [plateSearch, setPlateSearch] = useState('');
  const [filterCluster, setFilterCluster] = useState('all');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Uploads gallery & file inputs
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const importOkfInputRef = useRef<HTMLInputElement>(null);

  // Plate editor state
  const [editingPlateId, setEditingPlateId] = useState<string | 'new' | null>(null);
  const [plateForm, setPlateForm] = useState<PlateFormPayload>(() =>
    buildEmptyPlateForm(clusters[0]?.id ?? '', profile, t.admin.emptyDefaults)
  );
  const [showDateCalendar, setShowDateCalendar] = useState(false);
  const [calendarViewYear, setCalendarViewYear] = useState<number>(profile.defaultYear);
  const [confirmDeletePlateId, setConfirmDeletePlateId] = useState<string | null>(null);

  // Cluster editor state
  const [selectedEditClusterId, setSelectedEditClusterId] = useState<string>(
    clusters[0]?.id ?? ''
  );
  const [creatingCluster, setCreatingCluster] = useState<boolean>(false);
  const [confirmDeleteClusterId, setConfirmDeleteClusterId] = useState<string | null>(null);
  const [clusterForm, setClusterForm] = useState<ClusterFormState>(() =>
    buildEmptyClusterForm(profile, t.admin.emptyDefaults)
  );

  // Settings & collection state
  const [settingsForm, setSettingsForm] = useState<ArchiveProfile>(profile);
  const [blankTitleInput, setBlankTitleInput] = useState('');
  const [confirmCollectionAction, setConfirmCollectionAction] = useState<
    'blank' | 'showcase' | null
  >(null);

  useEffect(() => {
    setSettingsForm(profile);
  }, [profile]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingStatus(true);
    setAuthError(null);
    fetchAdminStatus(adminToken)
      .then((res) => {
        if (cancelled) return;
        setAuthStatus(res);
        if (res.usernameHint) {
          setUsername(res.usernameHint);
        }
        if (!res.authenticated && adminToken) {
          onAuthChange(null, null);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setAuthError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingStatus(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, adminToken, onAuthChange]);

  useEffect(() => {
    if (!open || !adminToken) return;
    let cancelled = false;
    listUploadedImages(adminToken)
      .then((files) => {
        if (!cancelled) setUploadedFiles(files);
      })
      .catch(() => {
        // Ignore non-fatal gallery fetch failure
      });
    return () => {
      cancelled = true;
    };
  }, [open, adminToken]);

  useEffect(() => {
    if (creatingCluster) return;
    const found = clusters.find((c) => c.id === selectedEditClusterId) ?? clusters[0];
    if (!found) return;
    if (found.id !== selectedEditClusterId) {
      setSelectedEditClusterId(found.id);
    }
    setClusterForm({
      archiveLabel: found.archiveLabel,
      archiveTitle: found.archiveTitle,
      machineLabel: found.machineLabel,
      originCity: found.originCity,
      peakYear: found.peakYear,
      sheetCount: found.sheetCount,
      radius: found.radius,
      connections: found.connections,
      summary: found.summary,
      taxonomyDivergence: found.taxonomyDivergence,
    });
  }, [selectedEditClusterId, clusters, creatingCluster]);

  const filteredPlates = useMemo(() => {
    const q = plateSearch.trim().toLowerCase();
    return plates.filter((p) => {
      if (filterCluster !== 'all' && p.clusterId !== filterCluster) return false;
      if (!q) return true;
      const loc = getLocalizedPlate(p, DEFAULT_PLATE_MAP.get(p.id), locale);
      return (
        p.title.toLowerCase().includes(q) ||
        loc.title.toLowerCase().includes(q) ||
        p.catalogCode.toLowerCase().includes(q) ||
        p.sloganId.toLowerCase().includes(q) ||
        p.sloganEn.toLowerCase().includes(q) ||
        loc.sloganPrimary.toLowerCase().includes(q) ||
        p.collective.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q)
      );
    });
  }, [plates, plateSearch, filterCluster, locale]);

  const previewPlate: ArchivePlate = useMemo(
    () => ({
      id: editingPlateId && editingPlateId !== 'new' ? editingPlateId : 'preview-plate',
      clusterId: plateForm.clusterId || clusters[0]?.id || 'preview',
      catalogCode: plateForm.catalogCode || 'PREVIEW-01',
      title: plateForm.title || t.admin.emptyDefaults.previewTitle,
      sloganId: plateForm.sloganId || plateForm.title || t.admin.emptyDefaults.previewSlogan,
      sloganEn: plateForm.sloganEn || plateForm.title || t.admin.emptyDefaults.previewTitle,
      year: plateForm.year ?? null,
      month: plateForm.month ?? null,
      dated: plateForm.dated,
      city: plateForm.city || 'Studio',
      collective: plateForm.collective || profile.curatorName,
      medium: plateForm.medium || t.admin.emptyDefaults.medium,
      dimensions: plateForm.dimensions || '60 × 42 cm',
      repository: plateForm.repository || profile.siteTitle,
      rightsUri:
        getSafeExternalUrl(plateForm.rightsUri) ?? inferDefaultRightsUri(plateForm.repository),
      sourceUrl: getSafeExternalUrl(plateForm.sourceUrl),
      description: plateForm.description || t.admin.emptyDefaults.previewDesc,
      imagePath: plateForm.imagePath || undefined,
      proceduralMotif: plateForm.proceduralMotif,
      accentInk: plateForm.accentInk,
    }),
    [editingPlateId, plateForm, clusters, profile.curatorName, profile.siteTitle, t.admin.emptyDefaults]
  );

  const isAuthenticated = Boolean(adminToken && adminUser);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmittingAuth(true);

    try {
      if (authStatus?.mode === 'unclaimed') {
        if (password !== confirmPassword) {
          setAuthError(t.admin.passwordsMismatch);
          setSubmittingAuth(false);
          return;
        }
        const session = await setupInitialAdmin(username, password);
        onAuthChange(session.token, session.username);
        setPassword('');
        setConfirmPassword('');
        setStatusMessage(t.admin.claimedMessage(session.username));
      } else {
        const session = await loginAdminRequest(username, password);
        onAuthChange(session.token, session.username);
        setPassword('');
        setStatusMessage(t.admin.signedInMessage(session.username));
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : t.admin.authFailed);
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdminRequest(adminToken);
    onAuthChange(null, null);
    setEditingPlateId(null);
    setCreatingCluster(false);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleImageFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !adminToken) return;

    setUploadingImage(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const uploaded = await uploadArtworkImage(adminToken, file);
      setPlateForm((prev) => ({ ...prev, imagePath: uploaded.url }));
      setUploadedFiles((prev) =>
        prev.includes(uploaded.url) ? prev : [...prev, uploaded.url].sort()
      );
      setStatusMessage(t.admin.uploadSuccessMsg(uploaded.filename));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.uploadError);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDeleteUploadedFile = async (fileUrl: string) => {
    if (!adminToken || !fileUrl.startsWith('/uploads/')) return;
    setUploadingImage(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await deleteUploadedImageApi(adminToken, fileUrl);
      setUploadedFiles(res.files);
      if (plateForm.imagePath === fileUrl) {
        setPlateForm((prev) => ({ ...prev, imagePath: '' }));
      }
      setStatusMessage(t.admin.deletedUploadMsg(fileUrl.replace('/uploads/', '')));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.uploadError);
    } finally {
      setUploadingImage(false);
    }
  };

  const startCreatePlate = () => {
    if (clusters.length === 0) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setConfirmDeletePlateId(null);
    setShowDateCalendar(false);
    setCalendarViewYear(profile.defaultYear);
    const activeCluster =
      filterCluster !== 'all'
        ? clusters.find((c) => c.id === filterCluster) ?? clusters[0]
        : clusters[0];
    const localizedOrigin = activeCluster
      ? getLocalizedClusterField(activeCluster, DEFAULT_CLUSTER_MAP.get(activeCluster.id), locale)
          .originCity
      : undefined;
    setPlateForm(
      buildEmptyPlateForm(activeCluster.id, profile, t.admin.emptyDefaults, localizedOrigin)
    );
    setEditingPlateId('new');
  };

  const startEditPlate = (plate: ArchivePlate) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setConfirmDeletePlateId(null);
    setShowDateCalendar(false);
    setCalendarViewYear(plate.year ?? profile.defaultYear);
    setPlateForm({
      clusterId: plate.clusterId,
      catalogCode: plate.catalogCode,
      title: plate.title,
      sloganId: plate.sloganId,
      sloganEn: plate.sloganEn,
      year: plate.year ?? null,
      month: plate.month ?? null,
      dated: plate.dated,
      city: plate.city,
      collective: plate.collective,
      medium: plate.medium,
      dimensions: plate.dimensions,
      repository: plate.repository,
      rightsUri: plate.rightsUri ?? inferDefaultRightsUri(plate.repository),
      sourceUrl: plate.sourceUrl ?? '',
      description: plate.description,
      imagePath: plate.imagePath ?? '',
      proceduralMotif: plate.proceduralMotif,
      accentInk: plate.accentInk,
    });
    setEditingPlateId(plate.id);
  };

  const handleSavePlate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editingPlateId) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      if (editingPlateId === 'new') {
        const result = await createPlateApi(adminToken, plateForm);
        onArchiveMutated({
          clusters: result.clusters,
          plates: [...plates, result.plate],
          summary: result.summary,
        });
        setStatusMessage(t.admin.addedPlateMsg(result.plate.catalogCode));
      } else {
        const result = await updatePlateApi(adminToken, editingPlateId, plateForm);
        onArchiveMutated({
          clusters: result.clusters,
          plates: plates.map((p) => (p.id === editingPlateId ? result.plate : p)),
          summary: result.summary,
        });
        setStatusMessage(t.admin.updatedPlateMsg(result.plate.catalogCode));
      }
      setEditingPlateId(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.savePlateErr);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlate = async (id: string) => {
    if (!adminToken) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await deletePlateApi(adminToken, id);
      onArchiveMutated({
        clusters: result.clusters,
        plates: plates.filter((p) => p.id !== id),
        summary: result.summary,
      });
      setConfirmDeletePlateId(null);
      if (editingPlateId === id) setEditingPlateId(null);
      setStatusMessage(t.admin.deletedPlateMsg);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.deletePlateErr);
    } finally {
      setSaving(false);
    }
  };

  const startCreateCluster = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setConfirmDeleteClusterId(null);
    setCreatingCluster(true);
    setClusterForm(buildEmptyClusterForm(profile, t.admin.emptyDefaults));
  };

  const handleSaveCluster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      if (creatingCluster) {
        const result = await createClusterApi(adminToken, clusterForm);
        onArchiveMutated({
          clusters: result.clusters,
          plates,
          summary: result.summary,
        });
        setCreatingCluster(false);
        setSelectedEditClusterId(result.cluster.id);
        setStatusMessage(t.admin.createdClusterMsg(result.cluster.archiveLabel));
      } else {
        const result = await updateClusterApi(adminToken, selectedEditClusterId, clusterForm);
        onArchiveMutated({
          clusters: result.clusters,
          plates,
          summary: result.summary,
        });
        setStatusMessage(t.admin.updatedClusterMsg(result.cluster.archiveLabel));
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.updateClusterErr);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCluster = async (id: string) => {
    if (!adminToken) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    const removed = clusters.find((c) => c.id === id);
    try {
      const result = await deleteClusterApi(adminToken, id);
      onArchiveMutated({
        clusters: result.clusters,
        plates: result.plates,
        summary: result.summary,
      });
      setConfirmDeleteClusterId(null);
      setSelectedEditClusterId(result.clusters[0]?.id ?? '');
      setStatusMessage(t.admin.deletedClusterMsg(removed?.archiveLabel ?? id));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.updateClusterErr);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await updateArchiveSettingsApi(adminToken, settingsForm);
      onArchiveMutated({
        clusters,
        plates,
        summary: result.summary,
        profile: result.profile,
      });
      setStatusMessage(t.admin.savedSettingsMsg);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.saveSettingsErr);
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      clusters,
      plates,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const slug =
      profile.siteTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'artwork-archive';
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-collection.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !adminToken) return;

    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        profile?: ArchiveProfile;
        clusters?: StrainCluster[];
        plates?: ArchivePlate[];
      };
      if (
        !parsed ||
        !parsed.profile ||
        !Array.isArray(parsed.clusters) ||
        !Array.isArray(parsed.plates)
      ) {
        throw new Error(t.admin.importErrorMsg);
      }
      const next = await importArchiveCollectionApi(adminToken, {
        mode: 'custom',
        profile: parsed.profile,
        clusters: parsed.clusters,
        plates: parsed.plates,
      });
      onArchiveMutated(next);
      setFilterCluster('all');
      setSelectedEditClusterId(next.clusters[0]?.id ?? '');
      setStatusMessage(t.admin.importSuccessMsg(next.clusters.length, next.plates.length));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.importErrorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleExportOkf = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const { blob, filename } = await exportOkfBundleBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.okfExportErrorMsg);
    }
  };

  const handleExportDublinCore = async (format: 'jsonld' | 'xml' = 'jsonld') => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const { blob, filename } = await exportDublinCoreBundleBlob(format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.dublinCoreExportErrorMsg);
    }
  };

  const handleImportOkf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0 || !adminToken) return;

    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      let next;
      if (fileList.length === 1 && fileList[0].name.toLowerCase().endsWith('.zip')) {
        const zipFile = fileList[0];
        const zipDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error(t.admin.okfImportErrorMsg));
          reader.readAsDataURL(zipFile);
        });
        next = await importOkfBundleApi(adminToken, { zipDataUrl });
      } else {
        const mdFiles = fileList.filter((f) => f.name.toLowerCase().endsWith('.md'));
        if (mdFiles.length === 0) {
          throw new Error(t.admin.okfImportErrorMsg);
        }
        const files = await Promise.all(
          mdFiles.map(async (f) => ({
            path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
            content: await f.text(),
          }))
        );
        next = await importOkfBundleApi(adminToken, { files });
      }

      onArchiveMutated(next);
      setFilterCluster('all');
      setSelectedEditClusterId(next.clusters[0]?.id ?? '');
      setStatusMessage(t.admin.okfImportSuccessMsg(next.clusters.length, next.plates.length));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.okfImportErrorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleBlankStarter = async () => {
    if (!adminToken) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const next = await importArchiveCollectionApi(adminToken, {
        mode: 'blank-starter',
        siteTitle: blankTitleInput.trim() || t.admin.emptyDefaults.blankArchiveTitle,
        curatorName: profile.curatorName,
      });
      onArchiveMutated(next);
      setConfirmCollectionAction(null);
      setBlankTitleInput('');
      setFilterCluster('all');
      setSelectedEditClusterId(next.clusters[0]?.id ?? '');
      setStatusMessage(t.admin.blankStarterDoneMsg);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.saveSettingsErr);
    } finally {
      setSaving(false);
    }
  };

  const handleResetShowcase = async () => {
    if (!adminToken) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const next = await importArchiveCollectionApi(adminToken, {
        mode: 'reset-showcase',
      });
      onArchiveMutated(next);
      setConfirmCollectionAction(null);
      setFilterCluster('all');
      setSelectedEditClusterId(next.clusters[0]?.id ?? '');
      setStatusMessage(t.admin.resetShowcaseDoneMsg);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.admin.saveSettingsErr);
    } finally {
      setSaving(false);
    }
  };

  const updateMilestone = (idx: number, patch: Partial<TimelineMilestone>) => {
    setSettingsForm((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  };

  const addMilestone = () => {
    setSettingsForm((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          year: prev.defaultYear,
          label: t.admin.emptyDefaults.milestoneLabel(prev.defaultYear),
          labelId: '',
          context: t.admin.emptyDefaults.milestoneContext,
          contextId: '',
        },
      ],
    }));
  };

  const removeMilestone = (idx: number) => {
    setSettingsForm((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== idx),
    }));
  };

  const toggleClusterConnection = (targetId: string) => {
    setClusterForm((prev) => ({
      ...prev,
      connections: prev.connections.includes(targetId)
        ? prev.connections.filter((id) => id !== targetId)
        : [...prev.connections, targetId],
    }));
  };

  const inputClass =
    'w-full min-h-[40px] px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] placeholder:text-[#8e8b94] focus:border-[#dc2626]';
  const labelClass = 'block font-mono text-[0.6875rem] text-[#b5b2aa] mb-1.5';

  return (
    <NativeDialog open={open} onClose={onClose} ariaLabel={t.admin.ariaLabel} ariaLabelledBy="admin-dialog-title">
      <div
        className={`w-full ${
          isAuthenticated ? 'max-w-6xl h-[94dvh] sm:h-[88dvh]' : 'max-w-md'
        } bg-[#0c0c11] border border-white/15 flex flex-col overflow-hidden`}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Shield className="w-4 h-4 text-[#f87171] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h1 id="admin-dialog-title" className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f2f0eb] leading-none">
                {t.admin.title}
              </h1>
              <p className="mt-1 font-mono text-xs text-[#9b98a1] break-words">
                {isAuthenticated
                  ? t.admin.signedInSubtitle(adminUser ?? '')
                  : authStatus?.mode === 'unclaimed'
                    ? t.admin.unclaimedSubtitle
                    : t.admin.signInSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white border border-white/15 hover:border-[#dc2626] transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.admin.signOut}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.admin.closeAria}
              className="w-10 h-10 flex items-center justify-center border border-white/15 text-[#d4d1c8] hover:text-white hover:border-[#dc2626] transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Unauthenticated View: First-Run Setup or Login */}
        {!isAuthenticated ? (
          <div className="p-6 space-y-5">
            {loadingStatus ? (
              <p className="font-mono text-xs text-[#9b98a1]">{t.admin.checkingStatus}</p>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authStatus?.mode === 'unclaimed' && (
                  <p className="text-xs leading-relaxed text-[#c4c1b8] pb-3 border-b border-white/10">
                    {t.admin.unclaimedIntroBefore}
                    <span className="font-mono text-[#f2f0eb]">ADMIN_PASSWORD</span>
                    {t.admin.unclaimedIntroAfter}
                  </p>
                )}

                {authStatus?.mode === 'env' && (
                  <p className="text-xs leading-relaxed text-[#c4c1b8] pb-3 border-b border-white/10">
                    {t.admin.envManagedNotice}
                  </p>
                )}

                <div>
                  <label htmlFor="admin-username" className={labelClass}>
                    {t.admin.username}
                  </label>
                  <input
                    id="admin-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#09090d] border border-white/15 text-[#f2f0eb] focus:border-[#dc2626]"
                  />
                </div>

                <div>
                  <label htmlFor="admin-password" className={labelClass}>
                    {t.admin.password}
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={authStatus?.mode === 'unclaimed' ? 8 : 1}
                    autoComplete={
                      authStatus?.mode === 'unclaimed' ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      authStatus?.mode === 'unclaimed'
                        ? t.admin.passwordPlaceholderNew
                        : t.admin.passwordPlaceholderCurrent
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#09090d] border border-white/15 text-[#f2f0eb] placeholder:text-[#8e8b94] focus:border-[#dc2626]"
                  />
                </div>

                {authStatus?.mode === 'unclaimed' && (
                  <div>
                    <label htmlFor="admin-password-confirm" className={labelClass}>
                      {t.admin.confirmPassword}
                    </label>
                    <input
                      id="admin-password-confirm"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={t.admin.confirmPasswordPlaceholder}
                      className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#09090d] border border-white/15 text-[#f2f0eb] placeholder:text-[#8e8b94] focus:border-[#dc2626]"
                    />
                  </div>
                )}

                {authError && (
                  <p role="alert" className="text-xs text-[#f87171] font-mono">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingAuth}
                  className="w-full min-h-[42px] py-2.5 px-4 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 transition-colors"
                >
                  {submittingAuth
                    ? t.admin.verifying
                    : authStatus?.mode === 'unclaimed'
                      ? t.admin.createCredentialBtn
                      : t.admin.signInBtn}
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Authenticated Curation Workspace */
          <div className="flex-1 flex flex-col min-h-0">
            {/* Workspace Sub-Navigation */}
            <div className="px-4 sm:px-6 py-2.5 sm:py-3 border-b border-white/10 bg-[#0f0f15] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div
                className="flex items-center bg-[#09090d] p-0.5 border border-white/10 overflow-x-auto max-w-full"
                role="tablist"
                aria-label={t.admin.sectionsAria}
                onKeyDown={(e) => {
                  const tabs: Array<'plates' | 'clusters' | 'settings'> = ['plates', 'clusters', 'settings'];
                  const idx = tabs.indexOf(activeTab);
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    const nextIdx =
                      e.key === 'ArrowRight'
                        ? (idx + 1) % tabs.length
                        : (idx - 1 + tabs.length) % tabs.length;
                    const nextTab = tabs[nextIdx];
                    setActiveTab(nextTab);
                    if (nextTab !== 'plates') setEditingPlateId(null);
                    setErrorMessage(null);
                  }
                }}
              >
                <button
                  id="admin-tab-plates"
                  type="button"
                  role="tab"
                  tabIndex={activeTab === 'plates' ? 0 : -1}
                  aria-selected={activeTab === 'plates'}
                  aria-controls="admin-panel-plates"
                  onClick={() => {
                    setActiveTab('plates');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    activeTab === 'plates'
                      ? 'bg-[#dc2626] text-white border-b-[#f2f0eb]'
                      : 'text-[#d4d1c8] hover:text-white border-b-transparent'
                  }`}
                >
                  {t.admin.platesTab(plates.length)}
                </button>
                <button
                  id="admin-tab-clusters"
                  type="button"
                  role="tab"
                  tabIndex={activeTab === 'clusters' ? 0 : -1}
                  aria-selected={activeTab === 'clusters'}
                  aria-controls="admin-panel-clusters"
                  onClick={() => {
                    setActiveTab('clusters');
                    setEditingPlateId(null);
                    setErrorMessage(null);
                  }}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    activeTab === 'clusters'
                      ? 'bg-[#dc2626] text-white border-b-[#f2f0eb]'
                      : 'text-[#d4d1c8] hover:text-white border-b-transparent'
                  }`}
                >
                  {t.admin.clustersTab(clusters.length)}
                </button>
                <button
                  id="admin-tab-settings"
                  type="button"
                  role="tab"
                  tabIndex={activeTab === 'settings' ? 0 : -1}
                  aria-selected={activeTab === 'settings'}
                  aria-controls="admin-panel-settings"
                  onClick={() => {
                    setActiveTab('settings');
                    setEditingPlateId(null);
                    setErrorMessage(null);
                  }}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    activeTab === 'settings'
                      ? 'bg-[#dc2626] text-white border-b-[#f2f0eb]'
                      : 'text-[#d4d1c8] hover:text-white border-b-transparent'
                  }`}
                >
                  {t.admin.settingsTab}
                </button>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {statusMessage && (
                  <span
                    role="status"
                    aria-live="polite"
                    className="font-mono text-xs text-[#e7e4dc] flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
                    {statusMessage}
                  </span>
                )}
                {errorMessage && (
                  <span role="alert" className="font-mono text-xs text-[#f87171]">
                    {errorMessage}
                  </span>
                )}
                {activeTab === 'plates' && !editingPlateId && (
                  <button
                    type="button"
                    disabled={clusters.length === 0}
                    onClick={startCreatePlate}
                    className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#09090b] bg-[#f2f0eb] hover:bg-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.admin.newPlate}</span>
                  </button>
                )}
                {activeTab === 'clusters' && !creatingCluster && (
                  <button
                    type="button"
                    onClick={startCreateCluster}
                    className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#09090b] bg-[#f2f0eb] hover:bg-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.admin.newCluster}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Tab 1: Artworks / Plates CRUD + Media Uploads */}
            {activeTab === 'plates' && (
              <div
                id="admin-panel-plates"
                role="tabpanel"
                aria-labelledby="admin-tab-plates"
                className="flex-1 overflow-y-auto archival-scroll p-4 sm:p-6"
              >
                {clusters.length === 0 ? (
                  <div className="py-16 text-center space-y-4">
                    <p className="text-sm text-[#c4c1b8]">{t.admin.emptyClustersHint}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('clusters');
                        startCreateCluster();
                      }}
                      className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c]"
                    >
                      {t.admin.newCluster}
                    </button>
                  </div>
                ) : editingPlateId ? (
                  <form onSubmit={handleSavePlate} className="max-w-4xl space-y-5">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <h3 className="font-display text-2xl font-bold text-[#f2f0eb]">
                        {editingPlateId === 'new'
                          ? t.admin.addPlateHeading
                          : t.admin.editPlateHeading(plateForm.catalogCode)}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingPlateId(null)}
                        className="min-h-[40px] px-3 text-xs font-mono text-[#d4d1c8] hover:text-white"
                      >
                        {t.admin.cancel}
                      </button>
                    </div>

                    {/* Artwork Image Upload / Gallery / URL Section with Live Preview */}
                    <div className="p-4 border border-white/12 bg-[#101016] grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                      <div className="md:col-span-3">
                        <div className={labelClass}>{t.admin.imagePreviewLabel}</div>
                        <div className="w-full max-w-[160px] aspect-[3/4] border border-white/15 bg-[#09090d] overflow-hidden">
                          <PlateVisual plate={previewPlate} />
                        </div>
                      </div>

                      <div className="md:col-span-9 space-y-3">
                        <div className="font-mono text-xs font-medium text-[#f2f0eb]">
                          {t.admin.artworkMediaHeading}
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <input
                            ref={uploadInputRef}
                            id="plate-image-upload"
                            type="file"
                            accept="image/avif,image/webp,image/png,image/jpeg,image/gif"
                            onChange={handleImageFileSelected}
                            className="sr-only"
                          />
                          <button
                            type="button"
                            disabled={uploadingImage}
                            onClick={() => uploadInputRef.current?.click()}
                            className="min-h-[40px] flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 transition-colors"
                          >
                            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {uploadingImage ? t.admin.uploadingImage : t.admin.uploadImageBtn}
                            </span>
                          </button>

                          {plateForm.imagePath && (
                            <button
                              type="button"
                              onClick={() => setPlateForm({ ...plateForm, imagePath: '' })}
                              className="min-h-[40px] px-3 py-2 text-xs text-[#d4d1c8] hover:text-white border border-white/15"
                            >
                              {t.admin.clearImageBtn}
                            </button>
                          )}
                        </div>
                        <p className="text-[0.6875rem] font-mono text-[#9b98a1]">
                          {t.admin.uploadReadyHint}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label htmlFor="plate-image-url" className={labelClass}>
                              {t.admin.customImageUrlLabel}
                            </label>
                            <input
                              id="plate-image-url"
                              type="text"
                              value={plateForm.imagePath ?? ''}
                              onChange={(e) =>
                                setPlateForm({ ...plateForm, imagePath: e.target.value })
                              }
                              placeholder={t.admin.customImageUrlPlaceholder}
                              className={`${inputClass} font-mono`}
                            />
                          </div>

                          <div>
                            <label htmlFor="plate-uploaded-gallery" className={labelClass}>
                              {t.admin.uploadedGalleryLabel} ({uploadedFiles.length})
                            </label>
                            <div className="flex items-center gap-2">
                              <select
                                id="plate-uploaded-gallery"
                                value={
                                  uploadedFiles.includes(plateForm.imagePath ?? '')
                                    ? plateForm.imagePath ?? ''
                                    : ''
                                }
                                onChange={(e) => {
                                  if (e.target.value) {
                                    setPlateForm({ ...plateForm, imagePath: e.target.value });
                                  }
                                }}
                                className={`${inputClass} font-mono flex-1 min-w-0`}
                              >
                                <option value="">{t.admin.uploadedNoneOption}</option>
                                {uploadedFiles.map((url) => (
                                  <option key={url} value={url}>
                                    {url.replace('/uploads/', '')}
                                  </option>
                                ))}
                              </select>
                              {plateForm.imagePath &&
                                uploadedFiles.includes(plateForm.imagePath) && (
                                  <button
                                    type="button"
                                    disabled={uploadingImage}
                                    onClick={() =>
                                      handleDeleteUploadedFile(plateForm.imagePath!)
                                    }
                                    aria-label={t.admin.deleteAria(
                                      plateForm.imagePath.replace('/uploads/', '')
                                    )}
                                    className="w-10 h-10 flex items-center justify-center border border-white/15 text-[#b5b2aa] hover:text-[#f87171] hover:border-[#dc2626] transition-colors shrink-0"
                                  >
                                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="plate-code" className={labelClass}>
                          {t.admin.catalogCode}
                        </label>
                        <input
                          id="plate-code"
                          type="text"
                          required
                          value={plateForm.catalogCode}
                          onChange={(e) =>
                            setPlateForm({
                              ...plateForm,
                              catalogCode: e.target.value.toUpperCase(),
                            })
                          }
                          className={`${inputClass} font-mono`}
                        />
                      </div>

                      <div>
                        <label htmlFor="plate-cluster" className={labelClass}>
                          {t.admin.strainCluster}
                        </label>
                        <select
                          id="plate-cluster"
                          value={plateForm.clusterId}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, clusterId: e.target.value })
                          }
                          className={`${inputClass} font-mono`}
                        >
                          {clusters.map((c) => {
                            const locC = getLocalizedClusterField(
                              c,
                              DEFAULT_CLUSTER_MAP.get(c.id),
                              locale
                            );
                            return (
                              <option key={c.id} value={c.id}>
                                {locC.archiveLabel}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="plate-title" className={labelClass}>
                          {t.admin.plateTitle}
                        </label>
                        <input
                          id="plate-title"
                          type="text"
                          required
                          value={plateForm.title}
                          onChange={(e) => setPlateForm({ ...plateForm, title: e.target.value })}
                          placeholder={t.admin.plateTitlePlaceholder}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="plate-slogan-id" className={labelClass}>
                          {t.admin.sloganId}
                        </label>
                        <input
                          id="plate-slogan-id"
                          type="text"
                          value={plateForm.sloganId}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, sloganId: e.target.value })
                          }
                          placeholder={plateForm.title || '—'}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="plate-slogan-en" className={labelClass}>
                          {t.admin.sloganEn}
                        </label>
                        <input
                          id="plate-slogan-en"
                          type="text"
                          value={plateForm.sloganEn}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, sloganEn: e.target.value })
                          }
                          placeholder={plateForm.sloganId || plateForm.title || '—'}
                          className={inputClass}
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                          <div>
                            <label htmlFor="plate-year" className={labelClass}>
                              {t.admin.year}
                            </label>
                            <div className="flex items-stretch gap-1.5">
                              <input
                                id="plate-year"
                                type="number"
                                min={1000}
                                max={2100}
                                value={plateForm.year ?? ''}
                                placeholder={t.admin.yearPlaceholder}
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  const nextVal = raw === '' ? null : Number(raw);
                                  setPlateForm({
                                    ...plateForm,
                                    year: nextVal,
                                  });
                                  if (
                                    nextVal !== null &&
                                    Number.isInteger(nextVal) &&
                                    nextVal >= 1000 &&
                                    nextVal <= 2100
                                  ) {
                                    setCalendarViewYear(nextVal);
                                  }
                                }}
                                className={`${inputClass} font-mono tabular-nums flex-1 min-w-0`}
                              />
                              <button
                                type="button"
                                aria-expanded={showDateCalendar}
                                aria-controls="admin-publish-calendar"
                                onClick={() => {
                                  if (
                                    plateForm.year !== null &&
                                    Number.isInteger(plateForm.year)
                                  ) {
                                    setCalendarViewYear(plateForm.year);
                                  }
                                  setShowDateCalendar((prev) => !prev);
                                }}
                                title={t.admin.calendarPickerTitle}
                                className={`min-h-[40px] px-2.5 flex items-center gap-1.5 border text-xs font-mono transition-colors shrink-0 ${
                                  showDateCalendar
                                    ? 'bg-[#dc2626] border-[#dc2626] text-white'
                                    : 'bg-[#09090d] border-white/15 text-[#d4d1c8] hover:text-white hover:border-white/35'
                                }`}
                              >
                                <CalendarIcon className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {showDateCalendar
                                    ? t.admin.closeCalendarPicker
                                    : t.admin.openCalendarPicker}
                                </span>
                              </button>
                            </div>
                          </div>

                          <div>
                            <label htmlFor="plate-month" className={labelClass}>
                              {t.admin.monthLabel}
                            </label>
                            <select
                              id="plate-month"
                              value={plateForm.month ?? ''}
                              onChange={(e) => {
                                const raw = e.target.value;
                                setPlateForm({
                                  ...plateForm,
                                  month: raw === '' ? null : Number(raw),
                                });
                              }}
                              className={`${inputClass} font-mono`}
                            >
                              <option value="">{t.admin.monthUnspecified}</option>
                              {(locale === 'id' ? MONTH_NAMES_ID : MONTH_NAMES_EN).map(
                                (mName, idx) => (
                                  <option key={mName} value={idx + 1}>
                                    {String(idx + 1).padStart(2, '0')} — {mName}
                                  </option>
                                )
                              )}
                            </select>
                          </div>

                          <div className="flex flex-col justify-end">
                            <label
                              htmlFor="plate-dated"
                              className="min-h-[40px] flex items-center gap-2 text-xs text-[#d4d1c8] cursor-pointer"
                            >
                              <input
                                id="plate-dated"
                                type="checkbox"
                                checked={plateForm.dated}
                                onChange={(e) =>
                                  setPlateForm({ ...plateForm, dated: e.target.checked })
                                }
                                className="w-4 h-4 accent-[#dc2626]"
                              />
                              <span>{t.admin.datedSheet}</span>
                            </label>
                            <p className="text-[0.6875rem] font-mono text-[#9b98a1]">
                              {t.admin.yearMonthOptionalHint}
                            </p>
                          </div>
                        </div>

                        {showDateCalendar && (
                          <div
                            id="admin-publish-calendar"
                            role="region"
                            aria-label={t.admin.calendarPickerTitle}
                            className="p-3 sm:p-4 border border-white/15 bg-[#0c0c12] space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                              <div className="flex items-center gap-2">
                                <CalendarIcon
                                  className="w-4 h-4 text-[#f87171]"
                                  aria-hidden="true"
                                />
                                <span className="font-mono text-xs font-medium text-[#f2f0eb]">
                                  {t.admin.calendarPickerTitle}
                                </span>
                              </div>
                              <output
                                htmlFor="plate-year plate-month"
                                className="font-mono text-xs text-[#f87171] tabular-nums flex items-center gap-2"
                              >
                                <span>
                                  {formatPlatePublishDate(
                                    {
                                      year: plateForm.year ?? null,
                                      month: plateForm.month ?? null,
                                      dated: plateForm.dated,
                                    },
                                    locale,
                                    false
                                  )}
                                </span>
                                <span className="px-1.5 py-0.5 text-[0.6875rem] border border-white/15 bg-[#09090d] text-[#d4d1c8]">
                                  {t.admin.edtfPreviewLabel}{' '}
                                  {formatPlateEdtfDate({
                                    year: plateForm.year ?? null,
                                    month: plateForm.month ?? null,
                                    dated: plateForm.dated,
                                  })}
                                </span>
                              </output>
                            </div>

                            {/* Year Stepper & Archive Span Chips */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  aria-label={t.admin.prevYear}
                                  onClick={() => {
                                    const nextYr = Math.max(1000, calendarViewYear - 1);
                                    setCalendarViewYear(nextYr);
                                    setPlateForm((prev) => ({ ...prev, year: nextYr }));
                                  }}
                                  className="w-10 h-10 flex items-center justify-center border border-white/15 bg-[#09090d] text-[#d4d1c8] hover:text-white hover:border-white/35 transition-colors"
                                >
                                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                                </button>

                                {(() => {
                                  const years: number[] = [];
                                  const span = profile.spanEnd - profile.spanStart;
                                  if (span >= 0 && span <= 10) {
                                    for (let y = profile.spanStart; y <= profile.spanEnd; y++) {
                                      years.push(y);
                                    }
                                  } else {
                                    for (let y = calendarViewYear - 2; y <= calendarViewYear + 2; y++) {
                                      if (y >= 1000 && y <= 2100) years.push(y);
                                    }
                                  }
                                  if (
                                    typeof calendarViewYear === 'number' &&
                                    !years.includes(calendarViewYear)
                                  ) {
                                    years.push(calendarViewYear);
                                    years.sort((a, b) => a - b);
                                  }
                                  return years.map((yr) => {
                                    const isSelected = plateForm.year === yr;
                                    return (
                                      <button
                                        key={yr}
                                        type="button"
                                        aria-pressed={isSelected}
                                        onClick={() => {
                                          setCalendarViewYear(yr);
                                          setPlateForm((prev) => ({
                                            ...prev,
                                            year: prev.year === yr ? null : yr,
                                          }));
                                        }}
                                        className={`min-h-[40px] px-3 text-xs font-mono tabular-nums border transition-colors ${
                                          isSelected
                                            ? 'bg-[#dc2626] border-[#dc2626] text-white font-semibold'
                                            : 'bg-[#09090d] border-white/12 text-[#d4d1c8] hover:text-white hover:border-white/35'
                                        }`}
                                      >
                                        {yr}
                                      </button>
                                    );
                                  });
                                })()}

                                <button
                                  type="button"
                                  aria-label={t.admin.nextYear}
                                  onClick={() => {
                                    const nextYr = Math.min(2100, calendarViewYear + 1);
                                    setCalendarViewYear(nextYr);
                                    setPlateForm((prev) => ({ ...prev, year: nextYr }));
                                  }}
                                  className="w-10 h-10 flex items-center justify-center border border-white/15 bg-[#09090d] text-[#d4d1c8] hover:text-white hover:border-white/35 transition-colors"
                                >
                                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {plateForm.year !== null && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPlateForm((prev) => ({ ...prev, year: null }))
                                    }
                                    className="min-h-[40px] px-2.5 text-xs font-mono text-[#d4d1c8] hover:text-white border border-white/15"
                                  >
                                    {t.admin.clearYear}
                                  </button>
                                )}
                                {plateForm.month !== null && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPlateForm((prev) => ({ ...prev, month: null }))
                                    }
                                    className="min-h-[40px] px-2.5 text-xs font-mono text-[#d4d1c8] hover:text-white border border-white/15"
                                  >
                                    {t.admin.clearMonth}
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* 4x3 Month Selection Grid */}
                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                              {(locale === 'id'
                                ? MONTH_NAMES_SHORT_ID
                                : MONTH_NAMES_SHORT_EN
                              ).map((shortLabel, idx) => {
                                const monthNum = idx + 1;
                                const active = plateForm.month === monthNum;
                                return (
                                  <button
                                    key={shortLabel}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      setPlateForm((prev) => ({
                                        ...prev,
                                        month: prev.month === monthNum ? null : monthNum,
                                      }))
                                    }
                                    className={`min-h-[40px] px-2.5 py-1.5 text-xs font-mono flex items-center justify-between border transition-colors tabular-nums ${
                                      active
                                        ? 'bg-[#dc2626] border-[#dc2626] text-white font-semibold'
                                        : 'bg-[#09090d] border-white/12 text-[#d4d1c8] hover:text-white hover:border-white/35'
                                    }`}
                                  >
                                    <span>{shortLabel}</span>
                                    <span className="text-[0.625rem] opacity-75">
                                      {String(monthNum).padStart(2, '0')}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <label htmlFor="plate-city" className={labelClass}>
                          {t.admin.cityOrigin}
                        </label>
                        <input
                          id="plate-city"
                          type="text"
                          required
                          value={plateForm.city}
                          onChange={(e) => setPlateForm({ ...plateForm, city: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="plate-collective" className={labelClass}>
                          {t.admin.collectiveCreator}
                        </label>
                        <input
                          id="plate-collective"
                          type="text"
                          required
                          value={plateForm.collective}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, collective: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="plate-medium" className={labelClass}>
                          {t.admin.medium}
                        </label>
                        <input
                          id="plate-medium"
                          type="text"
                          required
                          value={plateForm.medium}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, medium: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="plate-dimensions" className={labelClass}>
                          {t.admin.dimensions}
                        </label>
                        <input
                          id="plate-dimensions"
                          type="text"
                          required
                          value={plateForm.dimensions}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, dimensions: e.target.value })
                          }
                          className={`${inputClass} font-mono`}
                        />
                      </div>

                      <div>
                        <label htmlFor="plate-repository" className={labelClass}>
                          {t.admin.repositoryRef}
                        </label>
                        <input
                          id="plate-repository"
                          type="text"
                          required
                          value={plateForm.repository}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, repository: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor="plate-source-url"
                            className="font-mono text-xs text-[#9b98a1]"
                          >
                            {t.admin.sourceUrlLabel}
                          </label>
                          {(() => {
                            const safePreviewUrl = getSafeExternalUrl(plateForm.sourceUrl);
                            if (!safePreviewUrl) return null;
                            return (
                              <a
                                href={safePreviewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[0.6875rem] text-[#f87171] hover:text-white underline underline-offset-2"
                              >
                                <span>{t.admin.openOriginAsset}</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            );
                          })()}
                        </div>
                        <input
                          id="plate-source-url"
                          type="url"
                          value={plateForm.sourceUrl ?? ''}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, sourceUrl: e.target.value })
                          }
                          placeholder={t.admin.sourceUrlPlaceholder}
                          className={`${inputClass} font-mono`}
                        />
                        <p className="mt-1 text-[0.6875rem] font-mono text-[#9b98a1]">
                          {t.admin.sourceUrlHint}
                        </p>
                      </div>

                      {(() => {
                        const rightsInfo = getRightsPresetInfo(
                          plateForm.rightsUri,
                          plateForm.repository
                        );
                        const selectedPresetValue = rightsInfo.isPreset ? rightsInfo.uri : '__custom__';
                        const safeRightsPreview = getSafeExternalUrl(plateForm.rightsUri);
                        return (
                          <>
                            <div>
                              <label htmlFor="plate-rights-preset" className={labelClass}>
                                {t.admin.rightsPresetLabel}
                              </label>
                              <select
                                id="plate-rights-preset"
                                value={selectedPresetValue}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val !== '__custom__') {
                                    setPlateForm({ ...plateForm, rightsUri: val });
                                  }
                                }}
                                className={`${inputClass} font-mono`}
                              >
                                {RIGHTS_PRESETS.map((preset) => (
                                  <option key={preset.uri} value={preset.uri}>
                                    {preset.code} — {locale === 'id' ? preset.labelId : preset.labelEn}
                                  </option>
                                ))}
                                {!rightsInfo.isPreset && (
                                  <option value="__custom__">{t.admin.rightsCustomOption}</option>
                                )}
                              </select>
                            </div>

                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <label
                                  htmlFor="plate-rights-uri"
                                  className="font-mono text-xs text-[#9b98a1]"
                                >
                                  {t.admin.rightsUriLabel}
                                </label>
                                {safeRightsPreview && (
                                  <a
                                    href={safeRightsPreview}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-mono text-[0.6875rem] text-[#f87171] hover:text-white underline underline-offset-2"
                                  >
                                    <span>{t.admin.verifyRightsLink}</span>
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                              <input
                                id="plate-rights-uri"
                                type="url"
                                value={plateForm.rightsUri ?? ''}
                                onChange={(e) =>
                                  setPlateForm({ ...plateForm, rightsUri: e.target.value })
                                }
                                placeholder={t.admin.rightsUriPlaceholder}
                                className={`${inputClass} font-mono`}
                              />
                            </div>
                          </>
                        );
                      })()}

                      <div>
                        <label htmlFor="plate-avif-preset" className={labelClass}>
                          {t.admin.avifPreset}
                        </label>
                        <select
                          id="plate-avif-preset"
                          value={
                            AVIF_PRESET_IMAGES.some((p) => p.value === (plateForm.imagePath ?? ''))
                              ? plateForm.imagePath ?? ''
                              : ''
                          }
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, imagePath: e.target.value })
                          }
                          className={`${inputClass} font-mono`}
                        >
                          {AVIF_PRESET_IMAGES.map((opt) => {
                            if (!opt.plate) {
                              return (
                                <option key="none" value="">
                                  {t.admin.avifNoneOption}
                                </option>
                              );
                            }
                            const locP = getLocalizedPlate(opt.plate, opt.plate, locale);
                            const yr = opt.plate.year ? ` · ${opt.plate.year}` : '';
                            const repoShort = locP.repository.split('·')[0]?.trim() || 'Archive';
                            return (
                              <option key={opt.value} value={opt.value}>
                                {`${opt.plate.catalogCode}: ${locP.title}${yr} (${repoShort})`}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="plate-motif" className={labelClass}>
                            {t.admin.woodcutMotif}
                          </label>
                          <select
                            id="plate-motif"
                            value={plateForm.proceduralMotif}
                            onChange={(e) =>
                              setPlateForm({
                                ...plateForm,
                                proceduralMotif: e.target.value as ProceduralMotif,
                              })
                            }
                            className={`${inputClass} font-mono`}
                          >
                            {MOTIF_OPTIONS.map((m) => (
                              <option key={m} value={m}>
                                {t.admin.motifs[m]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="plate-ink" className={labelClass}>
                            {t.admin.accentInk}
                          </label>
                          <select
                            id="plate-ink"
                            value={plateForm.accentInk}
                            onChange={(e) =>
                              setPlateForm({
                                ...plateForm,
                                accentInk: e.target.value as ArchivePlate['accentInk'],
                              })
                            }
                            className={`${inputClass} font-mono`}
                          >
                            {INK_OPTIONS.map((ink) => (
                              <option key={ink} value={ink}>
                                {t.admin.inks[ink]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="plate-description" className={labelClass}>
                          {t.admin.archivalNoteContext}
                        </label>
                        <textarea
                          id="plate-description"
                          rows={3}
                          required
                          minLength={10}
                          value={plateForm.description}
                          onChange={(e) =>
                            setPlateForm({ ...plateForm, description: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] focus:border-[#dc2626]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="min-h-[40px] px-5 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 transition-colors"
                      >
                        {saving
                          ? t.admin.saving
                          : editingPlateId === 'new'
                            ? t.admin.savePlateSqlite
                            : t.admin.updatePlate}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPlateId(null)}
                        className="min-h-[40px] px-4 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white border border-white/15"
                      >
                        {t.admin.cancel}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    {/* Search & Filter */}
                    <div className="flex flex-col sm:flex-row gap-3">
                      <search className="relative flex-1">
                        <label htmlFor="admin-plate-search" className="sr-only">
                          {t.admin.filterPlatesSr}
                        </label>
                        <Search
                          className="w-4 h-4 text-[#9b98a1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="admin-plate-search"
                          type="search"
                          enterKeyHint="search"
                          value={plateSearch}
                          onChange={(e) => setPlateSearch(e.target.value)}
                          placeholder={t.admin.filterPlatesPlaceholder}
                          className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] placeholder:text-[#8e8b94] focus:border-[#dc2626]"
                        />
                      </search>
                      <label htmlFor="admin-cluster-filter" className="sr-only">
                        {t.admin.filterClusterSr}
                      </label>
                      <select
                        id="admin-cluster-filter"
                        value={filterCluster}
                        onChange={(e) => setFilterCluster(e.target.value)}
                        className="min-h-[40px] px-3 py-2 text-xs font-mono bg-[#09090d] border border-white/15 text-[#e4e1d8] focus:border-[#dc2626]"
                      >
                        <option value="all">{t.admin.allStrains(clusters.length)}</option>
                        {clusters.map((c) => {
                          const locC = getLocalizedClusterField(
                            c,
                            DEFAULT_CLUSTER_MAP.get(c.id),
                            locale
                          );
                          return (
                            <option key={c.id} value={c.id}>
                              {locC.archiveLabel}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {/* Plate Rows */}
                    <div className="divide-y divide-white/10 border-t border-white/10">
                      {filteredPlates.map((plate) => {
                        const cluster = clusters.find((c) => c.id === plate.clusterId);
                        const locPlate = getLocalizedPlate(
                          plate,
                          DEFAULT_PLATE_MAP.get(plate.id),
                          locale
                        );
                        const locCluster = cluster
                          ? getLocalizedClusterField(
                              cluster,
                              DEFAULT_CLUSTER_MAP.get(cluster.id),
                              locale
                            )
                          : null;
                        return (
                          <div
                            key={plate.id}
                            className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 aspect-[3/4] shrink-0 overflow-hidden border border-white/15 bg-[#15151c]">
                                <PlateVisual plate={plate} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 font-mono text-xs text-[#9b98a1]">
                                  <span className="text-[#f87171] tabular-nums">
                                    {plate.catalogCode}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {formatPlatePublishDate(plate, locale, true)}
                                  </span>
                                  {locCluster && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate">{locCluster.archiveLabel}</span>
                                    </>
                                  )}
                                </div>
                                <div className="mt-0.5 text-sm font-medium text-[#f2f0eb] truncate">
                                  {locPlate.title}
                                </div>
                                <div className="text-xs text-[#b5b2aa] truncate">
                                  {plate.collective} — {locPlate.city}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 shrink-0">
                              {(() => {
                                const safeRowUrl = getSafeExternalUrl(plate.sourceUrl);
                                if (!safeRowUrl) return null;
                                return (
                                  <a
                                    href={safeRowUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`${t.admin.openOriginAsset}: ${locPlate.title}`}
                                    title={safeRowUrl}
                                    className="w-10 h-10 flex items-center justify-center border border-white/12 text-[#d4d1c8] hover:text-[#f87171] hover:border-[#dc2626]/60 transition-colors"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                  </a>
                                );
                              })()}
                              <button
                                type="button"
                                onClick={() => startEditPlate(plate)}
                                className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 text-xs text-[#d4d1c8] hover:text-white border border-white/15 hover:border-white/35 transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.admin.edit}</span>
                              </button>

                              {confirmDeletePlateId === plate.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleDeletePlate(plate.id)}
                                    className="min-h-[40px] px-3 py-2 text-xs font-medium text-white bg-[#dc2626] hover:bg-[#b91c1c]"
                                  >
                                    {t.admin.confirm}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeletePlateId(null)}
                                    className="min-h-[40px] px-2.5 py-2 text-xs text-[#c4c1b8] hover:text-white"
                                  >
                                    {t.admin.cancel}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePlateId(plate.id)}
                                  aria-label={t.admin.deleteAria(locPlate.title)}
                                  className="w-10 h-10 flex items-center justify-center text-[#b5b2aa] hover:text-[#f87171] border border-white/12 hover:border-[#dc2626]/60 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Series / Clusters Full CRUD */}
            {activeTab === 'clusters' && (
              <div
                id="admin-panel-clusters"
                role="tabpanel"
                aria-labelledby="admin-tab-clusters"
                className="flex-1 overflow-y-auto archival-scroll p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6"
              >
                <div className="lg:col-span-4 divide-y divide-white/10 border border-white/10 self-start">
                  {clusters.map((c) => {
                    const active = !creatingCluster && c.id === selectedEditClusterId;
                    const locC = getLocalizedClusterField(
                      c,
                      DEFAULT_CLUSTER_MAP.get(c.id),
                      locale
                    );
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCreatingCluster(false);
                          setConfirmDeleteClusterId(null);
                          setSelectedEditClusterId(c.id);
                          setStatusMessage(null);
                          setErrorMessage(null);
                        }}
                        className={`w-full min-h-[48px] px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? 'bg-[#dc2626] text-white'
                            : 'bg-[#09090d] text-[#d4d1c8] hover:bg-[#14141b]'
                        }`}
                      >
                        <div className="font-mono text-xs font-medium">{locC.archiveLabel}</div>
                        <div
                          className={`font-mono text-[0.6875rem] ${
                            active ? 'text-white/90' : 'text-[#9b98a1]'
                          }`}
                        >
                          {t.drawer.machinePrefix} {locC.machineLabel} ·{' '}
                          {t.admin.sheetsCount(c.sheetCount)}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleSaveCluster} className="lg:col-span-8 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h3 className="font-display text-2xl font-bold text-[#f2f0eb]">
                      {creatingCluster
                        ? t.admin.addClusterHeading
                        : t.admin.editClusterHeading(
                            (() => {
                              const sel = clusters.find((c) => c.id === selectedEditClusterId);
                              return sel
                                ? getLocalizedClusterField(
                                    sel,
                                    DEFAULT_CLUSTER_MAP.get(sel.id),
                                    locale
                                  ).archiveLabel
                                : clusterForm.archiveLabel;
                            })()
                          )}
                    </h3>
                    {creatingCluster && clusters.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCreatingCluster(false)}
                        className="min-h-[40px] px-3 text-xs font-mono text-[#d4d1c8] hover:text-white"
                      >
                        {t.admin.cancel}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cluster-archive-label" className={labelClass}>
                        {t.admin.archiveLabelHud}
                      </label>
                      <input
                        id="cluster-archive-label"
                        type="text"
                        required
                        value={clusterForm.archiveLabel}
                        onChange={(e) =>
                          setClusterForm({
                            ...clusterForm,
                            archiveLabel: e.target.value.toUpperCase(),
                          })
                        }
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor="cluster-machine-label" className={labelClass}>
                        {t.admin.machineLabelHud}
                      </label>
                      <input
                        id="cluster-machine-label"
                        type="text"
                        required
                        value={clusterForm.machineLabel}
                        onChange={(e) =>
                          setClusterForm({ ...clusterForm, machineLabel: e.target.value })
                        }
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="cluster-archive-title" className={labelClass}>
                        {t.admin.fullArchivalTitle}
                      </label>
                      <input
                        id="cluster-archive-title"
                        type="text"
                        required
                        value={clusterForm.archiveTitle}
                        onChange={(e) =>
                          setClusterForm({ ...clusterForm, archiveTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="cluster-origin-city" className={labelClass}>
                        {t.admin.originCityRegion}
                      </label>
                      <input
                        id="cluster-origin-city"
                        type="text"
                        required
                        value={clusterForm.originCity}
                        onChange={(e) =>
                          setClusterForm({ ...clusterForm, originCity: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="cluster-peak-year" className={labelClass}>
                        {t.admin.peakYear}
                      </label>
                      <input
                        id="cluster-peak-year"
                        type="number"
                        required
                        min={1000}
                        max={2100}
                        value={clusterForm.peakYear}
                        onChange={(e) =>
                          setClusterForm({ ...clusterForm, peakYear: Number(e.target.value) })
                        }
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="cluster-sheet-count" className={labelClass}>
                        {t.admin.clusterWorkCount}
                      </label>
                      <input
                        id="cluster-sheet-count"
                        type="number"
                        min={0}
                        max={1000000}
                        value={clusterForm.sheetCount}
                        onChange={(e) =>
                          setClusterForm({ ...clusterForm, sheetCount: Number(e.target.value) })
                        }
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="cluster-scale-radius" className={labelClass}>
                        {t.admin.clusterScale}
                      </label>
                      <input
                        id="cluster-scale-radius"
                        type="number"
                        min={1.0}
                        max={2.4}
                        step={0.05}
                        value={clusterForm.radius}
                        onChange={(e) =>
                          setClusterForm({ ...clusterForm, radius: Number(e.target.value) })
                        }
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>

                    {clusters.length > 0 && (
                      <div className="sm:col-span-2">
                        <div className={labelClass}>{t.admin.clusterConnections}</div>
                        <div className="flex flex-wrap gap-2">
                          {clusters
                            .filter((c) => creatingCluster || c.id !== selectedEditClusterId)
                            .map((other) => {
                              const checked = clusterForm.connections.includes(other.id);
                              const locOther = getLocalizedClusterField(
                                other,
                                DEFAULT_CLUSTER_MAP.get(other.id),
                                locale
                              );
                              return (
                                <label
                                  key={other.id}
                                  htmlFor={`conn-${other.id}`}
                                  className={`min-h-[40px] px-3 py-1.5 border font-mono text-[0.6875rem] flex items-center gap-2 cursor-pointer transition-colors ${
                                    checked
                                      ? 'border-[#dc2626] bg-[#dc2626]/20 text-white'
                                      : 'border-white/12 bg-[#09090d] text-[#d4d1c8] hover:border-white/30'
                                  }`}
                                >
                                  <input
                                    id={`conn-${other.id}`}
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleClusterConnection(other.id)}
                                    className="w-3.5 h-3.5 accent-[#dc2626]"
                                  />
                                  <span>{locOther.archiveLabel}</span>
                                </label>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label htmlFor="cluster-summary" className={labelClass}>
                        {t.admin.strainSummary}
                      </label>
                      <textarea
                        id="cluster-summary"
                        rows={3}
                        required
                        minLength={5}
                        value={clusterForm.summary}
                        onChange={(e) =>
                          setClusterForm({ ...clusterForm, summary: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] focus:border-[#dc2626]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="cluster-divergence" className={labelClass}>
                        {t.admin.taxonomyDivergenceNote}
                      </label>
                      <textarea
                        id="cluster-divergence"
                        rows={3}
                        required
                        value={clusterForm.taxonomyDivergence}
                        onChange={(e) =>
                          setClusterForm({
                            ...clusterForm,
                            taxonomyDivergence: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] focus:border-[#dc2626]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[40px] px-5 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 transition-colors"
                    >
                      {saving
                        ? t.admin.updating
                        : creatingCluster
                          ? t.admin.createClusterBtn
                          : t.admin.saveStrainMetadata}
                    </button>

                    {!creatingCluster && selectedEditClusterId && (
                      confirmDeleteClusterId === selectedEditClusterId ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDeleteCluster(selectedEditClusterId)}
                            className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c]"
                          >
                            {t.admin.confirmDeleteClusterBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteClusterId(null)}
                            className="min-h-[40px] px-3 py-2 text-xs text-[#d4d1c8] hover:text-white border border-white/15"
                          >
                            {t.admin.cancel}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteClusterId(selectedEditClusterId)}
                          className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs text-[#f87171] hover:text-white border border-[#dc2626]/40 hover:bg-[#dc2626] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.admin.deleteClusterBtn}</span>
                        </button>
                      )
                    )}
                  </div>
                </form>
              </div>
            )}

            {/* Tab 3: Archive Profile, Timeline Settings & Collection Portability */}
            {activeTab === 'settings' && (
              <div
                id="admin-panel-settings"
                role="tabpanel"
                aria-labelledby="admin-tab-settings"
                className="flex-1 overflow-y-auto archival-scroll p-4 sm:p-6 space-y-6 sm:space-y-8"
              >
                {/* Collection Portability & Starter Templates */}
                <section className="p-4 sm:p-5 border border-white/12 bg-[#101016] space-y-5">
                  <div className="space-y-3 border-b border-white/10 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-display text-2xl font-bold text-[#f2f0eb]">
                        {t.admin.collectionToolsHeading}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleExportJson}
                          className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#f2f0eb] bg-[#14141c] border border-white/15 hover:border-white/40 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.admin.exportArchiveBtn}</span>
                        </button>

                        <input
                          ref={importInputRef}
                          type="file"
                          accept="application/json,.json"
                          onChange={handleImportFile}
                          className="sr-only"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => importInputRef.current?.click()}
                          className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#f2f0eb] bg-[#14141c] border border-white/15 hover:border-white/40 disabled:opacity-50 transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.admin.importArchiveBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleExportOkf}
                          className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#f2f0eb] bg-[#14141c] border border-[#dc2626]/45 hover:border-[#dc2626] transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
                          <span>{t.admin.exportOkfBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExportDublinCore('jsonld')}
                          className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#f2f0eb] bg-[#14141c] border border-white/15 hover:border-white/40 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
                          <span>{t.admin.exportDublinCoreBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExportDublinCore('xml')}
                          className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#d4d1c8] bg-[#14141c] border border-white/15 hover:text-white hover:border-white/40 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.admin.exportDublinCoreXmlBtn}</span>
                        </button>

                        <input
                          ref={importOkfInputRef}
                          type="file"
                          accept=".zip,application/zip,.md,text/markdown"
                          multiple
                          onChange={handleImportOkf}
                          className="sr-only"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => importOkfInputRef.current?.click()}
                          className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#09090b] bg-[#f2f0eb] hover:bg-white disabled:opacity-50 transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.admin.importOkfBtn}</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-[0.6875rem] font-mono text-[#9b98a1]">
                      {t.admin.okfBundleHint}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                    <div className="space-y-2.5">
                      <div className="font-mono text-xs font-medium text-[#f2f0eb]">
                        {t.admin.blankStarterHeading}
                      </div>
                      <p className="text-xs leading-relaxed text-[#b5b2aa]">
                        {t.admin.blankStarterDesc}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <label htmlFor="blank-starter-title" className="sr-only">
                          {t.admin.blankStarterTitlePlaceholder}
                        </label>
                        <input
                          id="blank-starter-title"
                          type="text"
                          value={blankTitleInput}
                          onChange={(e) => setBlankTitleInput(e.target.value)}
                          placeholder={t.admin.blankStarterTitlePlaceholder}
                          className="w-full sm:flex-1 min-w-0 sm:min-w-[200px] min-h-[40px] px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] placeholder:text-[#8e8b94] focus:border-[#dc2626]"
                        />
                        {confirmCollectionAction === 'blank' ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={handleBlankStarter}
                              className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c]"
                            >
                              {t.admin.confirmBlankStarter}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCollectionAction(null)}
                              className="min-h-[40px] px-2.5 py-2 text-xs text-[#d4d1c8] border border-white/15"
                            >
                              {t.admin.cancel}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCollectionAction('blank')}
                            className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#f87171] border border-[#dc2626]/50 hover:bg-[#dc2626] hover:text-white transition-colors"
                          >
                            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.admin.blankStarterBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="lg:border-l lg:border-white/10 lg:pl-5 flex flex-col justify-between gap-3">
                      <div className="font-mono text-xs text-[#9b98a1]">
                        {t.admin.collectionStats(
                          summary.clusterCount,
                          plates.length,
                          summary.spanStart,
                          summary.spanEnd
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {confirmCollectionAction === 'showcase' ? (
                          <>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={handleResetShowcase}
                              className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c]"
                            >
                              {t.admin.confirmResetShowcase}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCollectionAction(null)}
                              className="min-h-[40px] px-3 py-2 text-xs text-[#d4d1c8] border border-white/15"
                            >
                              {t.admin.cancel}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCollectionAction('showcase')}
                            className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#d4d1c8] hover:text-white border border-white/15 hover:border-white/35 transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.admin.resetShowcaseBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Archive Identity, About Copy & Timeline Span Form */}
                <form onSubmit={handleSaveSettings} className="space-y-6">
                  <div className="border-b border-white/10 pb-3">
                    <h3 className="font-display text-2xl font-bold text-[#f2f0eb]">
                      {t.admin.archiveIdentityHeading}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="settings-site-title" className={labelClass}>
                        {t.admin.siteTitleLabel}
                      </label>
                      <input
                        id="settings-site-title"
                        type="text"
                        required
                        value={settingsForm.siteTitle}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, siteTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="settings-curator-name" className={labelClass}>
                        {t.admin.curatorNameLabel}
                      </label>
                      <input
                        id="settings-curator-name"
                        type="text"
                        required
                        value={settingsForm.curatorName}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, curatorName: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="settings-subtitle-en" className={labelClass}>
                        {t.admin.subtitleEnLabel}
                      </label>
                      <input
                        id="settings-subtitle-en"
                        type="text"
                        required
                        value={settingsForm.subtitleEn}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, subtitleEn: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="settings-subtitle-id" className={labelClass}>
                        {t.admin.subtitleIdLabel}
                      </label>
                      <input
                        id="settings-subtitle-id"
                        type="text"
                        required
                        value={settingsForm.subtitleId}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, subtitleId: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="settings-credit-en" className={labelClass}>
                        {t.admin.sourceCreditEnLabel}
                      </label>
                      <input
                        id="settings-credit-en"
                        type="text"
                        required
                        value={settingsForm.sourceCreditEn}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, sourceCreditEn: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="settings-credit-id" className={labelClass}>
                        {t.admin.sourceCreditIdLabel}
                      </label>
                      <input
                        id="settings-credit-id"
                        type="text"
                        required
                        value={settingsForm.sourceCreditId}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, sourceCreditId: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="settings-lead-en" className={labelClass}>
                        {t.admin.aboutLeadEnLabel}
                      </label>
                      <textarea
                        id="settings-lead-en"
                        rows={3}
                        required
                        value={settingsForm.aboutLeadEn}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, aboutLeadEn: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] focus:border-[#dc2626]"
                      />
                    </div>
                    <div>
                      <label htmlFor="settings-lead-id" className={labelClass}>
                        {t.admin.aboutLeadIdLabel}
                      </label>
                      <textarea
                        id="settings-lead-id"
                        rows={3}
                        required
                        value={settingsForm.aboutLeadId}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, aboutLeadId: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] focus:border-[#dc2626]"
                      />
                    </div>

                    <div>
                      <label htmlFor="settings-body-en" className={labelClass}>
                        {t.admin.aboutBodyEnLabel}
                      </label>
                      <textarea
                        id="settings-body-en"
                        rows={3}
                        required
                        value={settingsForm.aboutBodyEn}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, aboutBodyEn: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] focus:border-[#dc2626]"
                      />
                    </div>
                    <div>
                      <label htmlFor="settings-body-id" className={labelClass}>
                        {t.admin.aboutBodyIdLabel}
                      </label>
                      <textarea
                        id="settings-body-id"
                        rows={3}
                        required
                        value={settingsForm.aboutBodyId}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, aboutBodyId: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] focus:border-[#dc2626]"
                      />
                    </div>
                  </div>

                  {/* Timeline Year Span & Editable Milestones */}
                  <div className="pt-4 border-t border-white/10 space-y-4">
                    <h4 className="font-display text-xl font-bold text-[#f2f0eb]">
                      {t.admin.timelineSpanHeading}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="settings-span-start" className={labelClass}>
                          {t.admin.spanStartLabel}
                        </label>
                        <input
                          id="settings-span-start"
                          type="number"
                          min={1000}
                          max={2100}
                          required
                          value={settingsForm.spanStart}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              spanStart: Number(e.target.value),
                            })
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="settings-span-end" className={labelClass}>
                          {t.admin.spanEndLabel}
                        </label>
                        <input
                          id="settings-span-end"
                          type="number"
                          min={1000}
                          max={2100}
                          required
                          value={settingsForm.spanEnd}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              spanEnd: Number(e.target.value),
                            })
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="settings-default-year" className={labelClass}>
                          {t.admin.defaultYearLabel}
                        </label>
                        <input
                          id="settings-default-year"
                          type="number"
                          min={1000}
                          max={2100}
                          required
                          value={settingsForm.defaultYear}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              defaultYear: Number(e.target.value),
                            })
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="font-mono text-xs text-[#d4d1c8]">
                        {t.admin.milestonesHeading} ({settingsForm.milestones.length})
                      </span>
                      <button
                        type="button"
                        onClick={addMilestone}
                        className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs text-[#f2f0eb] border border-white/15 hover:border-white/35"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.admin.addMilestoneBtn}</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {settingsForm.milestones.map((m, idx) => (
                        <div
                          key={`${idx}-${m.year}`}
                          className="p-3 border border-white/10 bg-[#09090d] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                        >
                          <div className="sm:col-span-2">
                            <label htmlFor={`ms-year-${idx}`} className={labelClass}>
                              {t.admin.milestoneYear}
                            </label>
                            <input
                              id={`ms-year-${idx}`}
                              type="number"
                              min={1000}
                              max={2100}
                              value={m.year}
                              onChange={(e) =>
                                updateMilestone(idx, { year: Number(e.target.value) })
                              }
                              className={`${inputClass} font-mono tabular-nums`}
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label htmlFor={`ms-label-en-${idx}`} className={labelClass}>
                              {t.admin.milestoneLabelEn}
                            </label>
                            <input
                              id={`ms-label-en-${idx}`}
                              type="text"
                              value={m.label}
                              onChange={(e) =>
                                updateMilestone(idx, { label: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label htmlFor={`ms-label-id-${idx}`} className={labelClass}>
                              {t.admin.milestoneLabelId}
                            </label>
                            <input
                              id={`ms-label-id-${idx}`}
                              type="text"
                              value={m.labelId ?? ''}
                              onChange={(e) =>
                                updateMilestone(idx, { labelId: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="sm:col-span-2 flex justify-end">
                            <button
                              type="button"
                              disabled={settingsForm.milestones.length <= 1}
                              onClick={() => removeMilestone(idx)}
                              className="min-h-[40px] px-3 py-2 text-xs text-[#f87171] hover:text-white border border-white/12 disabled:opacity-30"
                            >
                              {t.admin.removeMilestoneBtn}
                            </button>
                          </div>
                          <div className="sm:col-span-6">
                            <label htmlFor={`ms-ctx-en-${idx}`} className={labelClass}>
                              {t.admin.milestoneContextEn}
                            </label>
                            <input
                              id={`ms-ctx-en-${idx}`}
                              type="text"
                              value={m.context}
                              onChange={(e) =>
                                updateMilestone(idx, { context: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <label htmlFor={`ms-ctx-id-${idx}`} className={labelClass}>
                              {t.admin.milestoneContextId}
                            </label>
                            <input
                              id={`ms-ctx-id-${idx}`}
                              type="text"
                              value={m.contextId ?? ''}
                              onChange={(e) =>
                                updateMilestone(idx, { contextId: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[40px] px-5 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 transition-colors"
                  >
                    {saving ? t.admin.saving : t.admin.saveSettingsBtn}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </NativeDialog>
  );
};
