import { DEFAULT_CONFIG, PLUGIN_VERSION, STUDIO_VERSION } from '../data/defaultConfig';
import { SAMPLE_KIT_CONFIG } from '../data/sampleKitConfig';
import { StudioConfig } from '../types/plugin';

const STORAGE_KEY = 'blockcraft_pro_studio_config_v3';

export function loadStudioConfig(): StudioConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CONFIG);
    const parsed = JSON.parse(raw) as Partial<StudioConfig>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.coreBlocks)) {
      return structuredClone(DEFAULT_CONFIG);
    }
    return {
      ...structuredClone(DEFAULT_CONFIG),
      ...parsed,
      studioVersion: STUDIO_VERSION,
      pluginVersion: PLUGIN_VERSION,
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
    };
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

export function saveStudioConfig(config: StudioConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetStudioConfig(): StudioConfig {
  const fresh = structuredClone(DEFAULT_CONFIG);
  saveStudioConfig(fresh);
  return fresh;
}

export function loadSampleKitConfig(): StudioConfig {
  const sample = structuredClone(SAMPLE_KIT_CONFIG);
  sample.studioVersion = STUDIO_VERSION;
  sample.pluginVersion = PLUGIN_VERSION;
  saveStudioConfig(sample);
  return sample;
}

export function countUserRecords(config: StudioConfig): number {
  return (
    config.designTokens.length +
    config.globalStyles.length +
    config.conditions.length +
    config.overlays.length +
    config.patterns.length +
    config.assets.length +
    config.customBlocks.length +
    config.fieldGroups.length +
    config.snippets.length +
    config.animations.presets.length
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
    const merged: StudioConfig = {
      ...structuredClone(DEFAULT_CONFIG),
      ...parsed,
      studioVersion: STUDIO_VERSION,
      pluginVersion: PLUGIN_VERSION,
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
    };
    return { config: merged, error: null };
  } catch (err) {
    return {
      config: null,
      error: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse file.'}`,
    };
  }
}
