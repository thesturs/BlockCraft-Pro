import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderGit2,
  Loader2,
  Lock,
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

function bumpVersion(version: string, part: 'patch' | 'minor'): string {
  const parts = version.split('.').map((n) => parseInt(n, 10) || 0);
  const major = parts[0] ?? 3;
  const minor = parts[1] ?? 5;
  const patch = parts[2] ?? 0;
  if (part === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const PUBLISH_STEPS: Array<{ key: GithubPublishStepKey; label: string }> = [
  { key: 'compile-hash', label: 'Compile plugin ZIP, manifest JSON, and SHA-256 digest' },
  { key: 'create-release', label: 'Create GitHub Release tag and release notes' },
  { key: 'upload-zip', label: 'Upload compiled plugin ZIP release asset' },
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
  const [publishAsPrerelease, setPublishAsPrerelease] = useState(false);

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

  const parsedRepo = parseGithubRepo(repoInput);
  const versionValid = SEMVER_REGEX.test(targetVersion.trim());
  const cleanPrefix = (tagPrefix || 'v').replace(/[^A-Za-z0-9._-]/g, '');
  const tagPreview = `${cleanPrefix}${targetVersion.trim() || config.pluginVersion}`;
  const wpConstantName = `${config.pluginSlug.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_GITHUB_TOKEN`;

  const saveRepoSettings = (overrides?: Partial<StudioConfig['updater']>) => {
    const parsed = parseGithubRepo(overrides?.githubRepo ?? repoInput);
    onChange({
      ...config,
      updater: {
        ...config.updater,
        enabled: true,
        githubRepo: parsed ? parsed.fullName : (overrides?.githubRepo ?? repoInput).trim(),
        githubTagPrefix: (overrides?.githubTagPrefix ?? cleanPrefix),
        githubAssetPattern: (overrides?.githubAssetPattern ?? assetPattern).trim(),
        githubIncludePrereleases: overrides?.githubIncludePrereleases ?? includePrereleases,
        releaseNotes: overrides?.releaseNotes ?? releaseNotes,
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

  const handleVerifyRepo = async () => {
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
        saveRepoSettings({ githubRepo: result.repo.fullName });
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
      setErrorMsg('Target version must use semantic format X.Y.Z (for example, 3.5.0).');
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
      });
      downloadGithubReleaseBundle(bundle);
      if (parsedRepo) {
        saveRepoSettings({ githubRepo: parsedRepo.fullName });
      }
      onToast(
        `Downloaded release bundle for ${bundle.tagName} (${bundle.zipFileName}, manifest JSON, and SHA-256).`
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
      setErrorMsg('Enter and verify a GitHub repository (owner/repo) before publishing.');
      return;
    }
    if (!versionValid) {
      setErrorMsg('Target version must use semantic format X.Y.Z (for example, 3.5.0).');
      return;
    }
    if (!sessionToken.trim()) {
      setErrorMsg(
        'Enter a session GitHub Personal Access Token (with Contents: Read and write) to publish directly, or click Download Release Bundle to upload manually.'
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

  return (
    <div className="space-y-6">
      {/* Repository Connection & Settings */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">GitHub Repository Configuration</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Works immediately with public GitHub repositories using zero stored secrets. Add an optional
              Personal Access Token for private repositories or direct publishing from Studio.
            </p>
          </div>
          {parsedRepo && (
            <a
              href={`${parsedRepo.url}/releases`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <FolderGit2 className="h-3.5 w-3.5 text-slate-500" />
              <span>View Releases</span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label
              htmlFor="gh-repo-input"
              className="block text-xs font-semibold text-slate-700"
            >
              GitHub Repository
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
              placeholder="owner/repo or https://github.com/owner/repo"
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="gh-tag-prefix"
              className="block text-xs font-semibold text-slate-700"
            >
              Tag Prefix
            </label>
            <input
              id="gh-tag-prefix"
              type="text"
              value={tagPrefix}
              onChange={(e) => setTagPrefix(e.target.value)}
              onBlur={() => saveRepoSettings({ githubTagPrefix: cleanPrefix })}
              placeholder="v"
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="gh-asset-pattern"
              className="block text-xs font-semibold text-slate-700"
            >
              Asset Match Filter (Optional)
            </label>
            <input
              id="gh-asset-pattern"
              type="text"
              value={assetPattern}
              onChange={(e) => setAssetPattern(e.target.value)}
              onBlur={() => saveRepoSettings({ githubAssetPattern: assetPattern.trim() })}
              placeholder={`${config.pluginSlug}-pro`}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Session-only Token Field */}
        <div className="border-t border-slate-100 pt-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="gh-session-token"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Lock className="h-3.5 w-3.5 text-slate-400" />
                <span>Optional GitHub Access Token (Session Only)</span>
              </label>
              <div className="mt-1.5 flex gap-2">
                <div className="relative flex-1">
                  <input
                    id="gh-session-token"
                    type={showToken ? 'text' : 'password'}
                    value={sessionToken}
                    onChange={(e) => setSessionToken(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="github_pat_... (only needed for private repos or direct publishing)"
                    className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white pl-3 pr-10 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Held strictly in memory for this browser tab — never saved to localStorage, JSON exports,
                or compiled plugin ZIPs. For private WordPress update checks, add{' '}
                <code className="font-mono text-slate-700">{wpConstantName}</code> in{' '}
                <code className="font-mono text-slate-700">wp-config.php</code> or save a token inside{' '}
                <strong>WP Admin → Updates</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleVerifyRepo}
                disabled={isVerifying || !repoInput.trim()}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                {isVerifying ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                )}
                <span>Verify Repository</span>
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includePrereleases}
                onChange={(e) => {
                  setIncludePrereleases(e.target.checked);
                  saveRepoSettings({ githubIncludePrereleases: e.target.checked });
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Include GitHub pre-releases when checking for updates</span>
            </label>
          </div>
        </div>

        {/* Verification Summary */}
        {verifyResult?.ok && verifyResult.repo && (
          <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-semibold text-slate-900">{verifyResult.repo.fullName}</span>
              <span aria-hidden="true">·</span>
              <span>{verifyResult.isPrivate ? 'Private repository' : 'Public repository'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Branch: {verifyResult.defaultBranch || 'main'}
              </span>
              {verifyResult.canPush !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{verifyResult.canPush ? 'Publish permitted' : 'Read-only access'}</span>
                </>
              )}
              {verifyResult.rateLimitRemaining !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    API quota: {verifyResult.rateLimitRemaining} left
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

      {/* Release Bundler & Direct Publisher */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Release Bundle &amp; Direct GitHub Publish
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Compile the plugin ZIP, manifest JSON, and SHA-256 checksum to upload manually or publish
              straight to GitHub Releases.
            </p>
          </div>
          <div className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
            Tag preview: <strong className="text-slate-900">{tagPreview}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label
              htmlFor="gh-target-version"
              className="block text-xs font-semibold text-slate-700"
            >
              Target Release Version
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="gh-target-version"
                type="text"
                value={targetVersion}
                onChange={(e) => setTargetVersion(e.target.value)}
                placeholder="3.5.0"
                className="min-h-[42px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="button"
                onClick={() => setTargetVersion(bumpVersion(targetVersion, 'patch'))}
                className="min-h-[42px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                +Patch
              </button>
              <button
                type="button"
                onClick={() => setTargetVersion(bumpVersion(targetVersion, 'minor'))}
                className="min-h-[42px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                +Minor
              </button>
            </div>
            {!versionValid && (
              <p className="mt-1 text-[11px] text-red-600">
                Use semantic version format X.Y.Z (e.g. 3.5.0).
              </p>
            )}
          </div>

          <div className="md:col-span-8">
            <label
              htmlFor="gh-release-notes"
              className="block text-xs font-semibold text-slate-700"
            >
              Release Notes (Changelog)
            </label>
            <textarea
              id="gh-release-notes"
              rows={3}
              value={releaseNotes}
              onChange={(e) => setReleaseNotes(e.target.value)}
              onBlur={() => saveRepoSettings({ releaseNotes })}
              placeholder="- Added dual-source update support for Google Drive and GitHub Releases&#10;- Added automatic source fallback and optional private-repo token support"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={publishAsPrerelease}
              onChange={(e) => setPublishAsPrerelease(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Mark published GitHub Release as pre-release</span>
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadBundle}
              disabled={isBundling || !versionValid}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              {isBundling ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              ) : (
                <Download className="h-3.5 w-3.5 text-slate-600" />
              )}
              <span>Download Release Bundle</span>
            </button>

            <button
              type="button"
              onClick={handleOpenPublishConfirm}
              disabled={isPublishing || !versionValid}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Publish GitHub Release</span>
            </button>
          </div>
        </div>
      </section>

      {/* Latest Published GitHub Release Summary */}
      {(lastResult || config.updater.lastGithubReleaseTag) && (
        <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Last Published GitHub Release</span>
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
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
              >
                Open Release <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {(lastResult?.sha256 || config.updater.lastGithubSha256) && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-700">
                SHA-256: {lastResult?.sha256 || config.updater.lastGithubSha256}
              </code>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    lastResult?.sha256 || config.updater.lastGithubSha256,
                    'SHA-256 digest',
                    'sha'
                  )
                }
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                {copiedKey === 'sha' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>Copy Hash</span>
              </button>
            </div>
          )}
        </section>
      )}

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
                        {config.pluginSlug}-pro-v{targetVersion.trim()}.zip ·{' '}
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
