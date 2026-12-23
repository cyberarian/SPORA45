import type {
  ArchivePlate,
  ArchiveProfile,
  ProceduralMotif,
  StrainCluster,
} from '../data/reformasiArchive';

export interface ArchiveSummaryData {
  clusterCount: number;
  totalSheets: number;
  datedSheets: number;
  undatedSheets: number;
  spanStart: number;
  spanEnd: number;
  sourceCredit: string;
}

export interface ArchiveResponse {
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  summary: ArchiveSummaryData;
  profile: ArchiveProfile;
}

export interface AdminStatusResponse {
  configured: boolean;
  mode: 'env' | 'database' | 'unclaimed';
  usernameHint?: string;
  authenticated: boolean;
  username: string | null;
}

export interface AdminSessionResponse {
  token: string;
  username: string;
  expiresAt: number;
}

export interface PlateFormPayload {
  clusterId: string;
  catalogCode: string;
  title: string;
  sloganId: string;
  sloganEn: string;
  year: number | null;
  month?: number | null;
  dated: boolean;
  city: string;
  collective: string;
  medium: string;
  dimensions: string;
  repository: string;
  rightsUri?: string;
  sourceUrl?: string;
  description: string;
  imagePath?: string;
  proceduralMotif: ProceduralMotif;
  accentInk: ArchivePlate['accentInk'];
}

export interface ClusterUpdatePayload {
  archiveLabel: string;
  archiveTitle: string;
  machineLabel: string;
  originCity: string;
  peakYear: number;
  summary: string;
  taxonomyDivergence: string;
  sheetCount?: number;
  radius?: number;
  connections?: string[];
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return payload as T;
}

export async function fetchArchive(): Promise<ArchiveResponse> {
  const res = await fetch('/api/archive');
  return parseJsonOrThrow<ArchiveResponse>(res);
}

export async function fetchAdminStatus(token: string | null): Promise<AdminStatusResponse> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch('/api/admin/status', { headers });
  return parseJsonOrThrow<AdminStatusResponse>(res);
}

export async function setupInitialAdmin(
  username: string,
  password: string
): Promise<AdminSessionResponse> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJsonOrThrow<AdminSessionResponse>(res);
}

export async function loginAdminRequest(
  username: string,
  password: string
): Promise<AdminSessionResponse> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJsonOrThrow<AdminSessionResponse>(res);
}

export async function logoutAdminRequest(token: string | null): Promise<void> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  await fetch('/api/admin/logout', { method: 'POST', headers }).catch(() => undefined);
}

export async function listUploadedImages(token: string): Promise<string[]> {
  const res = await fetch('/api/uploads', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonOrThrow<{ files: string[] }>(res);
  return data.files;
}

export async function uploadArtworkImage(
  token: string,
  file: File
): Promise<{ url: string; filename: string; sizeBytes: number }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ filename: file.name, dataUrl }),
  });
  return parseJsonOrThrow(res);
}

export async function deleteUploadedImageApi(
  token: string,
  filename: string
): Promise<{ deleted: string; files: string[] }> {
  const cleanName = filename.replace(/^\/uploads\//, '');
  const res = await fetch(`/api/uploads/${encodeURIComponent(cleanName)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return parseJsonOrThrow(res);
}

export async function createPlateApi(
  token: string,
  data: PlateFormPayload
): Promise<{ plate: ArchivePlate; clusters: StrainCluster[]; summary: ArchiveSummaryData }> {
  const res = await fetch('/api/plates', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  return parseJsonOrThrow(res);
}

export async function updatePlateApi(
  token: string,
  id: string,
  data: PlateFormPayload
): Promise<{ plate: ArchivePlate; clusters: StrainCluster[]; summary: ArchiveSummaryData }> {
  const res = await fetch(`/api/plates/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  return parseJsonOrThrow(res);
}

export async function deletePlateApi(
  token: string,
  id: string
): Promise<{ deletedId: string; clusters: StrainCluster[]; summary: ArchiveSummaryData }> {
  const res = await fetch(`/api/plates/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return parseJsonOrThrow(res);
}

export async function createClusterApi(
  token: string,
  data: ClusterUpdatePayload
): Promise<{ cluster: StrainCluster; clusters: StrainCluster[]; summary: ArchiveSummaryData }> {
  const res = await fetch('/api/clusters', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  return parseJsonOrThrow(res);
}

export async function updateClusterApi(
  token: string,
  id: string,
  data: ClusterUpdatePayload
): Promise<{ cluster: StrainCluster; clusters: StrainCluster[]; summary: ArchiveSummaryData }> {
  const res = await fetch(`/api/clusters/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  return parseJsonOrThrow(res);
}

export async function deleteClusterApi(
  token: string,
  id: string
): Promise<{
  deletedId: string;
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  summary: ArchiveSummaryData;
}> {
  const res = await fetch(`/api/clusters/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return parseJsonOrThrow(res);
}

export async function updateArchiveSettingsApi(
  token: string,
  data: ArchiveProfile
): Promise<{ profile: ArchiveProfile; summary: ArchiveSummaryData }> {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  return parseJsonOrThrow(res);
}

export async function importArchiveCollectionApi(
  token: string,
  payload:
    | { mode: 'reset-showcase' }
    | { mode: 'blank-starter'; siteTitle?: string; curatorName?: string }
    | {
        mode?: 'custom';
        profile: ArchiveProfile;
        clusters: StrainCluster[];
        plates: ArchivePlate[];
      }
): Promise<ArchiveResponse> {
  const res = await fetch('/api/archive/import', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<ArchiveResponse>(res);
}

export async function exportOkfBundleBlob(): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch('/api/archive/export-okf');
  if (!res.ok) {
    throw new Error('Failed to export OKF v0.3 bundle.');
  }
  const cd = res.headers.get('content-disposition') || '';
  const match = /filename="([^"]+)"/.exec(cd);
  const filename = match?.[1] || 'spora-okf-v0.3.zip';
  const blob = await res.blob();
  return { blob, filename };
}

export async function importOkfBundleApi(
  token: string,
  payload:
    | { zipDataUrl: string }
    | { files: Array<{ path: string; content: string }> }
): Promise<ArchiveResponse> {
  const res = await fetch('/api/archive/import-okf', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<ArchiveResponse>(res);
}

export async function exportDublinCoreBundleBlob(
  format: 'jsonld' | 'xml' = 'jsonld'
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch(`/api/archive/export-dublincore?format=${encodeURIComponent(format)}`);
  if (!res.ok) {
    throw new Error('Failed to export Dublin Core / Schema.org metadata.');
  }
  const cd = res.headers.get('content-disposition') || '';
  const match = /filename="([^"]+)"/.exec(cd);
  const defaultName =
    format === 'xml' ? 'spora-dublin-core.xml' : 'spora-dublin-core.jsonld';
  const filename = match?.[1] || defaultName;
  const blob = await res.blob();
  return { blob, filename };
}
