import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Archive,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Copy,
  ExternalLink,
  FileArchive,
  FileJson,
  FolderOpen,
  FolderPlus,
  GitBranch,
  Link2,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { StudioConfig, UpdateSource } from '../types/plugin';
import { GithubReleasesPanel } from './GithubReleasesPanel';
import {
  initGoogleAuth,
  invalidateGoogleAccessToken,
  signInWithGoogle,
  signOutGoogle,
} from '../services/googleAuth';
import {
  buildDriveDownloadUrl,
  buildDriveFolderWebUrl,
  createDriveReleaseFolder,
  DriveAuthExpiredError,
  DriveFolderInspection,
  DrivePublishResult,
  initializeDriveManifestFile,
  inspectDriveReleaseFolder,
  normalizeGoogleDriveUrl,
  openDriveFolderPicker,
  publishPluginReleaseToDrive,
  PublishStepKey,
} from '../services/googleDriveRelease';

interface DriveReleasesViewProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
  onOpenInspector?: () => void;
}

const SEMVER_REGEX = /^\d+\.\d+\.\d+$/;

function bumpVersion(version: string, part: 'patch' | 'minor'): string {
  const parts = version.split('.').map((n) => parseInt(n, 10) || 0);
  const major = parts[0] ?? 2;
  const minor = parts[1] ?? 1;
  const patch = parts[2] ?? 0;
  if (part === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

function formatFileSize(sizeStr?: string | number): string {
  const bytes = typeof sizeStr === 'number' ? sizeStr : parseInt(sizeStr || '0', 10);
  if (!bytes || Number.isNaN(bytes)) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

const PUBLISH_STEPS: Array<{ key: PublishStepKey; label: string }> = [
  { key: 'manifest-reserve', label: 'Prepare stable update manifest in Google Drive' },
  { key: 'compile-hash', label: 'Compile plugin ZIP & compute SHA-256 checksum' },
  { key: 'archive-old', label: 'Move previous plugin versions to Archived subfolder' },
  { key: 'upload-zip', label: 'Upload plugin ZIP package to chosen folder' },
  { key: 'update-manifest', label: 'Publish final manifest with download URL & release notes' },
];

export const DriveReleasesView: React.FC<DriveReleasesViewProps> = ({
  config,
  onChange,
  onToast,
  onOpenInspector,
}) => {
  const [activeChannel, setActiveChannel] = useState<UpdateSource>(
    config.updater.primarySource === 'github' ? 'github' : 'drive'
  );
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [isPickingFolder, setIsPickingFolder] = useState(false);
  const [showNewFolderForm, setShowNewFolderForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState(`${config.pluginName} Releases`);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  const [isInspectingFolder, setIsInspectingFolder] = useState(false);
  const [folderInspection, setFolderInspection] = useState<DriveFolderInspection | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);

  const [targetVersion, setTargetVersion] = useState(config.pluginVersion);
  const [releaseNotes, setReleaseNotes] = useState(config.updater.releaseNotes || '');
  const [keepArchives, setKeepArchives] = useState(config.updater.keepVersionedArchives);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [activeStep, setActiveStep] = useState<PublishStepKey | null>(null);
  const [lastResult, setLastResult] = useState<DrivePublishResult | null>(null);

  const [initConfirmOpen, setInitConfirmOpen] = useState(false);
  const [isInitializingManifest, setIsInitializingManifest] = useState(false);
  const [manualOverrideOpen, setManualOverrideOpen] = useState(false);
  const [overrideNotice, setOverrideNotice] = useState<{
    type: 'converted' | 'warning';
    text: string;
  } | null>(null);

  useEffect(() => {
    setTargetVersion(config.pluginVersion);
  }, [config.pluginVersion]);

  useEffect(() => {
    setKeepArchives(config.updater.keepVersionedArchives);
  }, [config.updater.keepVersionedArchives]);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        setAuthError(null);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!confirmOpen && !initConfirmOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmOpen && !isPublishing) setConfirmOpen(false);
        if (initConfirmOpen && !isInitializingManifest) setInitConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmOpen, isPublishing, initConfirmOpen, isInitializingManifest]);

  const handleAuthExpired = useCallback((message?: string) => {
    invalidateGoogleAccessToken();
    setAccessToken(null);
    setUser(null);
    setNeedsAuth(true);
    setConfirmOpen(false);
    setInitConfirmOpen(false);
    setAuthError(
      message || 'Your Google Drive session expired. Sign in again to continue.'
    );
  }, []);

  const refreshFolderStatus = useCallback(
    async (token: string, folderId: string) => {
      if (!folderId) {
        setFolderInspection(null);
        return;
      }
      setIsInspectingFolder(true);
      setDriveError(null);
      try {
        const result = await inspectDriveReleaseFolder(token, folderId, config.pluginSlug);
        setFolderInspection(result);
        // Auto-fill Manifest HTTPS link immediately whenever an existing manifest is discovered in this folder
        if (result.manifestFile?.id) {
          const detectedUrl = buildDriveDownloadUrl(result.manifestFile.id);
          const detectedZipId = result.latestZipFile?.id || config.updater.latestZipFileId;
          if (
            config.updater.manifestFileId !== result.manifestFile.id ||
            config.updater.manifestUrl !== detectedUrl ||
            !config.updater.enabled
          ) {
            onChange({
              ...config,
              updater: {
                ...config.updater,
                enabled: true,
                manifestFileId: result.manifestFile.id,
                manifestUrl: detectedUrl,
                latestZipFileId: detectedZipId,
              },
            });
          }
        }
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          handleAuthExpired(err.message);
        } else {
          setDriveError(
            err instanceof Error
              ? err.message
              : 'Unable to read files inside the selected Google Drive folder.'
          );
        }
      } finally {
        setIsInspectingFolder(false);
      }
    },
    [config, handleAuthExpired, onChange]
  );

  useEffect(() => {
    if (!needsAuth && accessToken && config.updater.driveFolderId) {
      void refreshFolderStatus(accessToken, config.updater.driveFolderId);
    }
  }, [needsAuth, accessToken, config.updater.driveFolderId, refreshFolderStatus]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setDriveError(null);
    try {
      const result = await signInWithGoogle();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      onToast(`Connected Google Drive as ${result.user.email || result.user.displayName || 'Google Account'}.`);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Sign-in was cancelled or blocked. Allow pop-ups and try again.';
      setAuthError(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setFolderInspection(null);
    setDriveError(null);
    onToast('Signed out of Google Drive.');
  };

  const handleBrowseFolders = async () => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    setIsPickingFolder(true);
    setDriveError(null);
    try {
      const picked = await openDriveFolderPicker(accessToken);
      if (picked) {
        const inspection = await inspectDriveReleaseFolder(
          accessToken,
          picked.id,
          config.pluginSlug
        );
        setFolderInspection(inspection);
        const isDifferentFolder = picked.id !== config.updater.driveFolderId;
        const foundManifestId = inspection.manifestFile?.id ?? '';
        const nextManifestId = foundManifestId || (isDifferentFolder ? '' : config.updater.manifestFileId);
        const nextManifestUrl = foundManifestId
          ? buildDriveDownloadUrl(foundManifestId)
          : isDifferentFolder
            ? ''
            : config.updater.manifestUrl;
        const nextZipId =
          inspection.latestZipFile?.id ?? (isDifferentFolder ? '' : config.updater.latestZipFileId);

        onChange({
          ...config,
          updater: {
            ...config.updater,
            enabled: nextManifestUrl ? true : config.updater.enabled,
            driveFolderId: picked.id,
            driveFolderName: picked.name,
            manifestFileId: nextManifestId,
            manifestUrl: nextManifestUrl,
            latestZipFileId: nextZipId,
          },
        });
        setOverrideNotice(null);
        onToast(
          foundManifestId
            ? `Selected "${picked.name}" and auto-filled the existing update manifest link.`
            : `Selected Google Drive folder "${picked.name}".`
        );
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleAuthExpired(err.message);
      } else {
        setDriveError(
          err instanceof Error ? err.message : 'Unable to open Google Drive Folder Picker.'
        );
      }
    } finally {
      setIsPickingFolder(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    setIsCreatingFolder(true);
    setDriveError(null);
    try {
      const created = await createDriveReleaseFolder(accessToken, newFolderName);
      setFolderInspection({
        manifestFile: null,
        latestZipFile: null,
        archiveFiles: [],
        archivedFolder: null,
        archivedSubfolderFiles: [],
      });
      setShowNewFolderForm(false);
      onChange({
        ...config,
        updater: {
          ...config.updater,
          driveFolderId: created.id,
          driveFolderName: created.name,
          manifestFileId: '',
          manifestUrl: '',
          latestZipFileId: '',
        },
      });
      setOverrideNotice(null);
      onToast(`Created and selected Drive folder "${created.name}".`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleAuthExpired(err.message);
      } else {
        setDriveError(err instanceof Error ? err.message : 'Could not create Drive folder.');
      }
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleConfirmInitializeManifest = async () => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    if (!config.updater.driveFolderId) {
      setDriveError('Choose a Google Drive folder first.');
      setInitConfirmOpen(false);
      return;
    }
    setIsInitializingManifest(true);
    setDriveError(null);
    try {
      const initialized = await initializeDriveManifestFile({
        accessToken,
        config,
        folderId: config.updater.driveFolderId,
        existingManifestFileId: folderInspection?.manifestFile?.id || undefined,
      });
      onChange({
        ...config,
        updater: {
          ...config.updater,
          enabled: true,
          manifestFileId: initialized.manifestFileId,
          manifestUrl: initialized.manifestUrl,
        },
      });
      setInitConfirmOpen(false);
      setOverrideNotice(null);
      onToast('Initialized update manifest in Google Drive and auto-filled the HTTPS link.');
      void refreshFolderStatus(accessToken, config.updater.driveFolderId);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleAuthExpired(err.message);
      } else {
        setDriveError(
          err instanceof Error ? err.message : 'Could not initialize update manifest in Google Drive.'
        );
        setInitConfirmOpen(false);
      }
    } finally {
      setIsInitializingManifest(false);
    }
  };

  const handleManualUrlChange = (rawVal: string) => {
    const trimmed = rawVal.trim();
    if (!trimmed) {
      setOverrideNotice(null);
      onChange({
        ...config,
        updater: {
          ...config.updater,
          manifestUrl: '',
          manifestFileId: '',
        },
      });
      return;
    }
    const normalized = normalizeGoogleDriveUrl(trimmed);
    if (normalized.isValidDriveUrl) {
      setOverrideNotice(
        normalized.converted
          ? {
              type: 'converted',
              text: 'Converted standard Google Drive share link to the direct HTTPS download URL.',
            }
          : null
      );
      onChange({
        ...config,
        updater: {
          ...config.updater,
          enabled: true,
          manifestFileId: normalized.fileId,
          manifestUrl: normalized.normalizedUrl,
        },
      });
    } else {
      setOverrideNotice({
        type: 'warning',
        text: 'Enter an HTTPS Google Drive link (e.g. drive.google.com/file/d/.../view or uc?export=download&id=...).',
      });
      onChange({
        ...config,
        updater: {
          ...config.updater,
          manifestUrl: trimmed,
        },
      });
    }
  };

  const handleOpenConfirm = () => {
    setDriveError(null);
    const trimmedVer = targetVersion.trim();
    if (!SEMVER_REGEX.test(trimmedVer)) {
      setDriveError('Enter a valid semantic version number such as 2.1.0 or 2.1.1.');
      return;
    }
    if (!config.updater.driveFolderId) {
      setDriveError('Choose a destination Google Drive folder before publishing.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmPublish = async () => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    const cleanVersion = targetVersion.trim();
    setIsPublishing(true);
    setDriveError(null);
    setActiveStep('manifest-reserve');
    try {
      const result = await publishPluginReleaseToDrive({
        accessToken,
        config,
        targetVersion: cleanVersion,
        releaseNotes,
        folderId: config.updater.driveFolderId,
        folderName: config.updater.driveFolderName || 'Selected Drive Folder',
        keepVersionedArchives: keepArchives,
        existingManifestFileId:
          folderInspection?.manifestFile?.id || config.updater.manifestFileId || undefined,
        existingLatestZipFileId:
          folderInspection?.latestZipFile?.id || config.updater.latestZipFileId || undefined,
        previousPublishedVersion: config.updater.lastPublishedVersion || undefined,
        onStep: (step) => setActiveStep(step),
      });

      const nextConfig: StudioConfig = {
        ...config,
        pluginVersion: result.version,
        updater: {
          ...config.updater,
          enabled: true,
          manifestFileId: result.manifestFileId,
          manifestUrl: result.manifestUrl,
          latestZipFileId: result.latestZipFileId,
          keepVersionedArchives: keepArchives,
          releaseNotes,
          lastPublishedVersion: result.version,
          lastPublishedAt: result.publishedAt,
          lastPublishedSha256: result.sha256,
        },
      };

      onChange(nextConfig);
      setLastResult(result);
      setConfirmOpen(false);
      const movedCount = result.movedToArchived.length;
      onToast(
        movedCount > 0
          ? `Published ${config.pluginName} v${result.version} to Google Drive and moved ${movedCount} previous ${movedCount === 1 ? 'version' : 'versions'} to Archived.`
          : `Published ${config.pluginName} v${result.version} to Google Drive.`
      );
      void refreshFolderStatus(accessToken, config.updater.driveFolderId);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleAuthExpired(err.message);
      } else {
        setDriveError(
          err instanceof Error ? err.message : 'Publishing to Google Drive failed. Please try again.'
        );
        setConfirmOpen(false);
      }
    } finally {
      setIsPublishing(false);
      setActiveStep(null);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`Copied ${label}.`);
    } catch {
      onToast('Clipboard unavailable in this browser.');
    }
  };

  const cleanTargetVersion = targetVersion.trim() || config.pluginVersion;
  const manifestFileName = `${config.pluginSlug}-update-manifest.json`;
  const latestZipName = `${config.pluginSlug}-pro.zip`;
  const archiveZipName = `${config.pluginSlug}-pro-v${cleanTargetVersion}.zip`;
  const willUpdateManifest = Boolean(folderInspection?.manifestFile?.id || config.updater.manifestFileId);
  const willUpdateZip = Boolean(folderInspection?.latestZipFile?.id || config.updater.latestZipFileId);

  const oldRootArchivesToMove = (folderInspection?.archiveFiles || []).filter(
    (f) => f.name !== archiveZipName
  );
  const prevPublishedVer = (config.updater.lastPublishedVersion || '').trim();
  const prevVersionedArchiveName = prevPublishedVer
    ? `${config.pluginSlug}-pro-v${prevPublishedVer}.zip`
    : '';
  const alreadyHasPrevVersionedCopy = Boolean(
    prevVersionedArchiveName &&
      (oldRootArchivesToMove.some((f) => f.name === prevVersionedArchiveName) ||
        (folderInspection?.archivedSubfolderFiles || []).some(
          (f) => f.name === prevVersionedArchiveName
        ))
  );
  const willMoveOldLatestZip = Boolean(
    folderInspection?.latestZipFile?.id &&
      (!prevPublishedVer || prevPublishedVer !== cleanTargetVersion) &&
      !alreadyHasPrevVersionedCopy
  );
  const archivedLatestTargetName = prevPublishedVer
    ? `${config.pluginSlug}-pro-v${prevPublishedVer}.zip`
    : `${config.pluginSlug}-pro-archived.zip`;
  const totalFilesToArchive = oldRootArchivesToMove.length + (willMoveOldLatestZip ? 1 : 0);
  const willCreateArchivedFolder = totalFilesToArchive > 0 && !folderInspection?.archivedFolder;

  const hasDriveConfigured = Boolean(config.updater.manifestUrl);
  const hasGithubConfigured = Boolean(config.updater.githubRepo);
  const primarySource: UpdateSource =
    config.updater.primarySource === 'github' ? 'github' : 'drive';
  const autoFallbackOn = config.updater.autoFallback !== false;

  const setPrimarySource = (nextPrimary: UpdateSource) => {
    if (nextPrimary === primarySource) return;
    onChange({
      ...config,
      updater: {
        ...config.updater,
        primarySource: nextPrimary,
      },
    });
    onToast(
      `Primary update source set to ${
        nextPrimary === 'github' ? 'GitHub Releases' : 'Google Drive'
      }.`
    );
  };

  const toggleAutoFallback = () => {
    const nextVal = !autoFallbackOn;
    onChange({
      ...config,
      updater: {
        ...config.updater,
        autoFallback: nextVal,
      },
    });
    onToast(
      nextVal
        ? 'Automatic fallback to secondary update source enabled.'
        : 'Automatic fallback disabled — only the primary source will be queried.'
    );
  };

  return (
    <div className="space-y-5">
      {/* Releases & WordPress Auto-Updater Hero Card */}
      <section
        aria-label="Releases and WordPress auto-updater settings"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl space-y-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Releases &amp; WordPress Auto-Updater
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Deliver compiled {config.pluginName} WordPress plugin ZIP releases through{' '}
              <strong className="font-semibold text-slate-800">Google Drive</strong>,{' '}
              <strong className="font-semibold text-slate-800">GitHub Releases</strong> (public or
              private repositories), or both with automatic failover so installed WordPress{' '}
              {config.wpTestedUpTo} sites verify SHA-256 integrity and upgrade natively from{' '}
              <strong className="font-semibold text-slate-800">
                Plugins → Installed Plugins
              </strong>
              .
            </p>
            <div className="pt-0.5 text-xs font-medium text-slate-500 tabular-nums">
              Plugin v{config.pluginVersion} · WordPress {config.wpTestedUpTo} Compatible · SHA-256
              Verified Packages
            </div>
          </div>

          {onOpenInspector && (
            <button
              type="button"
              onClick={onOpenInspector}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Back to Package Inspector
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 lg:grid-cols-2 lg:items-center">
          {/* Primary Source Segmented Switcher */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              Primary WordPress Update Source
            </div>
            <div
              role="group"
              aria-label="Primary WordPress update source"
              className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1"
            >
              <button
                type="button"
                aria-pressed={primarySource === 'drive'}
                onClick={() => setPrimarySource('drive')}
                className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  primarySource === 'drive'
                    ? 'border-slate-200 bg-white text-slate-900 shadow-xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <CloudUpload className="h-3.5 w-3.5 shrink-0" />
                <span>Google Drive</span>
              </button>
              <button
                type="button"
                aria-pressed={primarySource === 'github'}
                onClick={() => setPrimarySource('github')}
                className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  primarySource === 'github'
                    ? 'border-slate-200 bg-white text-slate-900 shadow-xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5 shrink-0" />
                <span>GitHub Releases</span>
              </button>
            </div>
            <div className="text-xs text-slate-500">
              Drive Manifest:{' '}
              <strong className={hasDriveConfigured ? 'font-semibold text-slate-800' : 'font-semibold text-slate-700'}>
                {hasDriveConfigured ? 'Configured' : 'Not set'}
              </strong>{' '}
              · GitHub Repo:{' '}
              <strong className={hasGithubConfigured ? 'font-semibold text-slate-800' : 'font-semibold text-slate-700'}>
                {hasGithubConfigured ? 'Configured' : 'Not set'}
              </strong>
            </div>
          </div>

          {/* Automatic Fallback Card */}
          <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50/40 p-4">
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-semibold text-slate-900">
                Automatic Fallback to Secondary Source
              </div>
              <p className="text-xs leading-relaxed text-slate-500">
                {primarySource === 'github'
                  ? 'If GitHub Releases is unreachable or rate-limited, WordPress automatically checks Google Drive when configured.'
                  : 'If Google Drive is unreachable or rate-limited, WordPress automatically checks GitHub Releases when configured.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoFallbackOn}
              aria-label="Automatic fallback to secondary source"
              onClick={toggleAutoFallback}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                autoFallbackOn ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                  autoFallbackOn ? 'translate-x-5.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Role-Aware Channel Tab Switcher */}
      <div
        role="tablist"
        aria-label="Release channel"
        className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeChannel === 'drive'}
          onClick={() => setActiveChannel('drive')}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 text-xs transition-colors whitespace-nowrap ${
            activeChannel === 'drive'
              ? 'border border-slate-200 bg-slate-50 font-semibold text-slate-900'
              : 'border border-transparent font-medium text-slate-600 hover:text-slate-900'
          }`}
        >
          <CloudUpload className="h-3.5 w-3.5 shrink-0" />
          <span>Google Drive</span>
          <span className="font-normal text-slate-400">
            · {primarySource === 'drive' ? 'Primary' : 'Fallback'}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeChannel === 'github'}
          onClick={() => setActiveChannel('github')}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 text-xs transition-colors whitespace-nowrap ${
            activeChannel === 'github'
              ? 'border border-slate-200 bg-slate-50 font-semibold text-slate-900'
              : 'border border-transparent font-medium text-slate-600 hover:text-slate-900'
          }`}
        >
          <GitBranch className="h-3.5 w-3.5 shrink-0" />
          <span>GitHub Releases</span>
          <span className="font-normal text-slate-400">
            · {primarySource === 'github' ? 'Primary' : 'Fallback'}
          </span>
        </button>
      </div>

      {activeChannel === 'github' ? (
        <GithubReleasesPanel config={config} onChange={onChange} onToast={onToast} />
      ) : (
        <>
          {/* Auth Loading / Connect Gate */}
          {isCheckingAuth ? (
        <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-slate-200 bg-white p-8">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            <span>Checking Google Drive connection…</span>
          </div>
        </div>
      ) : needsAuth ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="max-w-2xl space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900">
                Connect Google Drive to Publish Plugin Releases
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Sign in with your Google account to browse your Google Drive folders, upload compiled plugin ZIPs, and keep a live update manifest synchronized for your WordPress installations. Local Studio editing and manual ZIP exports always work without signing in.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs font-semibold text-slate-900">1. Pick Any Folder</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Use Google Drive Folder Picker to choose an existing folder or create a new release folder.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs font-semibold text-slate-900">2. Verified Publishing</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Studio hashes every ZIP with SHA-256 and asks for confirmation before saving to Drive.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs font-semibold text-slate-900">3. Native WP Updates</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Installed sites show updates on the WordPress Plugins page with built-in Auto-Updates.
                </p>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{authError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isSigningIn}
                className="inline-flex min-h-[44px] items-center gap-3 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 shadow-xs transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:opacity-60"
              >
                {isSigningIn ? (
                  <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                ) : (
                  <svg
                    className="h-5 w-5 shrink-0"
                    viewBox="0 0 48 48"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                )}
                <span>{isSigningIn ? 'Signing in with Google…' : 'Sign in with Google'}</span>
              </button>
              <span className="text-xs text-slate-500">
                Accesses Google Drive folders you pick and files published by Studio.
              </span>
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Connected Account Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900">
                  Google Drive Connected{user?.displayName ? ` · ${user.displayName}` : ''}
                </div>
                <div className="truncate text-xs text-slate-500">
                  {user?.email || 'Authenticated session (in-memory token only)'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>

          {driveError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <strong className="font-semibold">Google Drive notice:</strong> {driveError}
              </div>
            </div>
          )}

          {/* Main 2-Column Workspace */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Folder Selection & Live Drive Contents */}
            <div className="space-y-6 lg:col-span-5">
              <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    1. Target Google Drive Folder
                  </h2>
                  {config.updater.driveFolderId && (
                    <button
                      type="button"
                      onClick={() =>
                        accessToken &&
                        void refreshFolderStatus(accessToken, config.updater.driveFolderId)
                      }
                      disabled={isInspectingFolder}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isInspectingFolder ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </button>
                  )}
                </div>

                {config.updater.driveFolderId ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FolderOpen className="h-5 w-5 shrink-0 text-blue-600" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {config.updater.driveFolderName || 'Selected Drive Folder'}
                          </div>
                          <div className="truncate font-mono text-[11px] text-slate-500">
                            ID: {config.updater.driveFolderId}
                          </div>
                        </div>
                      </div>
                      <a
                        href={buildDriveFolderWebUrl(config.updater.driveFolderId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-5 text-center space-y-2">
                    <FolderOpen className="mx-auto h-6 w-6 text-slate-400" />
                    <div className="text-xs font-semibold text-slate-800">
                      No Google Drive folder selected yet
                    </div>
                    <p className="text-xs text-slate-500">
                      Pick an existing folder in your Google Drive or create a dedicated release folder below.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleBrowseFolders}
                    disabled={isPickingFolder}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {isPickingFolder ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FolderOpen className="h-4 w-4" />
                    )}
                    {config.updater.driveFolderId ? 'Change Drive Folder' : 'Browse Drive Folders'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewFolderForm((v) => !v)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FolderPlus className="h-4 w-4" /> New Folder
                  </button>
                </div>

                {showNewFolderForm && (
                  <form
                    onSubmit={handleCreateFolder}
                    className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:flex-row"
                  >
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="Folder name (e.g. BlockCraft Pro Releases)"
                      className="min-h-[40px] flex-1 rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-900"
                      required
                    />
                    <button
                      type="submit"
                      disabled={isCreatingFolder}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {isCreatingFolder ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Create'}
                    </button>
                  </form>
                )}

                {/* Live Drive Folder Contents */}
                {config.updater.driveFolderId && (
                  <div className="border-t border-slate-200 pt-4 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-700">
                      Release Files in This Folder
                    </div>
                    {isInspectingFolder ? (
                      <div className="space-y-2">
                        <div className="h-10 animate-pulse rounded-md bg-slate-100" />
                        <div className="h-10 animate-pulse rounded-md bg-slate-100" />
                      </div>
                    ) : folderInspection &&
                      (folderInspection.manifestFile ||
                        folderInspection.latestZipFile ||
                        folderInspection.archiveFiles.length > 0 ||
                        folderInspection.archivedFolder) ? (
                      <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                        {folderInspection.manifestFile && (
                          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                            <div className="flex min-w-0 items-center gap-2">
                              <FileJson className="h-4 w-4 shrink-0 text-blue-600" />
                              <div className="min-w-0">
                                <div className="truncate font-mono text-xs font-medium text-slate-900">
                                  {folderInspection.manifestFile.name}
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                  Updated {formatDateTime(folderInspection.manifestFile.modifiedTime)}
                                </div>
                              </div>
                            </div>
                            {folderInspection.manifestFile.webViewLink && (
                              <a
                                href={folderInspection.manifestFile.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 text-xs font-medium text-blue-600 hover:underline"
                              >
                                View
                              </a>
                            )}
                          </div>
                        )}
                        {folderInspection.latestZipFile && (
                          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                            <div className="flex min-w-0 items-center gap-2">
                              <FileArchive className="h-4 w-4 shrink-0 text-emerald-600" />
                              <div className="min-w-0">
                                <div className="truncate font-mono text-xs font-medium text-slate-900">
                                  {folderInspection.latestZipFile.name}
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                  {formatFileSize(folderInspection.latestZipFile.size)} ·{' '}
                                  {formatDateTime(folderInspection.latestZipFile.modifiedTime)}
                                </div>
                              </div>
                            </div>
                            {folderInspection.latestZipFile.webViewLink && (
                              <a
                                href={folderInspection.latestZipFile.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 text-xs font-medium text-blue-600 hover:underline"
                              >
                                View
                              </a>
                            )}
                          </div>
                        )}
                        {folderInspection.archiveFiles.slice(0, 5).map((archive) => (
                          <div
                            key={archive.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-slate-600"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <FileArchive className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="truncate font-mono text-xs">{archive.name}</span>
                            </div>
                            <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                              {formatFileSize(archive.size)}
                            </span>
                          </div>
                        ))}
                        {folderInspection.archivedFolder && (
                          <div className="flex items-center justify-between gap-2 bg-slate-50/70 px-3 py-2.5">
                            <div className="flex min-w-0 items-center gap-2">
                              <Archive className="h-4 w-4 shrink-0 text-amber-600" />
                              <div className="min-w-0">
                                <div className="truncate font-mono text-xs font-medium text-slate-900">
                                  Archived/
                                </div>
                                <div className="text-[11px] text-slate-500 tabular-nums">
                                  {folderInspection.archivedSubfolderFiles.length}{' '}
                                  {folderInspection.archivedSubfolderFiles.length === 1
                                    ? 'archived plugin ZIP'
                                    : 'archived plugin ZIPs'}
                                </div>
                              </div>
                            </div>
                            <a
                              href={
                                folderInspection.archivedFolder.webViewLink ||
                                buildDriveFolderWebUrl(folderInspection.archivedFolder.id)
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                            >
                              Open <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5 text-xs text-slate-600">
                        <p>
                          No release files found in this folder yet. Publishing below will automatically create{' '}
                          <span className="font-mono text-slate-800">{manifestFileName}</span> and auto-fill the WordPress update link—or initialize the manifest link right now.
                        </p>
                        {!config.updater.manifestUrl && (
                          <button
                            type="button"
                            onClick={() => setInitConfirmOpen(true)}
                            disabled={isInitializingManifest}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-60"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Initialize Manifest Link Now
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Right Column: Release Composer & Publish Flow */}
            <div className="space-y-6 lg:col-span-7">
              <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      2. Publish Release to Google Drive
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Installed WordPress sites compare their version against the manifest version to detect available updates.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="bc-release-version"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Release Version (SemVer)
                    </label>
                    <input
                      id="bc-release-version"
                      type="text"
                      value={targetVersion}
                      onChange={(e) => setTargetVersion(e.target.value)}
                      placeholder="2.1.0"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setTargetVersion(bumpVersion(targetVersion, 'patch'))}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        +0.0.1 Patch
                      </button>
                      <button
                        type="button"
                        onClick={() => setTargetVersion(bumpVersion(targetVersion, 'minor'))}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        +0.1.0 Minor
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={keepArchives}
                        onChange={(e) => {
                          setKeepArchives(e.target.checked);
                          onChange({
                            ...config,
                            updater: {
                              ...config.updater,
                              keepVersionedArchives: e.target.checked,
                            },
                          });
                        }}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <span className="text-xs leading-relaxed text-slate-700">
                        <strong className="block font-semibold text-slate-900">
                          Save versioned archive backup
                        </strong>
                        Also upload <span className="font-mono">{archiveZipName}</span> for rollbacks.
                      </span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="bc-release-notes"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Release Notes (shown in WordPress &ldquo;View version details&rdquo;)
                  </label>
                  <textarea
                    id="bc-release-notes"
                    rows={3}
                    value={releaseNotes}
                    onChange={(e) => setReleaseNotes(e.target.value)}
                    placeholder="Summarize what changed in this release (e.g., Added new hero block styles and updated Mega Menu theme presets)..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                  <div className="text-xs text-slate-500">
                    Manifest URL is embedded automatically in the compiled ZIP before upload.
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenConfirm}
                    disabled={isPublishing || !config.updater.driveFolderId}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CloudUpload className="h-4 w-4" />
                    Publish to Drive
                  </button>
                </div>
              </section>

              {/* Latest Verified Publish Result / Active Feed */}
              {(lastResult || config.updater.manifestUrl) && (
                <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <h2 className="text-sm font-semibold text-slate-900">
                        Active WordPress Update Feed
                      </h2>
                    </div>
                    {config.updater.lastPublishedVersion && (
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        Last published v{config.updater.lastPublishedVersion} ·{' '}
                        {formatDateTime(config.updater.lastPublishedAt)}
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="mb-1 text-xs font-medium text-slate-600">
                        Drive Update Manifest URL (auto-embedded in compiled plugin)
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={config.updater.manifestUrl}
                          className="min-h-[38px] flex-1 rounded-md border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-800"
                        />
                        <button
                          type="button"
                          onClick={() => copyText(config.updater.manifestUrl, 'Manifest URL')}
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </button>
                      </div>
                    </div>

                    {config.updater.lastPublishedSha256 && (
                      <div>
                        <div className="mb-1 text-xs font-medium text-slate-600">
                          Verified Package SHA-256 Digest
                        </div>
                        <div className="flex items-center gap-2">
                          <code className="block flex-1 truncate rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-700 tabular-nums">
                            {config.updater.lastPublishedSha256}
                          </code>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(config.updater.lastPublishedSha256, 'SHA-256 digest')
                            }
                            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </button>
                        </div>
                      </div>
                    )}
                    {lastResult && lastResult.movedToArchived.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-700">
                        <div className="flex min-w-0 items-center gap-2">
                          <Archive className="h-4 w-4 shrink-0 text-amber-600" />
                          <span>
                            Moved{' '}
                            <strong className="font-semibold text-slate-900">
                              {lastResult.movedToArchived.length}{' '}
                              {lastResult.movedToArchived.length === 1
                                ? 'previous plugin ZIP'
                                : 'previous plugin ZIPs'}
                            </strong>{' '}
                            into <span className="font-mono text-slate-900">Archived/</span>:{' '}
                            <span className="font-mono text-[11px] text-slate-600">
                              {lastResult.movedToArchived.map((m) => m.name).join(', ')}
                            </span>
                          </span>
                        </div>
                        {lastResult.archivedFolderWebLink && (
                          <a
                            href={lastResult.archivedFolderWebLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 font-medium text-blue-600 hover:underline"
                          >
                            Open Archived <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}

                    {lastResult && lastResult.skippedArchiveMoves.length > 0 && (
                      <div
                        role="status"
                        className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <span>
                          Skipped moving externally uploaded{' '}
                          {lastResult.skippedArchiveMoves.length === 1 ? 'file' : 'files'} (
                          <span className="font-mono">
                            {lastResult.skippedArchiveMoves.join(', ')}
                          </span>
                          ) because Google Drive restricts moving files not created by Studio. You can move{' '}
                          {lastResult.skippedArchiveMoves.length === 1 ? 'it' : 'them'} into{' '}
                          <span className="font-mono">Archived/</span> directly in Drive.
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-600 space-y-1.5">
                    <div className="font-semibold text-slate-900">
                      How WordPress Sites Receive Updates Automatically
                    </div>
                    <ol className="list-decimal space-y-1 pl-4">
                      <li>
                        Install the published ZIP once on WordPress (or paste the Manifest URL above into{' '}
                        <strong className="text-slate-800">
                          WP Admin → {config.pluginName} → Updates
                        </strong>{' '}
                        on existing sites).
                      </li>
                      <li>
                        On the WordPress <strong className="text-slate-800">Plugins → Installed Plugins</strong> page, click{' '}
                        <strong className="text-slate-800">Enable auto-updates</strong>—or click{' '}
                        <strong className="text-slate-800">Check for updates</strong> right on the plugin row anytime to check Drive immediately.
                      </li>
                      <li>
                        Increment the version number here and click{' '}
                        <strong className="text-slate-800">Publish to Drive</strong>—WordPress automatically verifies the SHA-256 checksum and applies the update in place.
                      </li>
                    </ol>
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Auto-Managed Embedded Updater Card with Collapsible Manual Override */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Embedded WordPress Plugin Updater
              </h2>
              <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                <Link2 className="h-3 w-3" /> Auto-Managed by Google Drive
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Automatically filled from your selected Google Drive folder and baked into every exported or published plugin ZIP.
            </p>
          </div>
          <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={config.updater.enabled}
              onChange={(e) =>
                onChange({
                  ...config,
                  updater: { ...config.updater, enabled: e.target.checked },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Enable Self-Hosted Drive Updater
          </label>
        </div>

        {/* Auto-Managed Status Row */}
        {config.updater.manifestUrl ? (
          <div className="flex flex-col gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  Manifest HTTPS Link Auto-Filled
                  {config.updater.driveFolderName ? ` · Folder: ${config.updater.driveFolderName}` : ''}
                </span>
              </div>
              <div className="truncate font-mono text-[11px] text-slate-700">
                {config.updater.manifestUrl}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyText(config.updater.manifestUrl, 'Manifest URL')}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-emerald-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-emerald-50"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Link
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-600">
              {config.updater.driveFolderId ? (
                <>
                  Ready for <strong className="text-slate-900">{config.updater.driveFolderName || 'selected folder'}</strong> — the Manifest HTTPS link will auto-fill automatically when you click{' '}
                  <strong className="text-slate-900">Publish to Drive</strong>.
                </>
              ) : (
                'Sign in and pick a Google Drive folder above to auto-fill the WordPress update manifest link automatically.'
              )}
            </div>
            {!needsAuth && accessToken && config.updater.driveFolderId && (
              <button
                type="button"
                onClick={() => setInitConfirmOpen(true)}
                disabled={isInitializingManifest}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Initialize Link Now
              </button>
            )}
          </div>
        )}

        {/* Collapsible Manual Override */}
        <div className="border-t border-slate-100 pt-3">
          <button
            type="button"
            aria-expanded={manualOverrideOpen}
            onClick={() => setManualOverrideOpen((v) => !v)}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {manualOverrideOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            <span>Manual Override (optional — paste any Google Drive share link)</span>
          </button>

          {manualOverrideOpen && (
            <div className="mt-3 space-y-2">
              <label
                htmlFor="bc-manual-manifest-url"
                className="block text-xs font-medium text-slate-700"
              >
                Update Manifest URL (Google Drive HTTPS link — standard Drive share links auto-convert)
              </label>
              <input
                id="bc-manual-manifest-url"
                type="url"
                value={config.updater.manifestUrl}
                onChange={(e) => handleManualUrlChange(e.target.value)}
                onBlur={(e) => handleManualUrlChange(e.target.value)}
                placeholder="Paste https://drive.google.com/file/d/.../view or direct download link"
                className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-800"
              />
              {overrideNotice && (
                <div
                  role={overrideNotice.type === 'warning' ? 'alert' : 'status'}
                  className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                    overrideNotice.type === 'converted'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  {overrideNotice.type === 'converted' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  )}
                  <span>{overrideNotice.text}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Explicit Confirmation Modal for Initializing a New Manifest File in an Empty Folder */}
      {initConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-init-manifest-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isInitializingManifest) setInitConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" />
                <h3 id="drive-init-manifest-title" className="text-sm font-bold text-slate-900">
                  Initialize Manifest Link in Google Drive
                </h3>
              </div>
              {!isInitializingManifest && (
                <button
                  type="button"
                  aria-label="Cancel initialization"
                  onClick={() => setInitConfirmOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="space-y-3 px-5 py-4 text-xs leading-relaxed text-slate-600">
              <p>
                Create <strong className="font-mono text-slate-900">{manifestFileName}</strong> inside{' '}
                <strong className="text-slate-900">
                  {config.updater.driveFolderName || config.updater.driveFolderId}
                </strong>{' '}
                with unlisted read-only link sharing so Studio can auto-fill your permanent WordPress Update Manifest URL right away.
              </p>
              <p className="text-slate-500">
                When you click <strong>Publish to Drive</strong> later, Studio will update this same file in place with your compiled ZIP URL and SHA-256 checksum.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-5 py-3.5">
              <button
                type="button"
                disabled={isInitializingManifest}
                onClick={() => setInitConfirmOpen(false)}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isInitializingManifest}
                onClick={handleConfirmInitializeManifest}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {isInitializingManifest ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Initializing…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" /> Create &amp; Auto-Fill Link
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal before ANY Drive upload/overwrite */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-publish-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isPublishing) setConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <CloudUpload className="h-4 w-4 text-blue-600" />
                <h3 id="drive-publish-confirm-title" className="text-sm font-bold text-slate-900">
                  Confirm Publish to Google Drive
                </h3>
              </div>
              {!isPublishing && (
                <button
                  type="button"
                  aria-label="Cancel publish"
                  onClick={() => setConfirmOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="space-y-4 px-5 py-4 text-xs leading-relaxed text-slate-600">
              {isPublishing ? (
                <div className="space-y-3 py-2">
                  <div className="text-sm font-semibold text-slate-900">
                    Publishing {config.pluginName} v{targetVersion.trim()}…
                  </div>
                  <div className="space-y-2">
                    {PUBLISH_STEPS.map((step, idx) => {
                      const activeIdx = PUBLISH_STEPS.findIndex((s) => s.key === activeStep);
                      const isDone = activeIdx > idx;
                      const isCurrent = activeIdx === idx;
                      return (
                        <div
                          key={step.key}
                          className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 ${
                            isCurrent
                              ? 'border-blue-200 bg-blue-50 text-blue-900 font-medium'
                              : isDone
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                                : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          {isDone ? (
                            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                          ) : isCurrent ? (
                            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" />
                          ) : (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300 ml-1 mr-1" />
                          )}
                          <span>{step.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  <p>
                    Review the exact changes Studio will write to your Google Drive folder{' '}
                    <strong className="text-slate-900">
                      {config.updater.driveFolderName || config.updater.driveFolderId}
                    </strong>{' '}
                    for release <strong className="font-mono text-slate-900">v{targetVersion.trim()}</strong>:
                  </p>

                  <ul className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <li className="flex items-center justify-between gap-2">
                      <span className="font-mono text-slate-900">{manifestFileName}</span>
                      <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200">
                        {willUpdateManifest ? 'Update existing file' : 'Create new file'}
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="font-mono text-slate-900">{latestZipName}</span>
                      <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200">
                        {willMoveOldLatestZip
                          ? 'Upload new latest ZIP'
                          : willUpdateZip
                            ? 'Overwrite latest ZIP'
                            : 'Create new ZIP'}
                      </span>
                    </li>
                    {keepArchives && (
                      <li className="flex items-center justify-between gap-2">
                        <span className="font-mono text-slate-900">{archiveZipName}</span>
                        <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200">
                          Save versioned archive
                        </span>
                      </li>
                    )}
                    {willCreateArchivedFolder && (
                      <li className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
                        <span className="font-mono text-slate-900">Archived/</span>
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
                          Create subfolder
                        </span>
                      </li>
                    )}
                    {oldRootArchivesToMove.map((oldFile) => (
                      <li
                        key={oldFile.id}
                        className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2 first:border-t-0 first:pt-0"
                      >
                        <span className="truncate font-mono text-slate-700">{oldFile.name}</span>
                        <span className="shrink-0 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
                          Move to Archived/
                        </span>
                      </li>
                    ))}
                    {willMoveOldLatestZip && (
                      <li className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                        <span className="truncate font-mono text-slate-700">
                          {latestZipName} → Archived/{archivedLatestTargetName}
                        </span>
                        <span className="shrink-0 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
                          Archive previous ZIP
                        </span>
                      </li>
                    )}
                  </ul>

                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-amber-900">
                    <strong>Sharing &amp; integrity:</strong>{' '}
                    <span className="font-mono">{manifestFileName}</span> stays in the root folder
                    with its permanent File ID so WordPress auto-updates continue uninterrupted,
                    while previous plugin ZIP versions are organized into{' '}
                    <span className="font-mono">Archived/</span>.{' '}
                    <span className="font-mono">{manifestFileName}</span> and{' '}
                    <span className="font-mono">{latestZipName}</span> will be shared as unlisted
                    read-only links for SHA-256 verified WordPress updates.
                  </div>
                </>
              )}
            </div>

            {!isPublishing && (
              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPublish}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <CloudUpload className="h-3.5 w-3.5" /> Confirm &amp; Publish
                </button>
              </div>
            )}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
