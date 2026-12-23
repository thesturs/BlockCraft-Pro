import { StudioConfig } from '../types/plugin';

export interface ParsedGithubRepo {
  owner: string;
  repo: string;
  fullName: string;
  url: string;
}

export interface GithubAssetSummary {
  id: number;
  name: string;
  size: number;
  contentType: string;
  downloadUrl: string;
  apiUrl: string;
}

export interface GithubReleaseSummary {
  id: number;
  tagName: string;
  name: string;
  htmlUrl: string;
  prerelease: boolean;
  draft: boolean;
  publishedAt: string;
  body: string;
  assets: GithubAssetSummary[];
}

export interface GithubRepoCheckResult {
  ok: boolean;
  repo: ParsedGithubRepo | null;
  isPrivate: boolean;
  defaultBranch: string;
  canPush: boolean | null;
  latestRelease: GithubReleaseSummary | null;
  rateLimitRemaining: number | null;
  error: string | null;
}

export type GithubPublishStepKey =
  | 'compile-hash'
  | 'create-release'
  | 'upload-zip'
  | 'upload-manifest';

export interface GithubReleaseBundle {
  version: string;
  tagName: string;
  zipFileName: string;
  versionedZipFileName: string | null;
  manifestFileName: string;
  checksumFileName: string;
  zipBlob: Blob;
  zipSizeBytes: number;
  sha256: string;
  manifestJson: string;
  checksumText: string;
  releaseNotes: string;
}

export interface GithubPublishResult {
  version: string;
  tagName: string;
  releaseId: number;
  releaseUrl: string;
  zipFileName: string;
  versionedZipFileName: string | null;
  zipAssetUrl: string;
  manifestFileName: string;
  manifestAssetUrl: string;
  sha256: string;
  zipSizeBytes: number;
  publishedAt: string;
  prerelease: boolean;
}

const GITHUB_API_BASE = 'https://api.github.com';
const SAFE_SEGMENT_REGEX = /^[A-Za-z0-9_.-]{1,100}$/;

export function parseGithubRepo(rawInput: string): ParsedGithubRepo | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  let owner = '';
  let repo = '';

  if (/^https?:\/\//i.test(trimmed)) {
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return null;
    }
    if (parsed.hostname.toLowerCase() !== 'github.com' && parsed.hostname.toLowerCase() !== 'www.github.com') {
      return null;
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    owner = segments[0];
    repo = segments[1].replace(/\.git$/i, '');
  } else {
    const cleaned = trimmed.replace(/^github\.com\//i, '').replace(/\/+$/, '');
    const parts = cleaned.split('/').filter(Boolean);
    if (parts.length !== 2) return null;
    owner = parts[0];
    repo = parts[1].replace(/\.git$/i, '');
  }

  if (!SAFE_SEGMENT_REGEX.test(owner) || !SAFE_SEGMENT_REGEX.test(repo)) {
    return null;
  }

  const fullName = `${owner}/${repo}`;
  return {
    owner,
    repo,
    fullName,
    url: `https://github.com/${fullName}`,
  };
}

function buildGithubHeaders(token?: string, accept = 'application/vnd.github+json'): HeadersInit {
  const headers: Record<string, string> = {
    Accept: accept,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const cleanToken = (token || '').trim();
  if (cleanToken) {
    headers.Authorization = `Bearer ${cleanToken}`;
  }
  return headers;
}

function readRateLimit(res: Response): number | null {
  const raw = res.headers.get('x-ratelimit-remaining');
  if (raw === null) return null;
  const parsed = parseInt(raw, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function formatGithubHttpError(status: number, context: string, hasToken: boolean, rateRemaining: number | null): string {
  if (status === 401) {
    return 'GitHub rejected the access token (HTTP 401). Verify the token has not expired and has repository access.';
  }
  if (status === 403 && rateRemaining === 0) {
    return hasToken
      ? 'GitHub API rate limit reached for this token (HTTP 403). Wait briefly and try again.'
      : 'GitHub anonymous rate limit reached (HTTP 403). Add an optional GitHub token or rely on Google Drive fallback.';
  }
  if (status === 403) {
    return `GitHub denied permission to ${context} (HTTP 403). Fine-grained tokens need Contents: Read and write permission.`;
  }
  if (status === 404) {
    return hasToken
      ? `Repository or release not found while trying to ${context} (HTTP 404). Verify owner/repo spelling and token repository access.`
      : `Repository not found (HTTP 404). If this is a private repository, enter an optional GitHub access token first.`;
  }
  if (status === 422) {
    return `GitHub rejected the request to ${context} (HTTP 422). The tag or release may already exist.`;
  }
  return `GitHub returned HTTP ${status} while trying to ${context}.`;
}

function normalizeRelease(raw: Record<string, unknown>): GithubReleaseSummary {
  const rawAssets = Array.isArray(raw.assets) ? raw.assets : [];
  const assets: GithubAssetSummary[] = rawAssets
    .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
    .map((a) => ({
      id: typeof a.id === 'number' ? a.id : 0,
      name: typeof a.name === 'string' ? a.name : '',
      size: typeof a.size === 'number' ? a.size : 0,
      contentType: typeof a.content_type === 'string' ? a.content_type : '',
      downloadUrl: typeof a.browser_download_url === 'string' ? a.browser_download_url : '',
      apiUrl: typeof a.url === 'string' ? a.url : '',
    }))
    .filter((a) => a.name.length > 0);

  return {
    id: typeof raw.id === 'number' ? raw.id : 0,
    tagName: typeof raw.tag_name === 'string' ? raw.tag_name : '',
    name: typeof raw.name === 'string' ? raw.name : '',
    htmlUrl: typeof raw.html_url === 'string' ? raw.html_url : '',
    prerelease: Boolean(raw.prerelease),
    draft: Boolean(raw.draft),
    publishedAt: typeof raw.published_at === 'string' ? raw.published_at : '',
    body: typeof raw.body === 'string' ? raw.body : '',
    assets,
  };
}

export async function verifyGithubRepository(params: {
  repoInput: string;
  token?: string;
  includePrereleases?: boolean;
}): Promise<GithubRepoCheckResult> {
  const parsed = parseGithubRepo(params.repoInput);
  if (!parsed) {
    return {
      ok: false,
      repo: null,
      isPrivate: false,
      defaultBranch: '',
      canPush: null,
      latestRelease: null,
      rateLimitRemaining: null,
      error: 'Enter a valid GitHub repository as owner/repo or https://github.com/owner/repo.',
    };
  }

  const hasToken = Boolean(params.token && params.token.trim());
  const headers = buildGithubHeaders(params.token);

  try {
    const repoRes = await fetch(`${GITHUB_API_BASE}/repos/${parsed.owner}/${parsed.repo}`, {
      headers,
    });
    const rateRemaining = readRateLimit(repoRes);

    if (!repoRes.ok) {
      return {
        ok: false,
        repo: parsed,
        isPrivate: false,
        defaultBranch: '',
        canPush: null,
        latestRelease: null,
        rateLimitRemaining: rateRemaining,
        error: formatGithubHttpError(repoRes.status, 'read repository metadata', hasToken, rateRemaining),
      };
    }

    const repoData = (await repoRes.json()) as Record<string, unknown>;
    const perms =
      repoData.permissions && typeof repoData.permissions === 'object'
        ? (repoData.permissions as Record<string, unknown>)
        : null;

    let latestRelease: GithubReleaseSummary | null = null;
    const relRes = await fetch(
      `${GITHUB_API_BASE}/repos/${parsed.owner}/${parsed.repo}/releases?per_page=10`,
      { headers }
    );
    const relRate = readRateLimit(relRes);

    if (relRes.ok) {
      const releasesRaw = (await relRes.json()) as unknown;
      if (Array.isArray(releasesRaw)) {
        const candidates = releasesRaw
          .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
          .map(normalizeRelease)
          .filter((r) => !r.draft && (params.includePrereleases ? true : !r.prerelease));
        latestRelease = candidates[0] || null;
      }
    }

    return {
      ok: true,
      repo: parsed,
      isPrivate: Boolean(repoData.private),
      defaultBranch: typeof repoData.default_branch === 'string' ? repoData.default_branch : 'main',
      canPush: perms ? Boolean(perms.push || perms.admin) : null,
      latestRelease,
      rateLimitRemaining: relRate ?? rateRemaining,
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      repo: parsed,
      isPrivate: false,
      defaultBranch: '',
      canPush: null,
      latestRelease: null,
      rateLimitRemaining: null,
      error: err instanceof Error ? err.message : 'Network error while connecting to GitHub.',
    };
  }
}

export async function computeBlobSha256Hex(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function releaseNotesToHtml(notes: string, version: string): string {
  const trimmed = notes.trim();
  if (!trimmed) {
    return `<p>Release ${escapeHtml(version)} published via GitHub Releases.</p>`;
  }
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const bullets = lines.map((l) => `<li>${escapeHtml(l.replace(/^[-*•]\s*/, ''))}</li>`).join('');
  return `<h4>Version ${escapeHtml(version)}</h4><ul>${bullets}</ul>`;
}

export async function compileGithubReleaseBundle(params: {
  config: StudioConfig;
  repoInput: string;
  targetVersion: string;
  tagPrefix: string;
  releaseNotes: string;
  uploadVersionedArchive?: boolean;
  requireSha256?: boolean;
}): Promise<GithubReleaseBundle> {
  const parsed = parseGithubRepo(params.repoInput);
  const slug = params.config.pluginSlug;
  const cleanPrefix = (params.tagPrefix ?? 'v').replace(/[^A-Za-z0-9._-]/g, '');
  const tagName = `${cleanPrefix}${params.targetVersion}`;
  const includeVersioned = params.uploadVersionedArchive !== false;
  const zipFileName = `${slug}-pro.zip`;
  const versionedZipFileName = includeVersioned
    ? `${slug}-pro-v${params.targetVersion}.zip`
    : null;
  const manifestFileName = `${slug}-update-manifest.json`;
  const checksumFileName = `${zipFileName}.sha256`;

  const publishConfig: StudioConfig = {
    ...params.config,
    pluginVersion: params.targetVersion,
    updater: {
      ...params.config.updater,
      enabled: true,
      githubRepo: parsed ? parsed.fullName : params.config.updater.githubRepo,
      githubTagPrefix: cleanPrefix,
      githubUploadVersionedArchive: includeVersioned,
      requireSha256: Boolean(params.requireSha256 ?? params.config.updater.requireSha256),
      releaseNotes: params.releaseNotes,
    },
  };

  const { buildPluginZipBlob } = await import('../compiler/pluginPackageCompiler');
  const zipBlob = await buildPluginZipBlob(publishConfig);
  const sha256 = await computeBlobSha256Hex(zipBlob);
  const nowIso = new Date().toISOString();

  const expectedZipDownloadUrl = parsed
    ? `https://github.com/${parsed.fullName}/releases/download/${encodeURIComponent(tagName)}/${encodeURIComponent(zipFileName)}`
    : '';

  const manifestObj = {
    slug: `${slug}-pro`,
    name: params.config.pluginName,
    version: params.targetVersion,
    tested: params.config.wpTestedUpTo,
    requires: params.config.wpRequiresAtLeast,
    requires_php: params.config.phpRequires,
    last_updated: nowIso,
    source: 'github',
    release_tag: tagName,
    download_url: expectedZipDownloadUrl,
    sha256,
    homepage: parsed ? parsed.url : 'https://blockcraft.local/',
    sections: {
      description: `${params.config.pluginName} — Unified WordPress Gutenberg block suite, Mega Menu, Block Manager, Custom Blocks, flat-file snippets, and performance suite.`,
      changelog: releaseNotesToHtml(params.releaseNotes, params.targetVersion),
    },
  };

  return {
    version: params.targetVersion,
    tagName,
    zipFileName,
    versionedZipFileName,
    manifestFileName,
    checksumFileName,
    zipBlob,
    zipSizeBytes: zipBlob.size,
    sha256,
    manifestJson: JSON.stringify(manifestObj, null, 2),
    checksumText: `${sha256}  ${zipFileName}\n`,
    releaseNotes: params.releaseNotes.trim(),
  };
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadGithubReleaseBundle(bundle: GithubReleaseBundle): void {
  triggerBrowserDownload(bundle.zipBlob, bundle.zipFileName);
  let delay = 250;
  if (bundle.versionedZipFileName) {
    const versionedName = bundle.versionedZipFileName;
    window.setTimeout(() => {
      triggerBrowserDownload(bundle.zipBlob, versionedName);
    }, delay);
    delay += 250;
  }
  window.setTimeout(() => {
    triggerBrowserDownload(
      new Blob([bundle.manifestJson], { type: 'application/json' }),
      bundle.manifestFileName
    );
  }, delay);
  window.setTimeout(() => {
    triggerBrowserDownload(
      new Blob([bundle.checksumText], { type: 'text/plain;charset=utf-8' }),
      bundle.checksumFileName
    );
  }, delay + 250);
}

function resolveSafeUploadEndpoint(uploadUrlTemplate: string, fileName: string): string {
  const baseUrl = uploadUrlTemplate.replace(/\{[^}]*\}/g, '');
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error('GitHub returned an invalid release asset upload URL.');
  }
  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'uploads.github.com') {
    throw new Error('Blocked release upload: unexpected upload host returned by GitHub.');
  }
  parsed.searchParams.set('name', fileName);
  return parsed.toString();
}

async function uploadGithubReleaseAsset(params: {
  uploadUrlTemplate: string;
  token: string;
  fileName: string;
  contentType: string;
  body: Blob;
}): Promise<GithubAssetSummary> {
  const endpoint = resolveSafeUploadEndpoint(params.uploadUrlTemplate, params.fileName);
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': params.contentType,
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: params.body,
  });

  if (!res.ok) {
    throw new Error(
      formatGithubHttpError(res.status, `upload asset "${params.fileName}"`, true, readRateLimit(res))
    );
  }

  const data = (await res.json()) as Record<string, unknown>;
  return {
    id: typeof data.id === 'number' ? data.id : 0,
    name: typeof data.name === 'string' ? data.name : params.fileName,
    size: typeof data.size === 'number' ? data.size : params.body.size,
    contentType: typeof data.content_type === 'string' ? data.content_type : params.contentType,
    downloadUrl: typeof data.browser_download_url === 'string' ? data.browser_download_url : '',
    apiUrl: typeof data.url === 'string' ? data.url : '',
  };
}

export async function publishPluginReleaseToGithub(params: {
  config: StudioConfig;
  repoInput: string;
  token: string;
  targetVersion: string;
  tagPrefix: string;
  releaseNotes: string;
  prerelease: boolean;
  uploadVersionedArchive?: boolean;
  requireSha256?: boolean;
  onStep?: (step: GithubPublishStepKey) => void;
}): Promise<GithubPublishResult> {
  const parsed = parseGithubRepo(params.repoInput);
  if (!parsed) {
    throw new Error('Enter a valid GitHub repository (owner/repo or https://github.com/owner/repo).');
  }
  const cleanToken = params.token.trim();
  if (!cleanToken) {
    throw new Error('A session GitHub Personal Access Token with Contents: Read and write is required to publish directly.');
  }

  params.onStep?.('compile-hash');
  const bundle = await compileGithubReleaseBundle({
    config: params.config,
    repoInput: parsed.fullName,
    targetVersion: params.targetVersion,
    tagPrefix: params.tagPrefix,
    releaseNotes: params.releaseNotes,
    uploadVersionedArchive: params.uploadVersionedArchive,
    requireSha256: params.requireSha256,
  });

  params.onStep?.('create-release');
  // Guard against accidental duplicate tag collision before creating
  const existingRes = await fetch(
    `${GITHUB_API_BASE}/repos/${parsed.owner}/${parsed.repo}/releases/tags/${encodeURIComponent(bundle.tagName)}`,
    { headers: buildGithubHeaders(cleanToken) }
  );
  if (existingRes.ok) {
    throw new Error(
      `Release tag "${bundle.tagName}" already exists in ${parsed.fullName}. Bump the version number before publishing.`
    );
  }

  const releaseBody = bundle.releaseNotes
    ? `${bundle.releaseNotes}\n\n---\nSHA-256 (\`${bundle.zipFileName}\`): \`${bundle.sha256}\``
    : `Release ${bundle.version} compiled from BlockCraft Pro Studio.\n\nSHA-256 (\`${bundle.zipFileName}\`): \`${bundle.sha256}\``;

  const createRes = await fetch(
    `${GITHUB_API_BASE}/repos/${parsed.owner}/${parsed.repo}/releases`,
    {
      method: 'POST',
      headers: {
        ...buildGithubHeaders(cleanToken),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tag_name: bundle.tagName,
        name: `${params.config.pluginName} ${bundle.tagName}`,
        body: releaseBody,
        draft: false,
        prerelease: params.prerelease,
      }),
    }
  );

  if (!createRes.ok) {
    throw new Error(
      formatGithubHttpError(createRes.status, `create release "${bundle.tagName}"`, true, readRateLimit(createRes))
    );
  }

  const created = (await createRes.json()) as Record<string, unknown>;
  const uploadUrlTemplate = typeof created.upload_url === 'string' ? created.upload_url : '';
  const releaseId = typeof created.id === 'number' ? created.id : 0;
  const releaseUrl = typeof created.html_url === 'string' ? created.html_url : `${parsed.url}/releases/tag/${encodeURIComponent(bundle.tagName)}`;
  const publishedAt = typeof created.published_at === 'string' ? created.published_at : new Date().toISOString();

  if (!uploadUrlTemplate) {
    throw new Error('GitHub created the release but did not return an asset upload URL.');
  }

  params.onStep?.('upload-zip');
  const zipAsset = await uploadGithubReleaseAsset({
    uploadUrlTemplate,
    token: cleanToken,
    fileName: bundle.zipFileName,
    contentType: 'application/zip',
    body: bundle.zipBlob,
  });

  if (bundle.versionedZipFileName) {
    await uploadGithubReleaseAsset({
      uploadUrlTemplate,
      token: cleanToken,
      fileName: bundle.versionedZipFileName,
      contentType: 'application/zip',
      body: bundle.zipBlob,
    });
  }

  params.onStep?.('upload-manifest');
  const manifestObj = JSON.parse(bundle.manifestJson) as Record<string, unknown>;
  if (zipAsset.downloadUrl) {
    manifestObj.download_url = zipAsset.downloadUrl;
  }
  const finalManifestBlob = new Blob([JSON.stringify(manifestObj, null, 2)], {
    type: 'application/json',
  });
  const manifestAsset = await uploadGithubReleaseAsset({
    uploadUrlTemplate,
    token: cleanToken,
    fileName: bundle.manifestFileName,
    contentType: 'application/json',
    body: finalManifestBlob,
  });

  await uploadGithubReleaseAsset({
    uploadUrlTemplate,
    token: cleanToken,
    fileName: bundle.checksumFileName,
    contentType: 'text/plain;charset=utf-8',
    body: new Blob([bundle.checksumText], { type: 'text/plain;charset=utf-8' }),
  });

  return {
    version: bundle.version,
    tagName: bundle.tagName,
    releaseId,
    releaseUrl,
    zipFileName: bundle.zipFileName,
    versionedZipFileName: bundle.versionedZipFileName,
    zipAssetUrl: zipAsset.downloadUrl || zipAsset.apiUrl,
    manifestFileName: bundle.manifestFileName,
    manifestAssetUrl: manifestAsset.downloadUrl || manifestAsset.apiUrl,
    sha256: bundle.sha256,
    zipSizeBytes: bundle.zipSizeBytes,
    publishedAt,
    prerelease: params.prerelease,
  };
}
