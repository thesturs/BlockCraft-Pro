import { DEFAULT_CONFIG, PLUGIN_VERSION, STUDIO_VERSION } from '../data/defaultConfig';
import { SAMPLE_KIT_CONFIG } from '../data/sampleKitConfig';
import { StudioConfig } from '../types/plugin';

const STORAGE_KEY = 'blockcraft_pro_studio_config_v3';

function mergeCoreBlocks(existing: StudioConfig['coreBlocks']): StudioConfig['coreBlocks'] {
  const enabledBySlug = new Map(existing.map((b) => [b.slug, b.enabled]));
  const mergedDefaults = DEFAULT_CONFIG.coreBlocks.map((def) => ({
    ...structuredClone(def),
    enabled: enabledBySlug.has(def.slug) ? Boolean(enabledBySlug.get(def.slug)) : def.enabled,
  }));
  const defaultSlugs = new Set(DEFAULT_CONFIG.coreBlocks.map((b) => b.slug));
  const extras = existing.filter((b) => !defaultSlugs.has(b.slug));
  return [...mergedDefaults, ...extras];
}

function mergeCategories(existing: StudioConfig['categories']): StudioConfig['categories'] {
  const seen = new Set(existing.map((c) => c.slug));
  const missing = DEFAULT_CONFIG.categories.filter((c) => !seen.has(c.slug));
  return [...existing, ...structuredClone(missing)];
}

function mergeCompanionModules(
  existing?: StudioConfig['companionModules']
): StudioConfig['companionModules'] {
  if (!Array.isArray(existing) || existing.length === 0) {
    return structuredClone(DEFAULT_CONFIG.companionModules);
  }
  const byId = new Map(existing.map((m) => [m.id, m]));
  return DEFAULT_CONFIG.companionModules.map((def) => {
    const saved = byId.get(def.id);
    if (!saved) return structuredClone(def);
    return {
      ...structuredClone(def),
      enabled: typeof saved.enabled === 'boolean' ? saved.enabled : def.enabled,
      autoCheckUpdates:
        typeof saved.autoCheckUpdates === 'boolean'
          ? saved.autoCheckUpdates
          : def.autoCheckUpdates,
      manifestUrl:
        typeof saved.manifestUrl === 'string' && saved.manifestUrl.trim()
          ? saved.manifestUrl.trim()
          : def.defaultManifestUrl,
      repoUrl:
        typeof saved.repoUrl === 'string' && saved.repoUrl.trim()
          ? saved.repoUrl.trim()
          : def.defaultRepoUrl,
      primarySource:
        saved.primarySource === 'github' || saved.primarySource === 'drive'
          ? saved.primarySource
          : def.primarySource,
      autoFallback:
        typeof saved.autoFallback === 'boolean' ? saved.autoFallback : def.autoFallback,
      githubIncludePrereleases:
        typeof saved.githubIncludePrereleases === 'boolean'
          ? saved.githubIncludePrereleases
          : def.githubIncludePrereleases,
    };
  });
}

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  }
  return 0;
}

function resolvePluginVersion(saved?: unknown): string {
  if (typeof saved === 'string' && /^\d+\.\d+\.\d+$/.test(saved.trim())) {
    return compareSemver(saved.trim(), PLUGIN_VERSION) > 0 ? saved.trim() : PLUGIN_VERSION;
  }
  return PLUGIN_VERSION;
}

export function loadStudioConfig(): StudioConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CONFIG);
    const parsed = JSON.parse(raw) as Partial<StudioConfig>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.coreBlocks)) {
      return structuredClone(DEFAULT_CONFIG);
    }
    const sanitized = { ...(parsed as Record<string, unknown>) };
    delete sanitized.forms;
    return {
      ...structuredClone(DEFAULT_CONFIG),
      ...(sanitized as Partial<StudioConfig>),
      studioVersion: STUDIO_VERSION,
      pluginVersion: resolvePluginVersion(parsed.pluginVersion),
      categories: Array.isArray(parsed.categories)
        ? mergeCategories(parsed.categories)
        : structuredClone(DEFAULT_CONFIG.categories),
      coreBlocks: mergeCoreBlocks(parsed.coreBlocks),
      blockThemes: Array.isArray(parsed.blockThemes) ? parsed.blockThemes : [],
      blockManager: {
        ...structuredClone(DEFAULT_CONFIG.blockManager),
        ...(parsed.blockManager ?? {}),
      },
      snippetSettings: {
        ...structuredClone(DEFAULT_CONFIG.snippetSettings),
        ...(parsed.snippetSettings ?? {}),
      },
      snippets: Array.isArray(parsed.snippets)
        ? parsed.snippets
        : structuredClone(DEFAULT_CONFIG.snippets),
      animations: {
        ...structuredClone(DEFAULT_CONFIG.animations),
        ...(parsed.animations ?? {}),
        presets: Array.isArray(parsed.animations?.presets)
          ? parsed.animations.presets
          : structuredClone(DEFAULT_CONFIG.animations.presets),
      },
      megaMenu: {
        ...structuredClone(DEFAULT_CONFIG.megaMenu),
        ...(parsed.megaMenu ?? {}),
        menus: Array.isArray(parsed.megaMenu?.menus)
          ? parsed.megaMenu.menus
          : structuredClone(DEFAULT_CONFIG.megaMenu.menus),
      },
      performance: {
        ...structuredClone(DEFAULT_CONFIG.performance),
        ...(parsed.performance ?? {}),
        speculationExcludePaths: Array.isArray(parsed.performance?.speculationExcludePaths)
          ? parsed.performance.speculationExcludePaths
          : [],
        preconnectOrigins: Array.isArray(parsed.performance?.preconnectOrigins)
          ? parsed.performance.preconnectOrigins
          : [],
        dnsPrefetchOrigins: Array.isArray(parsed.performance?.dnsPrefetchOrigins)
          ? parsed.performance.dnsPrefetchOrigins
          : [],
        preloadImages: Array.isArray(parsed.performance?.preloadImages)
          ? parsed.performance.preloadImages
          : [],
      },
      updater: {
        ...structuredClone(DEFAULT_CONFIG.updater),
        ...(parsed.updater ?? {}),
        primarySource:
          parsed.updater?.primarySource === 'github' || parsed.updater?.primarySource === 'drive'
            ? parsed.updater.primarySource
            : DEFAULT_CONFIG.updater.primarySource,
        autoFallback:
          typeof parsed.updater?.autoFallback === 'boolean'
            ? parsed.updater.autoFallback
            : DEFAULT_CONFIG.updater.autoFallback,
        githubUploadVersionedArchive:
          typeof parsed.updater?.githubUploadVersionedArchive === 'boolean'
            ? parsed.updater.githubUploadVersionedArchive
            : DEFAULT_CONFIG.updater.githubUploadVersionedArchive,
        requireSha256:
          typeof parsed.updater?.requireSha256 === 'boolean'
            ? parsed.updater.requireSha256
            : DEFAULT_CONFIG.updater.requireSha256,
      },
      companionModules: mergeCompanionModules(parsed.companionModules),
      conflictGuard: {
        ...structuredClone(DEFAULT_CONFIG.conflictGuard),
        ...(parsed.conflictGuard ?? {}),
      },
      themeCompat: {
        ...structuredClone(DEFAULT_CONFIG.themeCompat),
        ...(parsed.themeCompat ?? {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

let pendingConfig: StudioConfig | null = null;
let saveTimer: number | null = null;
let lifecycleBound = false;

function writeStudioConfigNow(config: StudioConfig): void {
  try {
    const safeClone = structuredClone(config) as unknown as Record<string, unknown>;
    if (safeClone.updater && typeof safeClone.updater === 'object') {
      delete (safeClone.updater as Record<string, unknown>).githubToken;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeClone));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function flushStudioConfig(): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (pendingConfig) {
    const toWrite = pendingConfig;
    pendingConfig = null;
    writeStudioConfigNow(toWrite);
  }
}

function ensureLifecycleFlush(): void {
  if (lifecycleBound || typeof window === 'undefined') return;
  lifecycleBound = true;
  window.addEventListener('pagehide', flushStudioConfig);
  window.addEventListener('beforeunload', flushStudioConfig);
}

export function saveStudioConfig(config: StudioConfig): void {
  if (typeof window === 'undefined') return;
  ensureLifecycleFlush();
  pendingConfig = config;
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
  }
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    if (pendingConfig) {
      const toWrite = pendingConfig;
      pendingConfig = null;
      writeStudioConfigNow(toWrite);
    }
  }, 250);
}

export function resetStudioConfig(): StudioConfig {
  const fresh = structuredClone(DEFAULT_CONFIG);
  pendingConfig = null;
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  writeStudioConfigNow(fresh);
  return fresh;
}

export function loadSampleKitConfig(): StudioConfig {
  const sample = structuredClone(SAMPLE_KIT_CONFIG);
  sample.studioVersion = STUDIO_VERSION;
  sample.pluginVersion = PLUGIN_VERSION;
  pendingConfig = null;
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  writeStudioConfigNow(sample);
  return sample;
}

export function countUserRecords(config: StudioConfig): number {
  return (
    config.designTokens.length +
    config.globalStyles.length +
    (config.blockThemes?.length ?? 0) +
    config.conditions.length +
    config.overlays.length +
    config.patterns.length +
    config.assets.length +
    config.customBlocks.length +
    config.fieldGroups.length +
    config.snippets.length +
    config.animations.presets.length +
    (config.megaMenu?.menus?.length ?? 0)
  );
}

export function validateImportedConfig(rawJson: string): {
  config: StudioConfig | null;
  error: string | null;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<StudioConfig>;
    if (!parsed || typeof parsed !== 'object') {
      return { config: null, error: 'The uploaded file does not contain a valid JSON object.' };
    }
    if (!Array.isArray(parsed.coreBlocks) || !Array.isArray(parsed.globalStyles)) {
      return {
        config: null,
        error: 'Missing required BlockCraft Pro sections ("coreBlocks" or "globalStyles"). Export a valid studio backup first.',
      };
    }
    const sanitized = { ...(parsed as Record<string, unknown>) };
    delete sanitized.forms;
    const merged: StudioConfig = {
      ...structuredClone(DEFAULT_CONFIG),
      ...(sanitized as Partial<StudioConfig>),
      studioVersion: STUDIO_VERSION,
      pluginVersion: resolvePluginVersion(parsed.pluginVersion),
      categories: Array.isArray(parsed.categories)
        ? mergeCategories(parsed.categories)
        : structuredClone(DEFAULT_CONFIG.categories),
      coreBlocks: mergeCoreBlocks(parsed.coreBlocks),
      blockThemes: Array.isArray(parsed.blockThemes) ? parsed.blockThemes : [],
      blockManager: {
        ...structuredClone(DEFAULT_CONFIG.blockManager),
        ...(parsed.blockManager ?? {}),
      },
      snippetSettings: {
        ...structuredClone(DEFAULT_CONFIG.snippetSettings),
        ...(parsed.snippetSettings ?? {}),
      },
      snippets: Array.isArray(parsed.snippets)
        ? parsed.snippets
        : structuredClone(DEFAULT_CONFIG.snippets),
      animations: {
        ...structuredClone(DEFAULT_CONFIG.animations),
        ...(parsed.animations ?? {}),
        presets: Array.isArray(parsed.animations?.presets)
          ? parsed.animations.presets
          : structuredClone(DEFAULT_CONFIG.animations.presets),
      },
      megaMenu: {
        ...structuredClone(DEFAULT_CONFIG.megaMenu),
        ...(parsed.megaMenu ?? {}),
        menus: Array.isArray(parsed.megaMenu?.menus)
          ? parsed.megaMenu.menus
          : structuredClone(DEFAULT_CONFIG.megaMenu.menus),
      },
      performance: {
        ...structuredClone(DEFAULT_CONFIG.performance),
        ...(parsed.performance ?? {}),
        speculationExcludePaths: Array.isArray(parsed.performance?.speculationExcludePaths)
          ? parsed.performance.speculationExcludePaths
          : [],
        preconnectOrigins: Array.isArray(parsed.performance?.preconnectOrigins)
          ? parsed.performance.preconnectOrigins
          : [],
        dnsPrefetchOrigins: Array.isArray(parsed.performance?.dnsPrefetchOrigins)
          ? parsed.performance.dnsPrefetchOrigins
          : [],
        preloadImages: Array.isArray(parsed.performance?.preloadImages)
          ? parsed.performance.preloadImages
          : [],
      },
      updater: {
        ...structuredClone(DEFAULT_CONFIG.updater),
        ...(parsed.updater ?? {}),
        primarySource:
          parsed.updater?.primarySource === 'github' || parsed.updater?.primarySource === 'drive'
            ? parsed.updater.primarySource
            : DEFAULT_CONFIG.updater.primarySource,
        autoFallback:
          typeof parsed.updater?.autoFallback === 'boolean'
            ? parsed.updater.autoFallback
            : DEFAULT_CONFIG.updater.autoFallback,
        githubUploadVersionedArchive:
          typeof parsed.updater?.githubUploadVersionedArchive === 'boolean'
            ? parsed.updater.githubUploadVersionedArchive
            : DEFAULT_CONFIG.updater.githubUploadVersionedArchive,
        requireSha256:
          typeof parsed.updater?.requireSha256 === 'boolean'
            ? parsed.updater.requireSha256
            : DEFAULT_CONFIG.updater.requireSha256,
      },
      companionModules: mergeCompanionModules(parsed.companionModules),
      conflictGuard: {
        ...structuredClone(DEFAULT_CONFIG.conflictGuard),
        ...(parsed.conflictGuard ?? {}),
      },
      themeCompat: {
        ...structuredClone(DEFAULT_CONFIG.themeCompat),
        ...(parsed.themeCompat ?? {}),
      },
    };
    return { config: merged, error: null };
  } catch (err) {
    return {
      config: null,
      error: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse file.'}`,
    };
  }
}
