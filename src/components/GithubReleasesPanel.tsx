import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Tag,
  Upload,
  X,
} from 'lucide-react';
import { StudioConfig } from '../types/plugin';
import {
  compileGithubReleaseBundle,
  downloadGithubReleaseBundle,
  GithubPublishResult,
  GithubPublishStepKey,
  GithubRepoCheckResult,
  parseGithubRepo,
  publishPluginReleaseToGithub,
  verifyGithubRepository,
} from '../services/githubRelease';

interface GithubReleasesPanelProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

const SEMVER_REGEX = /^\d+\.\d+\.\d+$/;

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const PUBLISH_STEPS: Array<{ key: GithubPublishStepKey; label: string }> = [
  { key: 'compile-hash', label: 'Compile plugin ZIP, manifest JSON, and SHA-256 digest' },
  { key: 'create-release', label: 'Create GitHub Release tag and release notes' },
  { key: 'upload-zip', label: 'Upload plugin ZIP release asset(s)' },
  { key: 'upload-manifest', label: 'Upload update manifest JSON and SHA-256 checksum file' },
];

export const GithubReleasesPanel: React.FC<GithubReleasesPanelProps> = ({
  config,
  onChange,
  onToast,
}) => {
  const [repoInput, setRepoInput] = useState(config.updater.githubRepo || '');
  const [tagPrefix, setTagPrefix] = useState(config.updater.githubTagPrefix || 'v');
  const [assetPattern, setAssetPattern] = useState(config.updater.githubAssetPattern || '');
  const [includePrereleases, setIncludePrereleases] = useState(
    Boolean(config.updater.githubIncludePrereleases)
  );
  const [targetVersion, setTargetVersion] = useState(config.pluginVersion);
  const [releaseNotes, setReleaseNotes] = useState(config.updater.releaseNotes || '');
  const [uploadVersionedArchive, setUploadVersionedArchive] = useState(
    config.updater.githubUploadVersionedArchive !== false
  );
  const [publishAsPrerelease, setPublishAsPrerelease] = useState(false);
  const [requireSha256, setRequireSha256] = useState(Boolean(config.updater.requireSha256));

  // Strictly session-only in React memory; never saved to localStorage or plugin ZIP exports.
  const [sessionToken, setSessionToken] = useState('');
  const [showToken, setShowToken] = useState(false);

  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<GithubRepoCheckResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isBundling, setIsBundling] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [activeStep, setActiveStep] = useState<GithubPublishStepKey | null>(null);
  const [lastResult, setLastResult] = useState<GithubPublishResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setTargetVersion(config.pluginVersion);
  }, [config.pluginVersion]);

  useEffect(() => {
    setRepoInput(config.updater.githubRepo || '');
  }, [config.updater.githubRepo]);

  useEffect(() => {
    setTagPrefix(config.updater.githubTagPrefix || 'v');
  }, [config.updater.githubTagPrefix]);

  useEffect(() => {
    setUploadVersionedArchive(config.updater.githubUploadVersionedArchive !== false);
  }, [config.updater.githubUploadVersionedArchive]);

  useEffect(() => {
    setRequireSha256(Boolean(config.updater.requireSha256));
  }, [config.updater.requireSha256]);

  const parsedRepo = parseGithubRepo(repoInput);
  const versionValid = SEMVER_REGEX.test(targetVersion.trim());
  const cleanTargetVersion = targetVersion.trim() || config.pluginVersion;
  const cleanPrefix = (tagPrefix || 'v').replace(/[^A-Za-z0-9._-]/g, '');
  const tagPreview = `${cleanPrefix}${cleanTargetVersion}`;
  const primaryZipName = `${config.pluginSlug}-pro.zip`;
  const versionedZipName = `${config.pluginSlug}-pro-v${cleanTargetVersion}.zip`;

  const upperPrefix = config.pluginSlug.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  const wpSourceConstant = `${upperPrefix}_UPDATE_SOURCE`;
  const wpRepoConstant = `${upperPrefix}_GITHUB_REPO`;
  const wpTokenConstant = `${upperPrefix}_GITHUB_TOKEN`;
  const snippetRepo = parsedRepo?.fullName || `your-org/${config.pluginSlug}-pro`;

  const wpConfigSnippet = [
    `define( '${wpSourceConstant}', 'github' );`,
    `define( '${wpRepoConstant}', '${snippetRepo}' );`,
    `// Optional: only required for private GitHub repositories`,
    `define( '${wpTokenConstant}', 'github_pat_your_read_only_token' );`,
  ].join('\n');

  const githubApiEndpoint = parsedRepo
    ? includePrereleases
      ? `https://api.github.com/repos/${parsedRepo.fullName}/releases?per_page=10`
      : `https://api.github.com/repos/${parsedRepo.fullName}/releases/latest`
    : '';

  const latestShaDigest = lastResult?.sha256 || config.updater.lastGithubSha256 || '';

  const saveRepoSettings = (overrides?: Partial<StudioConfig['updater']>) => {
    const rawRepo = overrides?.githubRepo ?? repoInput;
    const parsed = parseGithubRepo(rawRepo);
    onChange({
      ...config,
      updater: {
        ...config.updater,
        githubRepo: parsed ? parsed.fullName : rawRepo.trim(),
        githubTagPrefix: overrides?.githubTagPrefix ?? cleanPrefix,
        githubAssetPattern: (overrides?.githubAssetPattern ?? assetPattern).trim(),
        githubIncludePrereleases: overrides?.githubIncludePrereleases ?? includePrereleases,
        githubUploadVersionedArchive:
          overrides?.githubUploadVersionedArchive ?? uploadVersionedArchive,
        requireSha256: overrides?.requireSha256 ?? requireSha256,
        releaseNotes: overrides?.releaseNotes ?? releaseNotes,
        enabled: overrides?.enabled ?? config.updater.enabled,
      },
    });
  };

  const copyText = async (value: string, label: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onToast(`${label} copied to clipboard.`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onToast(`Unable to copy ${label.toLowerCase()}.`);
    }
  };

  const handleCheckReleases = async () => {
    setErrorMsg(null);
    setVerifyResult(null);
    const parsed = parseGithubRepo(repoInput);
    if (!parsed) {
      setErrorMsg('Enter a valid GitHub repository as owner/repo or https://github.com/owner/repo.');
      return;
    }

    setIsVerifying(true);
    try {
      const result = await verifyGithubRepository({
        repoInput: parsed.fullName,
        token: sessionToken,
        includePrereleases,
      });
      setVerifyResult(result);
      if (result.ok && result.repo) {
        setRepoInput(result.repo.fullName);
        saveRepoSettings({ githubRepo: result.repo.fullName, enabled: true });
        onToast(`Connected ${result.repo.fullName}${result.isPrivate ? ' (private)' : ' (public)'}.`);
      } else if (result.error) {
        setErrorMsg(result.error);
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDownloadBundle = async () => {
    if (!versionValid) {
      setErrorMsg('Release version must use semantic format X.Y.Z (for example, 3.5.1).');
      return;
    }
    setErrorMsg(null);
    setIsBundling(true);
    try {
      const bundle = await compileGithubReleaseBundle({
        config,
        repoInput: parsedRepo ? parsedRepo.fullName : repoInput,
        targetVersion: targetVersion.trim(),
        tagPrefix: cleanPrefix,
        releaseNotes,
        uploadVersionedArchive,
        requireSha256,
      });
      downloadGithubReleaseBundle(bundle);
      onChange({
        ...config,
        updater: {
          ...config.updater,
          githubRepo: parsedRepo ? parsedRepo.fullName : config.updater.githubRepo,
          githubUploadVersionedArchive: uploadVersionedArchive,
          requireSha256,
          releaseNotes,
          lastGithubSha256: bundle.sha256,
        },
      });
      onToast(
        bundle.versionedZipFileName
          ? `Downloaded release bundle (${bundle.zipFileName}, ${bundle.versionedZipFileName}, manifest JSON, and .sha256).`
          : `Downloaded release bundle (${bundle.zipFileName}, manifest JSON, and .sha256).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to compile GitHub release bundle.');
    } finally {
      setIsBundling(false);
    }
  };

  const handleOpenPublishConfirm = () => {
    setErrorMsg(null);
    if (!parsedRepo) {
      setErrorMsg('Enter a valid GitHub repository (owner/repo) before publishing.');
      return;
    }
    if (!versionValid) {
      setErrorMsg('Release version must use semantic format X.Y.Z (for example, 3.5.1).');
      return;
    }
    if (!sessionToken.trim()) {
      setErrorMsg(
        'Enter a session GitHub Personal Access Token (with Contents: Read & Write) to publish directly, or click Download Release Bundle (.zip).'
      );
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmPublish = async () => {
    if (!parsedRepo) return;
    setIsPublishing(true);
    setErrorMsg(null);
    setActiveStep('compile-hash');
    try {
      const result = await publishPluginReleaseToGithub({
        config,
        repoInput: parsedRepo.fullName,
        token: sessionToken,
        targetVersion: targetVersion.trim(),
        tagPrefix: cleanPrefix,
        releaseNotes,
        prerelease: publishAsPrerelease,
        uploadVersionedArchive,
        requireSha256,
        onStep: (step) => setActiveStep(step),
      });
      setLastResult(result);
      setConfirmOpen(false);
      onChange({
        ...config,
        pluginVersion: result.version,
        updater: {
          ...config.updater,
          enabled: true,
          githubRepo: parsedRepo.fullName,
          githubTagPrefix: cleanPrefix,
          githubAssetPattern: assetPattern.trim(),
          githubIncludePrereleases: includePrereleases,
          githubUploadVersionedArchive: uploadVersionedArchive,
          requireSha256,
          releaseNotes,
          lastGithubReleaseTag: result.tagName,
          lastGithubReleaseUrl: result.releaseUrl,
          lastGithubPublishedAt: result.publishedAt,
          lastGithubSha256: result.sha256,
        },
      });
      onToast(`Published ${result.tagName} to GitHub Releases (${parsedRepo.fullName}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'GitHub Release publish failed.');
    } finally {
      setIsPublishing(false);
      setActiveStep(null);
    }
  };

  const activeStepIdx = activeStep ? PUBLISH_STEPS.findIndex((s) => s.key === activeStep) : -1;
  const canPublishDirectly = Boolean(parsedRepo && versionValid && sessionToken.trim());

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Feed Setup + Compose & Publish */}
        <div className="space-y-6 lg:col-span-7">
          {/* Card 1: GitHub Repository & Releases Feed */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  1. GitHub Repository &amp; Releases Feed
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Works out of the box with public GitHub repositories. Add an optional session token
                  below to inspect or publish to private repositories.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCheckReleases}
                  disabled={isVerifying || !repoInput.trim()}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                >
                  {isVerifying ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  <span>Check Releases</span>
                </button>
                {parsedRepo && (
                  <a
                    href={`${parsedRepo.url}/releases`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                  >
                    <span>Open Releases</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="gh-repo-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  GitHub Repository (owner/repo or URL)
                </label>
                <input
                  id="gh-repo-input"
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  onBlur={() => {
                    const parsed = parseGithubRepo(repoInput);
                    if (parsed && parsed.fullName !== config.updater.githubRepo) {
                      saveRepoSettings({ githubRepo: parsed.fullName });
                    }
                  }}
                  placeholder={`your-org/${config.pluginSlug}-pro`}
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="gh-asset-pattern"
                  className="block text-xs font-semibold text-slate-700"
                >
                  ZIP Asset Name{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="gh-asset-pattern"
                  type="text"
                  value={assetPattern}
                  onChange={(e) => setAssetPattern(e.target.value)}
                  onBlur={() => saveRepoSettings({ githubAssetPattern: assetPattern.trim() })}
                  placeholder={`${primaryZipName} (auto)`}
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Leave blank to auto-match <code className="font-mono text-slate-700">{primaryZipName}</code>.
                </p>
              </div>
            </div>

            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includePrereleases}
                onChange={(e) => {
                  setIncludePrereleases(e.target.checked);
                  saveRepoSettings({ githubIncludePrereleases: e.target.checked });
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>
                Allow WordPress to track GitHub <strong className="font-semibold text-slate-900">pre-releases</strong> (beta / RC tags)
              </span>
            </label>

            {/* Inset Session Token Card */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-4 space-y-2.5">
              <label
                htmlFor="gh-session-token"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-800"
              >
                <KeyRound className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span>Session GitHub Token (Optional — Private Repos &amp; Direct Publish)</span>
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    id="gh-session-token"
                    type={showToken ? 'text' : 'password'}
                    value={sessionToken}
                    onChange={(e) => setSessionToken(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="github_pat_... (Fine-grained PAT with Contents: Read & Write)"
                    className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white pl-3 pr-10 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((prev) => !prev)}
                    aria-label={showToken ? 'Hide token' : 'Show token'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {sessionToken && (
                  <button
                    type="button"
                    onClick={() => setSessionToken('')}
                    className="inline-flex min-h-[42px] shrink-0 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Held strictly in browser memory for this session — never saved to browser storage or
                bundled into exported plugin ZIPs. Configure private-repo read tokens separately inside
                WordPress Admin or <code className="font-mono text-slate-700">wp-config.php</code>.
              </p>
            </div>

            {/* Verification Summary */}
            {verifyResult?.ok && verifyResult.repo && (
              <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="font-semibold text-slate-900">{verifyResult.repo.fullName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{verifyResult.isPrivate ? 'Private' : 'Public'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {verifyResult.defaultBranch || 'main'}
                  </span>
                  {verifyResult.rateLimitRemaining !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {verifyResult.rateLimitRemaining} API left
                      </span>
                    </>
                  )}
                </div>
                {verifyResult.latestRelease ? (
                  <a
                    href={verifyResult.latestRelease.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs font-medium text-blue-700 hover:underline whitespace-nowrap tabular-nums"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    Latest: {verifyResult.latestRelease.tagName}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-slate-500">No published releases yet</span>
                )}
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}
          </section>

          {/* Card 2: Compose & Publish GitHub Release */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                2. Compose &amp; Publish GitHub Release
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Compile a WordPress-ready ZIP with embedded SHA-256 verification and either publish
                directly to GitHub Releases or download the release bundle for manual upload.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="gh-target-version"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Release Version (SemVer)
                </label>
                <input
                  id="gh-target-version"
                  type="text"
                  value={targetVersion}
                  onChange={(e) => setTargetVersion(e.target.value)}
                  placeholder="3.5.1"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                {!versionValid && (
                  <p className="mt-1 text-[11px] text-red-600">
                    Use semantic format X.Y.Z (for example, 3.5.1).
                  </p>
                )}
              </div>

              <div>
                <div className="block text-xs font-semibold text-slate-700">
                  Release Tag &amp; Primary Asset
                </div>
                <div className="mt-1.5 flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-700 tabular-nums truncate">
                  {tagPreview} · {primaryZipName}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="gh-release-notes"
                className="block text-xs font-semibold text-slate-700"
              >
                Release Notes (displayed in GitHub Releases &amp; WordPress &ldquo;View details&rdquo;)
              </label>
              <textarea
                id="gh-release-notes"
                rows={3}
                value={releaseNotes}
                onChange={(e) => setReleaseNotes(e.target.value)}
                onBlur={() => saveRepoSettings({ releaseNotes })}
                placeholder={`Added dual-source Google Drive and GitHub Releases publishing with SHA-256 package verification and native WordPress ${config.wpTestedUpTo} Plugins page auto-updates.`}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="space-y-2.5">
              <label className="flex min-h-[28px] cursor-pointer items-center gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={uploadVersionedArchive}
                  onChange={(e) => {
                    setUploadVersionedArchive(e.target.checked);
                    saveRepoSettings({ githubUploadVersionedArchive: e.target.checked });
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>
                  Also upload versioned archive asset{' '}
                  <code className="font-mono text-slate-900">{versionedZipName}</code> alongside{' '}
                  <code className="font-mono text-slate-900">{primaryZipName}</code>
                </span>
              </label>

              <label className="flex min-h-[28px] cursor-pointer items-center gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={publishAsPrerelease}
                  onChange={(e) => setPublishAsPrerelease(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Mark this GitHub Release as a pre-release</span>
              </label>

              <label className="flex min-h-[28px] cursor-pointer items-center gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={requireSha256}
                  onChange={(e) => {
                    setRequireSha256(e.target.checked);
                    saveRepoSettings({ requireSha256: e.target.checked });
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Require SHA-256 checksum verification before WordPress installs updates</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleDownloadBundle}
                disabled={isBundling || !versionValid}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                {isBundling ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                )}
                <span>Download Release Bundle (.zip)</span>
              </button>

              <button
                type="button"
                onClick={handleOpenPublishConfirm}
                disabled={isPublishing || !versionValid}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap ${
                  canPublishDirectly
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-slate-500 hover:bg-slate-600'
                }`}
              >
                <CloudUpload className="h-3.5 w-3.5" />
                <span>Publish to GitHub Releases</span>
              </button>
            </div>
          </section>

          {/* Latest Published GitHub Release Summary */}
          {(lastResult || config.updater.lastGithubReleaseTag) && (
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:px-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Last Published Release</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono tabular-nums">
                    {lastResult?.tagName || config.updater.lastGithubReleaseTag}
                  </span>
                  {lastResult && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-mono font-normal text-slate-600 tabular-nums">
                        {formatBytes(lastResult.zipSizeBytes)}
                      </span>
                    </>
                  )}
                </div>
                {(lastResult?.releaseUrl || config.updater.lastGithubReleaseUrl) && (
                  <a
                    href={lastResult?.releaseUrl || config.updater.lastGithubReleaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline whitespace-nowrap"
                  >
                    Open Release <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Embedded GitHub Releases Updater Card */}
        <aside className="lg:col-span-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Embedded GitHub Releases Updater
              </h2>
            </div>

            {/* Primary WordPress Update Feed */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  Primary WordPress Update Feed
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 whitespace-nowrap">
                  {parsedRepo ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Ready</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>Repository Needed</span>
                    </>
                  )}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-slate-600">
                  GitHub Releases API Endpoint (HTTPS)
                </div>
                <div className="rounded-lg border border-dashed border-slate-300 bg-white px-3.5 py-3 font-mono text-[11px] leading-relaxed text-slate-600 break-all">
                  {githubApiEndpoint ||
                    'Enter your GitHub repository (owner/repo) on the left to embed the GitHub Releases feed inside your exported WordPress plugin.'}
                </div>
              </div>
            </div>

            {/* Enable Self-Hosted Plugin Updater Switch Card */}
            <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4">
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-slate-900">
                  Enable Self-Hosted Plugin Updater
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Embeds <code className="font-mono text-slate-700">Updater</code> with Google Drive &amp; GitHub Releases support.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(config.updater.enabled)}
                aria-label="Enable self-hosted plugin updater"
                onClick={() => {
                  const nextVal = !config.updater.enabled;
                  saveRepoSettings({ enabled: nextVal });
                  onToast(
                    nextVal
                      ? 'Self-hosted plugin updater enabled for exported builds.'
                      : 'Self-hosted plugin updater disabled.'
                  );
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  config.updater.enabled ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    config.updater.enabled ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* wp-config.php Constants Snippet */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  WordPress <code className="font-mono">wp-config.php</code> Constants (Optional)
                </span>
                <button
                  type="button"
                  onClick={() => copyText(wpConfigSnippet, 'wp-config.php snippet', 'snippet')}
                  className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded px-1.5 text-[11px] font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                >
                  {copiedKey === 'snippet' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>Copy Snippet</span>
                </button>
              </div>
              <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
                <code>{wpConfigSnippet}</code>
              </pre>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Private repositories also support entering a read-only token inside{' '}
                <strong className="font-semibold text-slate-700">
                  WP Admin → {config.pluginName} → Updates
                </strong>
                . WordPress sends the token only to{' '}
                <code className="font-mono text-slate-700">api.github.com</code> and never forwards
                it to CDN download hosts.
              </p>
            </div>

            {/* Last SHA-256 Digest */}
            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-500">Last SHA-256 Digest</span>
                {latestShaDigest && (
                  <button
                    type="button"
                    onClick={() => copyText(latestShaDigest, 'SHA-256 digest', 'sha')}
                    className="inline-flex min-h-[24px] items-center gap-1 rounded px-1.5 text-[11px] font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                  >
                    {copiedKey === 'sha' ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>Copy</span>
                  </button>
                )}
              </div>
              <div className="truncate rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 font-mono text-[11px] text-slate-700">
                {latestShaDigest || 'No release compiled yet'}
              </div>
            </div>
          </section>
        </aside>
      </div>

      {/* Confirmation & Progress Modal */}
      {confirmOpen && parsedRepo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gh-publish-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 id="gh-publish-modal-title" className="text-sm font-bold text-slate-900">
                {isPublishing ? `Publishing ${tagPreview} to GitHub…` : 'Confirm GitHub Release'}
              </h3>
              {!isPublishing && (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  aria-label="Close confirmation dialog"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="space-y-4 p-5 text-xs">
              {isPublishing ? (
                <ol className="space-y-2.5">
                  {PUBLISH_STEPS.map((step, idx) => {
                    const done = activeStepIdx > idx;
                    const current = activeStepIdx === idx;
                    return (
                      <li
                        key={step.key}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 ${
                          current
                            ? 'border-blue-200 bg-blue-50/70 text-blue-900'
                            : done
                            ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                            : 'border-slate-200 bg-slate-50/60 text-slate-500'
                        }`}
                      >
                        {current ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" />
                        ) : done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <span className="h-4 w-4 shrink-0 rounded-full border border-slate-300" />
                        )}
                        <span className="font-medium">{step.label}</span>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <>
                  <dl className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 sm:grid-cols-2">
                    <div>
                      <dt className="text-[11px] font-medium text-slate-500">Repository</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                        {parsedRepo.fullName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-slate-500">Release Tag</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {tagPreview}
                        {publishAsPrerelease ? ' (pre-release)' : ''}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-medium text-slate-500">Assets to Upload</dt>
                      <dd className="mt-0.5 font-mono text-[11px] text-slate-700">
                        {primaryZipName}
                        {uploadVersionedArchive ? ` · ${versionedZipName}` : ''} ·{' '}
                        {config.pluginSlug}-update-manifest.json · .sha256
                      </dd>
                    </div>
                  </dl>
                  <p className="leading-relaxed text-slate-600">
                    Your session token is used only for this upload request and is never bundled inside
                    the compiled plugin ZIP.
                  </p>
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
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Confirm &amp; Publish</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
