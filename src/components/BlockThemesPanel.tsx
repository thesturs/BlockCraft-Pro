import React, { useMemo, useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import {
  BUILTIN_BLOCK_THEMES,
  THEME_FONT_CSS,
  THEME_SHADOW_CSS,
  compileSingleBlockThemeCss,
} from '../data/blockThemes';
import { BlockTheme, StudioConfig } from '../types/plugin';

interface BlockThemesPanelProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

function slugifyThemeName(input: string): string {
  return (
    String(input || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `theme-${Date.now()}`
  );
}

export const BlockThemesPanel: React.FC<BlockThemesPanelProps> = ({
  config,
  onChange,
  onToast,
}) => {
  const customThemes = config.blockThemes || [];
  const [selectedId, setSelectedId] = useState<string>(
    customThemes[0]?.id || BUILTIN_BLOCK_THEMES[1].id
  );

  const selectedCustom = useMemo(
    () => customThemes.find((t) => t.id === selectedId) || null,
    [customThemes, selectedId]
  );

  const activePreviewTheme = useMemo<BlockTheme>(() => {
    if (selectedCustom) return selectedCustom;
    return (
      BUILTIN_BLOCK_THEMES.find((t) => t.id === selectedId) ||
      BUILTIN_BLOCK_THEMES[1]
    );
  }, [selectedCustom, selectedId]);

  const createCustomTheme = (seed?: BlockTheme) => {
    const idx = customThemes.length + 1;
    const baseName = seed ? `${seed.name} Custom` : `Brand Theme ${idx}`;
    const slugBase = slugifyThemeName(baseName);
    const uniqueSlug = customThemes.some((t) => t.slug === slugBase)
      ? `${slugBase}-${idx}`
      : slugBase;
    const created: BlockTheme = {
      id: `custom-theme-${Date.now()}`,
      slug: uniqueSlug,
      name: baseName,
      description: seed
        ? `Customized from ${seed.name}. Live-synced across all blocks.`
        : 'Live-synced custom block theme.',
      isBuiltIn: false,
      mode: seed?.mode || 'light',
      surfaceBg: seed?.surfaceBg || '#f8fafc',
      cardBg: seed?.cardBg || '#ffffff',
      textColor: seed?.textColor || '#0f172a',
      mutedColor: seed?.mutedColor || '#475569',
      accentColor: seed?.accentColor || '#2563eb',
      buttonTextColor: seed?.buttonTextColor || '#ffffff',
      borderColor: seed?.borderColor || '#cbd5e1',
      borderWidth: seed?.borderWidth ?? 1,
      borderRadius: seed?.borderRadius ?? 12,
      shadow: seed?.shadow || 'soft',
      padding: seed?.padding ?? 24,
      layoutVariant: seed?.layoutVariant || 'default',
      fontStyle: seed?.fontStyle || 'sans',
      gradientEnabled: seed?.gradientEnabled ?? false,
      gradientEnd: seed?.gradientEnd || '#0f172a',
      hoverEffect: seed?.hoverEffect || 'lift',
    };
    onChange({
      ...config,
      blockThemes: [...customThemes, created],
    });
    setSelectedId(created.id);
    onToast(`Created live-synced custom theme "${created.name}".`);
  };

  const updateCustomTheme = (id: string, patch: Partial<BlockTheme>) => {
    onChange({
      ...config,
      blockThemes: customThemes.map((t) =>
        t.id === id ? { ...t, ...patch, isBuiltIn: false } : t
      ),
    });
  };

  const deleteCustomTheme = (id: string) => {
    const remaining = customThemes.filter((t) => t.id !== id);
    onChange({
      ...config,
      blockThemes: remaining,
    });
    setSelectedId(remaining[0]?.id || BUILTIN_BLOCK_THEMES[0].id);
    onToast('Removed custom block theme.');
  };

  const copyThemeCss = async (theme: BlockTheme) => {
    try {
      await navigator.clipboard.writeText(compileSingleBlockThemeCss(theme));
      onToast(`Copied compiled CSS for "${theme.name}".`);
    } catch {
      onToast('Clipboard access unavailable in this browser context.');
    }
  };

  const previewSurfaceBg = activePreviewTheme.gradientEnabled
    ? `linear-gradient(135deg, ${activePreviewTheme.surfaceBg}, ${activePreviewTheme.gradientEnd})`
    : activePreviewTheme.slug === 'glass' && activePreviewTheme.isBuiltIn
      ? 'rgba(255, 255, 255, 0.72)'
      : activePreviewTheme.surfaceBg;

  const isHorizontal = activePreviewTheme.layoutVariant === 'horizontal';
  const isCentered = activePreviewTheme.layoutVariant === 'centered';
  const isEditorial = activePreviewTheme.layoutVariant === 'editorial';

  return (
    <div className="space-y-6">
      {/* 8 Curated Built-In Themes */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Built-In Block Themes (8 Curated)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Available on all 73 blocks inside the Gutenberg sidebar. Click any theme to preview or duplicate it into a live-synced Custom Theme.
            </p>
          </div>
          <button
            type="button"
            onClick={() => createCustomTheme()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" /> New Custom Theme
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BUILTIN_BLOCK_THEMES.map((theme) => {
            const isSelected = activePreviewTheme.id === theme.id;
            const swatchBg = theme.gradientEnabled
              ? `linear-gradient(135deg, ${theme.surfaceBg}, ${theme.gradientEnd})`
              : theme.slug === 'glass'
                ? 'linear-gradient(135deg, #e0f2fe, #f8fafc)'
                : theme.surfaceBg;
            return (
              <div
                key={theme.id}
                className={`flex flex-col justify-between rounded-lg border p-3.5 transition-colors ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(theme.id)}
                  className="text-left"
                >
                  <div
                    className="mb-3 flex h-16 flex-col justify-between rounded-md p-2.5"
                    style={{
                      background: swatchBg,
                      border:
                        theme.borderWidth > 0
                          ? `${Math.min(2, theme.borderWidth)}px solid ${theme.borderColor}`
                          : '1px solid rgba(15,23,42,0.1)',
                      boxShadow: THEME_SHADOW_CSS[theme.shadow],
                    }}
                  >
                    <div
                      className="h-1.5 w-2/3 rounded-sm"
                      style={{ background: theme.textColor }}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="h-1.5 w-2/5 rounded-sm opacity-75"
                        style={{ background: theme.mutedColor }}
                      />
                      <div
                        className="h-3 w-9 rounded-sm"
                        style={{ background: theme.accentColor }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {theme.name}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {theme.slug}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    {theme.description}
                  </p>
                </button>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <span className="text-[11px] capitalize text-slate-500">
                    {theme.mode} · {theme.layoutVariant}
                  </span>
                  <button
                    type="button"
                    onClick={() => createCustomTheme(theme)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-500 hover:text-blue-600"
                  >
                    <Copy className="h-3 w-3" /> Duplicate
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Themes Split + Live Multi-Block Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Custom Themes List */}
        <div className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Custom Block Themes ({customThemes.length})
            </h2>
            <button
              type="button"
              onClick={() => createCustomTheme()}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {customThemes.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-xs font-medium text-slate-700">
                  No custom block themes yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Create one from scratch or duplicate any of the 8 built-in themes above. Editing a custom theme live-updates every block referencing it.
                </p>
              </div>
            ) : (
              customThemes.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-center justify-between gap-2 p-3 transition-colors ${
                    selectedCustom?.id === t.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded border border-slate-200"
                      style={{
                        background: t.gradientEnabled
                          ? `linear-gradient(135deg, ${t.surfaceBg}, ${t.gradientEnd})`
                          : t.surfaceBg,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900">
                        {t.name}
                      </div>
                      <div className="truncate font-mono text-[11px] text-blue-600">
                        .bc-preset-custom-{t.slug}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${t.name}`}
                    onClick={() => deleteCustomTheme(t.id)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Editor (if custom) + Live Multi-Block Preview Stage */}
        <div className="space-y-5 lg:col-span-8">
          {selectedCustom ? (
            <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Editing Custom Theme: {selectedCustom.name}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-500">
                    Class: .bc-preset-custom-{selectedCustom.slug} · Live-synced across Gutenberg &amp; frontend
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyThemeCss(selectedCustom)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Theme CSS
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block text-xs font-medium text-slate-700">
                  Theme Name
                  <input
                    type="text"
                    value={selectedCustom.name}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, { name: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Theme Slug
                  <input
                    type="text"
                    value={selectedCustom.slug}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        slug: slugifyThemeName(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Surface Mode
                  <select
                    value={selectedCustom.mode}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        mode: e.target.value as 'light' | 'dark',
                      })
                    }
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="light">Light Surface</option>
                    <option value="dark">Dark Surface</option>
                  </select>
                </label>
              </div>

              {/* Palette Controls */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    ['surfaceBg', 'Surface Bg'],
                    ['cardBg', 'Inner Card Bg'],
                    ['textColor', 'Heading / Text'],
                    ['mutedColor', 'Body / Muted'],
                    ['accentColor', 'Accent / Button'],
                    ['buttonTextColor', 'Button Text'],
                    ['borderColor', 'Border Color'],
                    ['gradientEnd', 'Gradient End'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block text-xs font-medium text-slate-700">
                    {label}
                    <div className="mt-1 flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1">
                      <input
                        type="color"
                        value={selectedCustom[key]}
                        onChange={(e) =>
                          updateCustomTheme(selectedCustom.id, {
                            [key]: e.target.value,
                          })
                        }
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[11px] text-slate-600">
                        {selectedCustom[key]}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              {/* Geometry, Typography & Motion */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block text-xs font-medium text-slate-700">
                  Border Width ({selectedCustom.borderWidth}px)
                  <input
                    type="range"
                    min={0}
                    max={6}
                    value={selectedCustom.borderWidth}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        borderWidth: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Corner Radius ({selectedCustom.borderRadius}px)
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={selectedCustom.borderRadius}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        borderRadius: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Inner Padding ({selectedCustom.padding}px)
                  <input
                    type="range"
                    min={0}
                    max={64}
                    value={selectedCustom.padding}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        padding: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <label className="block text-xs font-medium text-slate-700">
                  Shadow Depth
                  <select
                    value={selectedCustom.shadow}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        shadow: e.target.value as BlockTheme['shadow'],
                      })
                    }
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="none">None</option>
                    <option value="soft">Soft Card</option>
                    <option value="elevated">Elevated</option>
                    <option value="strong">Strong Depth</option>
                    <option value="crisp">Crisp Offset</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Layout Rhythm
                  <select
                    value={selectedCustom.layoutVariant}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        layoutVariant: e.target.value as BlockTheme['layoutVariant'],
                      })
                    }
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="default">Default Flow</option>
                    <option value="centered">Centered Stack</option>
                    <option value="horizontal">Horizontal Split</option>
                    <option value="editorial">Editorial Serif</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Typography
                  <select
                    value={selectedCustom.fontStyle}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        fontStyle: e.target.value as BlockTheme['fontStyle'],
                      })
                    }
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="inherit">Inherit Theme Font</option>
                    <option value="sans">Modern Sans</option>
                    <option value="serif">Editorial Serif</option>
                    <option value="mono">Technical Mono</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Hover Motion
                  <select
                    value={selectedCustom.hoverEffect}
                    onChange={(e) =>
                      updateCustomTheme(selectedCustom.id, {
                        hoverEffect: e.target.value as BlockTheme['hoverEffect'],
                      })
                    }
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="none">None</option>
                    <option value="lift">Lift on Hover</option>
                    <option value="glow">Accent Glow</option>
                    <option value="scale">Subtle Scale</option>
                  </select>
                </label>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={selectedCustom.gradientEnabled}
                  onChange={(e) =>
                    updateCustomTheme(selectedCustom.id, {
                      gradientEnabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Enable diagonal gradient surface (Surface Bg → Gradient End)
              </label>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Previewing Built-In Theme: {activePreviewTheme.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Built-in themes are locked for consistency. Duplicate to create an editable, live-synced Custom Theme.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyThemeCss(activePreviewTheme)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy CSS
                </button>
                <button
                  type="button"
                  onClick={() => createCustomTheme(activePreviewTheme)}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Copy className="h-3.5 w-3.5" /> Duplicate to Custom
                </button>
              </div>
            </div>
          )}

          {/* Live Multi-Block Preview Stage */}
          <div
            className="rounded-lg border border-slate-200 p-6"
            style={{
              background:
                activePreviewTheme.slug === 'glass' && activePreviewTheme.isBuiltIn
                  ? 'linear-gradient(135deg, #dbeafe 0%, #f1f5f9 50%, #e0e7ff 100%)'
                  : '#f8fafc',
            }}
          >
            <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium text-slate-700">
                Live Multi-Block Preview · {activePreviewTheme.name}
              </span>
              <span className="font-mono text-[11px]">
                {activePreviewTheme.isBuiltIn
                  ? `.bc-preset-${activePreviewTheme.slug}`
                  : `.bc-preset-custom-${activePreviewTheme.slug}`}
              </span>
            </div>

            <div
              style={{
                background: previewSurfaceBg,
                color: activePreviewTheme.textColor,
                border:
                  activePreviewTheme.borderWidth > 0
                    ? `${activePreviewTheme.borderWidth}px solid ${activePreviewTheme.borderColor}`
                    : '0 solid transparent',
                borderRadius: `${activePreviewTheme.borderRadius}px`,
                boxShadow: THEME_SHADOW_CSS[activePreviewTheme.shadow],
                padding: `${activePreviewTheme.padding}px`,
                fontFamily: THEME_FONT_CSS[activePreviewTheme.fontStyle],
                textAlign: isCentered ? 'center' : 'left',
                backdropFilter:
                  activePreviewTheme.slug === 'glass' && activePreviewTheme.isBuiltIn
                    ? 'blur(14px)'
                    : undefined,
              }}
            >
              {/* Simulated Call to Action Block */}
              <div
                className={`flex gap-4 ${
                  isHorizontal
                    ? 'flex-row flex-wrap items-center justify-between'
                    : isCentered
                      ? 'flex-col items-center'
                      : 'flex-col items-start'
                }`}
              >
                <div className="space-y-1.5">
                  <div
                    className="text-lg font-bold leading-snug"
                    style={{
                      color: activePreviewTheme.textColor,
                      fontFamily: isEditorial
                        ? 'Georgia, "Times New Roman", serif'
                        : undefined,
                    }}
                  >
                    Launch Faster with Live-Synced Block Themes
                  </div>
                  <p
                    className="max-w-lg text-xs leading-relaxed"
                    style={{
                      color: activePreviewTheme.mutedColor,
                      marginInline: isCentered ? 'auto' : undefined,
                    }}
                  >
                    Every built-in and custom theme transforms background surface, inner cards, typography, borders, spacing, and button contrast simultaneously.
                  </p>
                </div>
                <div
                  className={`flex flex-wrap gap-2 ${
                    isCentered ? 'justify-center' : 'justify-start'
                  }`}
                >
                  <span
                    className="inline-flex min-h-[36px] items-center rounded-md px-4 text-xs font-semibold"
                    style={{
                      background: activePreviewTheme.accentColor,
                      color: activePreviewTheme.buttonTextColor,
                    }}
                  >
                    Primary Action
                  </span>
                  <span
                    className="inline-flex min-h-[36px] items-center rounded-md px-4 text-xs font-semibold"
                    style={{
                      background: 'transparent',
                      color:
                        activePreviewTheme.mode === 'dark'
                          ? activePreviewTheme.textColor
                          : activePreviewTheme.accentColor,
                      border: `1.5px solid ${
                        activePreviewTheme.mode === 'dark'
                          ? activePreviewTheme.borderColor
                          : activePreviewTheme.accentColor
                      }`,
                    }}
                  >
                    Secondary
                  </span>
                </div>
              </div>

              {/* Simulated Inner Feature Cards */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {['Interactive Card A', 'Interactive Card B'].map((title) => (
                  <div
                    key={title}
                    className="p-4 text-left"
                    style={{
                      background: activePreviewTheme.cardBg,
                      color: activePreviewTheme.textColor,
                      border: `1px solid ${activePreviewTheme.borderColor}`,
                      borderRadius: `${Math.max(6, activePreviewTheme.borderRadius - 4)}px`,
                    }}
                  >
                    <div
                      className="text-xs font-bold"
                      style={{
                        color: activePreviewTheme.textColor,
                        fontFamily: isEditorial
                          ? 'Georgia, "Times New Roman", serif'
                          : undefined,
                      }}
                    >
                      {title}
                    </div>
                    <p
                      className="mt-1 text-[11px] leading-relaxed"
                      style={{ color: activePreviewTheme.mutedColor }}
                    >
                      Aligned equal-height card container inheriting live surface, border, and contrast tokens.
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
