import { StudioConfig } from '../types/plugin';

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Your Google Drive session expired. Please sign in again to continue.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export interface DrivePickedFolder {
  id: string;
  name: string;
  url?: string;
}

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType?: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export interface DriveFolderInspection {
  manifestFile: DriveFileSummary | null;
  latestZipFile: DriveFileSummary | null;
  archiveFiles: DriveFileSummary[];
  archivedFolder: DriveFileSummary | null;
  archivedSubfolderFiles: DriveFileSummary[];
}

export type PublishStepKey =
  | 'manifest-reserve'
  | 'compile-hash'
  | 'archive-old'
  | 'upload-zip'
  | 'update-manifest';

export interface ArchivedMoveSummary {
  id: string;
  name: string;
  previousName: string;
}

export interface DrivePublishResult {
  version: string;
  manifestFileId: string;
  manifestUrl: string;
  manifestWebLink: string;
  latestZipFileId: string;
  latestZipDownloadUrl: string;
  latestZipWebLink: string;
  archiveFileId: string;
  archiveFileName: string;
  archiveWebLink: string;
  archivedFolderId: string;
  archivedFolderWebLink: string;
  movedToArchived: ArchivedMoveSummary[];
  skippedArchiveMoves: string[];
  sha256: string;
  zipSizeBytes: number;
  publishedAt: string;
}

export interface NormalizedDriveUrl {
  normalizedUrl: string;
  converted: boolean;
  fileId: string;
  isValidDriveUrl: boolean;
}

const ALLOWED_DRIVE_HOSTS = new Set([
  'drive.google.com',
  'drive.usercontent.google.com',
  'docs.google.com',
]);

const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{10,128}$/;

export function buildDriveDownloadUrl(fileId: string): string {
  return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
}

/**
 * Normalizes any standard Google Drive share link (e.g. /file/d/<ID>/view, /open?id=<ID>,
 * /uc?id=<ID>) into the canonical HTTPS direct-download URL required by WordPress.
 */
export function normalizeGoogleDriveUrl(rawInput: string): NormalizedDriveUrl {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { normalizedUrl: '', converted: false, fileId: '', isValidDriveUrl: false };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { normalizedUrl: trimmed, converted: false, fileId: '', isValidDriveUrl: false };
  }

  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== 'https:' || !ALLOWED_DRIVE_HOSTS.has(host)) {
    return { normalizedUrl: trimmed, converted: false, fileId: '', isValidDriveUrl: false };
  }

  let fileId = '';
  const pathMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,128})(?:\/|$)/);
  if (pathMatch?.[1]) {
    fileId = pathMatch[1];
  } else {
    const queryId = parsed.searchParams.get('id')?.trim() || '';
    if (DRIVE_FILE_ID_REGEX.test(queryId)) {
      fileId = queryId;
    }
  }

  if (!fileId || !DRIVE_FILE_ID_REGEX.test(fileId)) {
    return { normalizedUrl: trimmed, converted: false, fileId: '', isValidDriveUrl: false };
  }

  const canonical = buildDriveDownloadUrl(fileId);
  return {
    normalizedUrl: canonical,
    converted: canonical !== trimmed,
    fileId,
    isValidDriveUrl: true,
  };
}

export function buildDriveFolderWebUrl(folderId: string): string {
  return `https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}`;
}

export function buildDriveFileWebUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function driveFetch(
  accessToken: string,
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${accessToken}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }
  return res;
}

async function parseDriveError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    const msg = data?.error?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  } catch {
    // ignore non-JSON body
  }
  return `${fallback} (HTTP ${res.status})`;
}

// Dynamically load Google API Picker script on demand
let pickerLoaderPromise: Promise<void> | null = null;

function loadGooglePickerApi(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Picker requires a browser environment.'));
  }
  const win = window as unknown as {
    gapi?: { load: (lib: string, cb: { callback: () => void; onerror: () => void }) => void };
    google?: { picker?: unknown };
  };
  if (win.google?.picker) {
    return Promise.resolve();
  }
  if (pickerLoaderPromise) return pickerLoaderPromise;

  pickerLoaderPromise = new Promise<void>((resolve, reject) => {
    const loadPickerModule = () => {
      if (!win.gapi) {
        pickerLoaderPromise = null;
        reject(new Error('Unable to initialize Google Picker script.'));
        return;
      }
      win.gapi.load('picker', {
        callback: () => resolve(),
        onerror: () => {
          pickerLoaderPromise = null;
          reject(new Error('Failed to load Google Drive Folder Picker.'));
        },
      });
    };

    if (win.gapi) {
      loadPickerModule();
      return;
    }

    const existing = document.querySelector('script[src="https://apis.google.com/js/api.js"]');
    if (existing) {
      existing.addEventListener('load', loadPickerModule, { once: true });
      existing.addEventListener(
        'error',
        () => {
          pickerLoaderPromise = null;
          reject(new Error('Failed to load Google APIs script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.onload = loadPickerModule;
    script.onerror = () => {
      pickerLoaderPromise = null;
      reject(new Error('Failed to load Google APIs script. Check your network connection.'));
    };
    document.head.appendChild(script);
  });

  return pickerLoaderPromise;
}

export async function openDriveFolderPicker(
  accessToken: string
): Promise<DrivePickedFolder | null> {
  await loadGooglePickerApi();

  return new Promise<DrivePickedFolder | null>((resolve, reject) => {
    try {
      const win = window as unknown as {
        google?: {
          picker?: {
            ViewId: { FOLDERS: unknown };
            Action: { PICKED: string; CANCEL: string };
            DocsView: new (viewId: unknown) => {
              setIncludeFolders: (v: boolean) => unknown;
              setSelectFolderEnabled: (v: boolean) => unknown;
              setMimeTypes: (m: string) => unknown;
            };
            PickerBuilder: new () => {
              addView: (v: unknown) => unknown;
              setOAuthToken: (t: string) => unknown;
              setTitle: (t: string) => unknown;
              setCallback: (cb: (data: { action?: string; docs?: Array<{ id?: string; name?: string; url?: string }> }) => void) => unknown;
              setOrigin: (o: string) => unknown;
              build: () => { setVisible: (v: boolean) => void };
            };
          };
        };
      };

      const pickerNs = win.google?.picker;
      if (!pickerNs) {
        reject(new Error('Google Drive Folder Picker is not ready. Please try again.'));
        return;
      }

      const ancestorOrigins = window.location.ancestorOrigins;
      const pickerOrigin =
        ancestorOrigins && ancestorOrigins.length > 0
          ? ancestorOrigins[ancestorOrigins.length - 1]
          : window.location.origin;

      const folderView = new pickerNs.DocsView(pickerNs.ViewId.FOLDERS);
      folderView.setIncludeFolders(true);
      folderView.setSelectFolderEnabled(true);
      folderView.setMimeTypes('application/vnd.google-apps.folder');

      const builder = new pickerNs.PickerBuilder();
      builder.addView(folderView);
      builder.setOAuthToken(accessToken);
      builder.setTitle('Select Google Drive Release Folder');
      builder.setOrigin(pickerOrigin);
      builder.setCallback((data) => {
        if (data.action === pickerNs.Action.PICKED && Array.isArray(data.docs) && data.docs[0]?.id) {
          const picked = data.docs[0];
          resolve({
            id: picked.id!,
            name: picked.name || 'Selected Drive Folder',
            url: picked.url || buildDriveFolderWebUrl(picked.id!),
          });
        } else if (data.action === pickerNs.Action.CANCEL) {
          resolve(null);
        }
      });

      const picker = builder.build();
      picker.setVisible(true);
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Unable to open Google Drive Folder Picker.'));
    }
  });
}

export async function createDriveReleaseFolder(
  accessToken: string,
  folderName: string
): Promise<DrivePickedFolder> {
  const cleanName = folderName.trim() || 'BlockCraft Pro Releases';
  const res = await driveFetch(
    accessToken,
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cleanName,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  if (!res.ok) {
    throw new Error(await parseDriveError(res, 'Could not create Google Drive folder'));
  }
  const data = (await res.json()) as { id: string; name: string; webViewLink?: string };
  return {
    id: data.id,
    name: data.name,
    url: data.webViewLink || buildDriveFolderWebUrl(data.id),
  };
}

const DRIVE_FOLDER_MIME = 'application/vnd.google-apps.folder';
const ARCHIVED_FOLDER_NAME = 'Archived';

export async function inspectDriveReleaseFolder(
  accessToken: string,
  folderId: string,
  pluginSlug: string
): Promise<DriveFolderInspection> {
  const safeFolder = escapeDriveQueryValue(folderId);
  const query = `'${safeFolder}' in parents and trashed = false`;
  const url =
    'https://www.googleapis.com/drive/v3/files?q=' +
    encodeURIComponent(query) +
    '&fields=files(id,name,mimeType,modifiedTime,size,webViewLink)&orderBy=modifiedTime%20desc&pageSize=100';

  const res = await driveFetch(accessToken, url);
  if (!res.ok) {
    throw new Error(await parseDriveError(res, 'Unable to inspect Google Drive folder'));
  }
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  const files = Array.isArray(data.files) ? data.files : [];

  const manifestName = `${pluginSlug}-update-manifest.json`;
  const latestZipName = `${pluginSlug}-pro.zip`;
  const archivePrefix = `${pluginSlug}-pro-v`;
  const altArchivePrefix = `${pluginSlug}-v`;

  const manifestFile =
    files.find((f) => f.mimeType !== DRIVE_FOLDER_MIME && f.name === manifestName) ?? null;
  const latestZipFile =
    files.find((f) => f.mimeType !== DRIVE_FOLDER_MIME && f.name === latestZipName) ?? null;
  const archiveFiles = files.filter(
    (f) =>
      f.mimeType !== DRIVE_FOLDER_MIME &&
      f.name.endsWith('.zip') &&
      (f.name.startsWith(archivePrefix) || f.name.startsWith(altArchivePrefix))
  );
  const archivedFolder =
    files.find(
      (f) =>
        f.mimeType === DRIVE_FOLDER_MIME &&
        f.name.trim().toLowerCase() === ARCHIVED_FOLDER_NAME.toLowerCase()
    ) ?? null;

  let archivedSubfolderFiles: DriveFileSummary[] = [];
  if (archivedFolder) {
    try {
      const safeArch = escapeDriveQueryValue(archivedFolder.id);
      const archQuery = `'${safeArch}' in parents and trashed = false`;
      const archUrl =
        'https://www.googleapis.com/drive/v3/files?q=' +
        encodeURIComponent(archQuery) +
        '&fields=files(id,name,mimeType,modifiedTime,size,webViewLink)&orderBy=modifiedTime%20desc&pageSize=100';
      const archRes = await driveFetch(accessToken, archUrl);
      if (archRes.ok) {
        const archData = (await archRes.json()) as { files?: DriveFileSummary[] };
        archivedSubfolderFiles = (Array.isArray(archData.files) ? archData.files : []).filter(
          (f) => f.mimeType !== DRIVE_FOLDER_MIME && f.name.endsWith('.zip')
        );
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) throw err;
    }
  }

  return {
    manifestFile,
    latestZipFile,
    archiveFiles,
    archivedFolder,
    archivedSubfolderFiles,
  };
}

async function ensureArchivedSubfolder(
  accessToken: string,
  parentFolderId: string,
  existingFolder?: DriveFileSummary | null
): Promise<DriveFileSummary> {
  if (existingFolder?.id) {
    return existingFolder;
  }

  const safeParent = escapeDriveQueryValue(parentFolderId);
  const safeName = escapeDriveQueryValue(ARCHIVED_FOLDER_NAME);
  const findQuery = `'${safeParent}' in parents and name = '${safeName}' and mimeType = '${DRIVE_FOLDER_MIME}' and trashed = false`;
  const findUrl =
    'https://www.googleapis.com/drive/v3/files?q=' +
    encodeURIComponent(findQuery) +
    '&fields=files(id,name,mimeType,webViewLink)&pageSize=5';

  const findRes = await driveFetch(accessToken, findUrl);
  if (findRes.ok) {
    const found = (await findRes.json()) as { files?: DriveFileSummary[] };
    if (Array.isArray(found.files) && found.files[0]?.id) {
      return found.files[0];
    }
  }

  const createRes = await driveFetch(
    accessToken,
    'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,webViewLink',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: ARCHIVED_FOLDER_NAME,
        mimeType: DRIVE_FOLDER_MIME,
        parents: [parentFolderId],
      }),
    }
  );
  if (!createRes.ok) {
    throw new Error(await parseDriveError(createRes, 'Could not create Archived subfolder in Google Drive'));
  }
  return (await createRes.json()) as DriveFileSummary;
}

async function moveDriveFileToFolder(params: {
  accessToken: string;
  fileId: string;
  fromFolderId: string;
  toFolderId: string;
  newName?: string;
}): Promise<DriveFileSummary> {
  const { accessToken, fileId, fromFolderId, toFolderId, newName } = params;
  const endpoint =
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}` +
    `?addParents=${encodeURIComponent(toFolderId)}` +
    `&removeParents=${encodeURIComponent(fromFolderId)}` +
    `&fields=id,name,modifiedTime,size,webViewLink`;

  const init: RequestInit = { method: 'PATCH' };
  if (newName) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify({ name: newName });
  }

  const res = await driveFetch(accessToken, endpoint, init);
  if (!res.ok) {
    throw new Error(await parseDriveError(res, `Could not move file into ${ARCHIVED_FOLDER_NAME}`));
  }
  return (await res.json()) as DriveFileSummary;
}

export async function computeSha256Hex(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function ensureUnlistedReaderPermission(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await driveFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    }
  );
  if (!res.ok) {
    throw new Error(
      await parseDriveError(res, 'Could not enable read-only link sharing for WordPress downloads')
    );
  }
}

async function uploadOrUpdateDriveFile(params: {
  accessToken: string;
  fileId?: string;
  folderId: string;
  fileName: string;
  mimeType: string;
  content: Blob | string;
}): Promise<DriveFileSummary> {
  const { accessToken, fileId, folderId, fileName, mimeType, content } = params;
  const boundary = `bc_drive_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

  const metadata = fileId
    ? { name: fileName, mimeType }
    : { name: fileName, mimeType, parents: [folderId] };

  const bodyBlob = new Blob(
    [
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
      JSON.stringify(metadata),
      `\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
      content,
      `\r\n--${boundary}--`,
    ],
    { type: `multipart/related; boundary=${boundary}` }
  );

  const endpoint = fileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=multipart&fields=id,name,modifiedTime,size,webViewLink`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,size,webViewLink';

  const res = await driveFetch(accessToken, endpoint, {
    method: fileId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: bodyBlob,
  });

  if (!res.ok) {
    throw new Error(await parseDriveError(res, `Failed to upload ${fileName} to Google Drive`));
  }

  return (await res.json()) as DriveFileSummary;
}

export interface InitializedDriveManifest {
  manifestFileId: string;
  manifestUrl: string;
  manifestWebLink: string;
}

/**
 * Creates (or links) an initial update-manifest.json in the chosen Drive folder and enables
 * read-only link sharing so the permanent HTTPS Manifest URL is available immediately before
 * the first release ZIP is published.
 */
export async function initializeDriveManifestFile(params: {
  accessToken: string;
  config: StudioConfig;
  folderId: string;
  existingManifestFileId?: string;
}): Promise<InitializedDriveManifest> {
  const { accessToken, config, folderId, existingManifestFileId } = params;
  const slug = config.pluginSlug;
  const manifestName = `${slug}-update-manifest.json`;

  if (existingManifestFileId) {
    await ensureUnlistedReaderPermission(accessToken, existingManifestFileId);
    return {
      manifestFileId: existingManifestFileId,
      manifestUrl: buildDriveDownloadUrl(existingManifestFileId),
      manifestWebLink: buildDriveFileWebUrl(existingManifestFileId),
    };
  }

  const starterManifest = JSON.stringify(
    {
      slug: `${slug}-pro`,
      name: config.pluginName,
      version: config.pluginVersion,
      tested: config.wpTestedUpTo,
      requires: config.wpRequiresAtLeast,
      requires_php: config.phpRequires,
      last_updated: new Date().toISOString(),
      status: 'initialized',
      homepage: 'https://blockcraft.local/',
    },
    null,
    2
  );

  const created = await uploadOrUpdateDriveFile({
    accessToken,
    folderId,
    fileName: manifestName,
    mimeType: 'application/json',
    content: starterManifest,
  });
  await ensureUnlistedReaderPermission(accessToken, created.id);

  return {
    manifestFileId: created.id,
    manifestUrl: buildDriveDownloadUrl(created.id),
    manifestWebLink: created.webViewLink || buildDriveFileWebUrl(created.id),
  };
}

export async function publishPluginReleaseToDrive(params: {
  accessToken: string;
  config: StudioConfig;
  targetVersion: string;
  previousPublishedVersion?: string;
  releaseNotes: string;
  folderId: string;
  folderName: string;
  keepVersionedArchives: boolean;
  existingManifestFileId?: string;
  existingLatestZipFileId?: string;
  onStep?: (step: PublishStepKey) => void;
}): Promise<DrivePublishResult> {
  const {
    accessToken,
    config,
    targetVersion,
    previousPublishedVersion,
    releaseNotes,
    folderId,
    folderName,
    keepVersionedArchives,
    existingManifestFileId,
    existingLatestZipFileId,
    onStep,
  } = params;

  const slug = config.pluginSlug;
  const manifestName = `${slug}-update-manifest.json`;
  const latestZipName = `${slug}-pro.zip`;
  const archiveFileName = `${slug}-pro-v${targetVersion}.zip`;

  // Step 1: Reserve or verify manifest file ID FIRST so its URL is baked directly into the compiled plugin ZIP
  onStep?.('manifest-reserve');
  let manifestFileId = existingManifestFileId || '';
  let manifestWebLink = '';

  const initialManifestPayload = JSON.stringify(
    {
      slug: `${slug}-pro`,
      name: config.pluginName,
      version: targetVersion,
      tested: config.wpTestedUpTo,
      requires: config.wpRequiresAtLeast,
      requires_php: config.phpRequires,
      status: 'publishing',
    },
    null,
    2
  );

  if (manifestFileId) {
    try {
      const updated = await uploadOrUpdateDriveFile({
        accessToken,
        fileId: manifestFileId,
        folderId,
        fileName: manifestName,
        mimeType: 'application/json',
        content: initialManifestPayload,
      });
      manifestFileId = updated.id;
      manifestWebLink = updated.webViewLink || buildDriveFileWebUrl(updated.id);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) throw err;
      // File may have been deleted/moved; create fresh manifest in chosen folder
      manifestFileId = '';
    }
  }

  if (!manifestFileId) {
    const created = await uploadOrUpdateDriveFile({
      accessToken,
      folderId,
      fileName: manifestName,
      mimeType: 'application/json',
      content: initialManifestPayload,
    });
    manifestFileId = created.id;
    manifestWebLink = created.webViewLink || buildDriveFileWebUrl(created.id);
  }
  await ensureUnlistedReaderPermission(accessToken, manifestFileId);
  const manifestUrl = buildDriveDownloadUrl(manifestFileId);

  // Step 2: Compile the plugin ZIP with the permanent Manifest URL baked in & compute SHA-256
  onStep?.('compile-hash');
  const publishConfig: StudioConfig = {
    ...config,
    pluginVersion: targetVersion,
    updater: {
      ...config.updater,
      enabled: true,
      driveFolderId: folderId,
      driveFolderName: folderName,
      manifestFileId,
      manifestUrl,
      keepVersionedArchives,
      releaseNotes,
    },
  };

  const { buildPluginZipBlob } = await import('../compiler/pluginPackageCompiler');
  const zipBlob = await buildPluginZipBlob(publishConfig);
  const sha256 = await computeSha256Hex(zipBlob);

  // Step 3: Move older plugin ZIP versions from the root release folder into the "Archived" subfolder
  onStep?.('archive-old');
  let archivedFolderId = '';
  let archivedFolderWebLink = '';
  const movedToArchived: ArchivedMoveSummary[] = [];
  const skippedArchiveMoves: string[] = [];
  let effectiveLatestZipFileId = existingLatestZipFileId || '';

  const liveInspection = await inspectDriveReleaseFolder(accessToken, folderId, slug);
  if (liveInspection.archivedFolder) {
    archivedFolderId = liveInspection.archivedFolder.id;
    archivedFolderWebLink =
      liveInspection.archivedFolder.webViewLink || buildDriveFolderWebUrl(liveInspection.archivedFolder.id);
  }
  if (!effectiveLatestZipFileId && liveInspection.latestZipFile?.id) {
    effectiveLatestZipFileId = liveInspection.latestZipFile.id;
  }

  const oldRootVersionedZips = liveInspection.archiveFiles.filter(
    (f) => f.name !== archiveFileName
  );
  const prevVer = (previousPublishedVersion || '').trim();
  const prevVersionedName = prevVer ? `${slug}-pro-v${prevVer}.zip` : '';
  const alreadyHasPrevVersionedCopy = Boolean(
    prevVersionedName &&
      (oldRootVersionedZips.some((f) => f.name === prevVersionedName) ||
        liveInspection.archivedSubfolderFiles.some((f) => f.name === prevVersionedName))
  );

  // Move previous blockcraft-pro.zip into Archived/ if we don't already have a versioned archive for it
  const shouldMovePreviousLatestZip = Boolean(
    liveInspection.latestZipFile?.id &&
      (!prevVer || prevVer !== targetVersion) &&
      !alreadyHasPrevVersionedCopy
  );

  if (oldRootVersionedZips.length > 0 || shouldMovePreviousLatestZip) {
    const archivedFolder = await ensureArchivedSubfolder(
      accessToken,
      folderId,
      liveInspection.archivedFolder
    );
    archivedFolderId = archivedFolder.id;
    archivedFolderWebLink =
      archivedFolder.webViewLink || buildDriveFolderWebUrl(archivedFolder.id);

    const existingNamesInArchived = new Set(
      liveInspection.archivedSubfolderFiles.map((f) => f.name.toLowerCase())
    );

    for (const oldZip of oldRootVersionedZips) {
      try {
        const moved = await moveDriveFileToFolder({
          accessToken,
          fileId: oldZip.id,
          fromFolderId: folderId,
          toFolderId: archivedFolder.id,
        });
        existingNamesInArchived.add(moved.name.toLowerCase());
        movedToArchived.push({
          id: moved.id,
          name: moved.name,
          previousName: oldZip.name,
        });
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) throw err;
        skippedArchiveMoves.push(oldZip.name);
      }
    }

    if (shouldMovePreviousLatestZip && liveInspection.latestZipFile) {
      const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
      let archivedName = prevVer
        ? `${slug}-pro-v${prevVer}.zip`
        : `${slug}-pro-archived-${stamp}.zip`;
      if (existingNamesInArchived.has(archivedName.toLowerCase())) {
        archivedName = prevVer
          ? `${slug}-pro-v${prevVer}-${stamp}.zip`
          : `${slug}-pro-archived-${stamp}.zip`;
      }
      try {
        const movedLatest = await moveDriveFileToFolder({
          accessToken,
          fileId: liveInspection.latestZipFile.id,
          fromFolderId: folderId,
          toFolderId: archivedFolder.id,
          newName: archivedName,
        });
        movedToArchived.push({
          id: movedLatest.id,
          name: movedLatest.name,
          previousName: liveInspection.latestZipFile.name,
        });
        // Upload a fresh blockcraft-pro.zip in the root folder for the new release
        effectiveLatestZipFileId = '';
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) throw err;
        skippedArchiveMoves.push(liveInspection.latestZipFile.name);
      }
    }
  }

  // Step 4: Upload/update stable latest ZIP (+ optional versioned archive copy)
  onStep?.('upload-zip');
  let latestZipFile: DriveFileSummary | null = null;
  if (effectiveLatestZipFileId) {
    try {
      latestZipFile = await uploadOrUpdateDriveFile({
        accessToken,
        fileId: effectiveLatestZipFileId,
        folderId,
        fileName: latestZipName,
        mimeType: 'application/zip',
        content: zipBlob,
      });
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) throw err;
      latestZipFile = null;
    }
  }
  if (!latestZipFile) {
    latestZipFile = await uploadOrUpdateDriveFile({
      accessToken,
      folderId,
      fileName: latestZipName,
      mimeType: 'application/zip',
      content: zipBlob,
    });
  }
  await ensureUnlistedReaderPermission(accessToken, latestZipFile.id);

  let archiveFileId = '';
  let archiveWebLink = '';
  if (keepVersionedArchives) {
    const existingSameVer = liveInspection.archiveFiles.find((f) => f.name === archiveFileName);
    const archived = await uploadOrUpdateDriveFile({
      accessToken,
      fileId: existingSameVer?.id,
      folderId,
      fileName: archiveFileName,
      mimeType: 'application/zip',
      content: zipBlob,
    });
    archiveFileId = archived.id;
    archiveWebLink = archived.webViewLink || buildDriveFileWebUrl(archived.id);
  }

  // Step 5: Publish final manifest JSON with download URL + SHA-256 checksum + changelog
  onStep?.('update-manifest');
  const publishedAt = new Date().toISOString();
  const latestZipDownloadUrl = buildDriveDownloadUrl(latestZipFile.id);
  const cleanNotes =
    releaseNotes.trim() || `Release ${targetVersion} published from BlockCraft Pro Studio.`;

  const finalManifest = {
    slug: `${slug}-pro`,
    name: config.pluginName,
    version: targetVersion,
    tested: config.wpTestedUpTo,
    requires: config.wpRequiresAtLeast,
    requires_php: config.phpRequires,
    last_updated: publishedAt,
    download_url: latestZipDownloadUrl,
    sha256,
    zip_size_bytes: zipBlob.size,
    homepage: 'https://blockcraft.local/',
    sections: {
      description: `Unified WordPress ${config.wpTestedUpTo} suite with 73 live Gutenberg Block API v3 blocks (50 Essential Blocks + 23 Unique BlockCraft blocks with 3-Tab General/Style/Advanced Inspector), Responsive Mega Menu, Block Manager, Lazy Blocks Pro, Flat-File Snippets, Block Animations, Frontend Performance Controls, and Google Drive Auto-Updates.`,
      changelog: `<h4>${targetVersion} (${publishedAt.slice(0, 10)})</h4><p>${cleanNotes
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br />')}</p>`,
    },
  };

  const finalizedManifest = await uploadOrUpdateDriveFile({
    accessToken,
    fileId: manifestFileId,
    folderId,
    fileName: manifestName,
    mimeType: 'application/json',
    content: JSON.stringify(finalManifest, null, 2),
  });

  return {
    version: targetVersion,
    manifestFileId: finalizedManifest.id,
    manifestUrl,
    manifestWebLink: finalizedManifest.webViewLink || manifestWebLink,
    latestZipFileId: latestZipFile.id,
    latestZipDownloadUrl,
    latestZipWebLink: latestZipFile.webViewLink || buildDriveFileWebUrl(latestZipFile.id),
    archiveFileId,
    archiveFileName: keepVersionedArchives ? archiveFileName : '',
    archiveWebLink,
    archivedFolderId,
    archivedFolderWebLink,
    movedToArchived,
    skippedArchiveMoves,
    sha256,
    zipSizeBytes: zipBlob.size,
    publishedAt,
  };
}
