import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  AnimationConfig,
  AnimationEasing,
  AnimationEffect,
  AnimationPreset,
  StudioConfig,
} from '../types/plugin';

interface AnimationsPanelProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

const ANIMATION_EFFECTS: Array<{ value: AnimationEffect; label: string; group: string }> = [
  { value: 'fade', label: 'Fade In', group: 'Fade' },
  { value: 'fade-up', label: 'Fade Up', group: 'Fade' },
  { value: 'fade-down', label: 'Fade Down', group: 'Fade' },
  { value: 'fade-left', label: 'Fade Left', group: 'Fade' },
  { value: 'fade-right', label: 'Fade Right', group: 'Fade' },
  { value: 'slide-up', label: 'Slide Up', group: 'Slide' },
  { value: 'slide-down', label: 'Slide Down', group: 'Slide' },
  { value: 'slide-left', label: 'Slide Left', group: 'Slide' },
  { value: 'slide-right', label: 'Slide Right', group: 'Slide' },
  { value: 'zoom-in', label: 'Zoom In', group: 'Scale & Pop' },
  { value: 'zoom-out', label: 'Zoom Out', group: 'Scale & Pop' },
  { value: 'bounce-in', label: 'Bounce In', group: 'Scale & Pop' },
  { value: 'flip-x', label: 'Flip X', group: '3D & Rotate' },
  { value: 'flip-y', label: 'Flip Y', group: '3D & Rotate' },
  { value: 'rotate-in', label: 'Rotate In', group: '3D & Rotate' },
];

const ANIMATION_EASINGS: Array<{ value: AnimationEasing; label: string }> = [
  { value: 'cubic-bezier(0.16, 1, 0.3, 1)', label: 'Smooth Out (Expo)' },
  { value: 'ease-out', label: 'Ease Out' },
  { value: 'ease', label: 'Ease' },
  { value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', label: 'Spring Overshoot' },
];

export const AnimationsPanel: React.FC<AnimationsPanelProps> = ({
  config,
  onChange,
  onToast,
}) => {
  const anim = config.animations;

  // Interactive entrance preview stage state
  const [stageEffect, setStageEffect] = useState<AnimationEffect>('fade-up');
  const [stageDuration, setStageDuration] = useState<number>(anim.defaultDurationMs || 600);
  const [stageDelay, setStageDelay] = useState<number>(anim.defaultDelayMs || 0);
  const [stageEasing, setStageEasing] = useState<AnimationEasing>('cubic-bezier(0.16, 1, 0.3, 1)');
  const [stageTrigger, setStageTrigger] = useState<'viewport' | 'hover'>('viewport');
  const [replayKey, setReplayKey] = useState<number>(1);

  // Live Count-Up inline effect sandbox
  const [countTarget, setCountTarget] = useState<number>(1420);
  const [countSuffix, setCountSuffix] = useState<string>('+');
  const [countDisplay, setCountDisplay] = useState<number>(1420);
  const [countRunId, setCountRunId] = useState<number>(0);

  // Live Typing inline effect sandbox
  const [typingSource, setTypingSource] = useState<string>('Built for WordPress 7.2');
  const [typingSpeed, setTypingSpeed] = useState<number>(45);
  const [typingDisplay, setTypingDisplay] = useState<string>('Built for WordPress 7.2');
  const [typingRunId, setTypingRunId] = useState<number>(0);

  const countRafRef = useRef<number | null>(null);

  const updateAnim = (patch: Partial<AnimationConfig>) => {
    onChange({
      ...config,
      animations: {
        ...anim,
        ...patch,
      },
    });
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`${label} copied to clipboard.`);
    } catch {
      onToast('Clipboard access unavailable in this browser context.');
    }
  };

  // Run count-up animation when replay triggered
  useEffect(() => {
    if (countRunId === 0) {
      setCountDisplay(countTarget);
      return;
    }
    const target = Number.isFinite(countTarget) ? countTarget : 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCountDisplay(Math.round(target * eased));
      if (progress < 1) {
        countRafRef.current = requestAnimationFrame(tick);
      }
    };

    setCountDisplay(0);
    countRafRef.current = requestAnimationFrame(tick);

    return () => {
      if (countRafRef.current !== null) {
        cancelAnimationFrame(countRafRef.current);
      }
    };
  }, [countRunId, countTarget]);

  // Run typing animation when replay triggered
  useEffect(() => {
    if (typingRunId === 0) {
      setTypingDisplay(typingSource);
      return;
    }
    const safeSpeed = Math.max(15, Math.min(200, typingSpeed || 45));
    let idx = 0;
    setTypingDisplay('');
    const timer = window.setInterval(() => {
      idx += 1;
      setTypingDisplay(typingSource.slice(0, idx));
      if (idx >= typingSource.length) {
        window.clearInterval(timer);
      }
    }, safeSpeed);

    return () => window.clearInterval(timer);
  }, [typingRunId, typingSource, typingSpeed]);

  // Preset CRUD handlers
  const addPreset = () => {
    const idx = anim.presets.length + 1;
    const created: AnimationPreset = {
      id: `anim-${Date.now()}`,
      name: `Custom Entrance ${idx}`,
      effect: stageEffect,
      durationMs: stageDuration,
      delayMs: stageDelay,
      easing: stageEasing,
      trigger: stageTrigger,
    };
    updateAnim({ presets: [...anim.presets, created] });
    onToast(`Added animation preset "${created.name}".`);
  };

  const updatePreset = (id: string, patch: Partial<AnimationPreset>) => {
    updateAnim({
      presets: anim.presets.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const deletePreset = (id: string) => {
    updateAnim({ presets: anim.presets.filter((p) => p.id !== id) });
    onToast('Removed animation preset.');
  };

  const loadPresetOnStage = (preset: AnimationPreset) => {
    setStageEffect(preset.effect);
    setStageDuration(preset.durationMs);
    setStageDelay(preset.delayMs);
    setStageEasing(preset.easing);
    setStageTrigger(preset.trigger);
    setReplayKey((k) => k + 1);
  };

  const sampleAttributesMarkup = `<div class="bc-has-anim" data-bc-anim="${stageEffect}" data-bc-duration="${stageDuration}" data-bc-delay="${stageDelay}" data-bc-easing="${stageEasing}" data-bc-trigger="${stageTrigger}">...</div>`;
  const countUpSnippet = `<span data-bc-count="${countTarget}"${countSuffix ? ` data-bc-suffix="${countSuffix}"` : ''}>${countTarget.toLocaleString()}${countSuffix}</span>`;
  const typingSnippet = `<span data-bc-typing="${typingSource}" data-bc-speed="${typingSpeed}">${typingSource}</span>`;

  return (
    <div className="space-y-6">
      {/* Global Runtime Settings */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Lightweight Block Animations Engine
            </h2>
            <p className="text-xs text-slate-600">
              Zero-dependency GPU-composited entrance animations loaded strictly on-demand via WP_HTML_Tag_Processor. Distinct from Global Styles :hover transitions.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500">
            ~2.2 KB CSS/JS · 0 third-party libraries
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              {
                key: 'enabled' as const,
                title: 'Enable Animations Engine',
                desc: 'Activate entrance animations & lazy enqueue',
              },
              {
                key: 'applyToAllBlocks' as const,
                title: 'Universal Gutenberg Panel',
                desc: 'Inject inspector panel into ALL Gutenberg blocks',
              },
              {
                key: 'enableCountUp' as const,
                title: 'Count-Up Numbers',
                desc: 'Animate inline [data-bc-count] figures on view',
              },
              {
                key: 'enableTyping' as const,
                title: 'Typing Text Effect',
                desc: 'Animate inline [data-bc-typing] headlines',
              },
              {
                key: 'respectReducedMotion' as const,
                title: 'Reduced Motion Guard',
                desc: 'Honor prefers-reduced-motion automatically',
              },
              {
                key: 'animateOnce' as const,
                title: 'Animate Once',
                desc: 'Unobserve block after first viewport entrance',
              },
            ] as const
          ).map((item) => {
            const active = anim[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900">{item.title}</div>
                  <div className="text-[11px] text-slate-500">{item.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  aria-label={item.title}
                  onClick={() => updateAnim({ [item.key]: !active })}
                  className={`inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {active ? (
                    <>
                      <Check className="h-3 w-3" /> On
                    </>
                  ) : (
                    'Off'
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-3">
          <label className="block text-xs font-medium text-slate-700">
            Viewport Trigger Offset (%)
            <input
              type="number"
              min={0}
              max={60}
              step={5}
              value={anim.viewportOffsetPercent}
              onChange={(e) =>
                updateAnim({
                  viewportOffsetPercent: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                })
              }
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Default Duration (ms)
            <input
              type="number"
              min={100}
              max={3000}
              step={50}
              value={anim.defaultDurationMs}
              onChange={(e) =>
                updateAnim({
                  defaultDurationMs: Math.max(100, Math.min(3000, Number(e.target.value) || 600)),
                })
              }
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Default Delay (ms)
            <input
              type="number"
              min={0}
              max={3000}
              step={50}
              value={anim.defaultDelayMs}
              onChange={(e) =>
                updateAnim({
                  defaultDelayMs: Math.max(0, Math.min(3000, Number(e.target.value) || 0)),
                })
              }
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
            />
          </label>
        </div>
      </section>

      {/* Interactive Entrance Preview Stage + Inline Effects Sandbox */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Entrance Preview Stage */}
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Interactive Entrance Animation Preview
              </h3>
              <p className="text-xs text-slate-500">
                Test all 15 GPU-composited keyframes with live timing and easing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReplayKey((k) => k + 1)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              Replay Animation
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
              Effect (15 available)
              <select
                value={stageEffect}
                onChange={(e) => {
                  setStageEffect(e.target.value as AnimationEffect);
                  setReplayKey((k) => k + 1);
                }}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                {ANIMATION_EFFECTS.map((ef) => (
                  <option key={ef.value} value={ef.value}>
                    {ef.group} — {ef.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Duration (ms)
              <input
                type="number"
                min={100}
                max={3000}
                step={50}
                value={stageDuration}
                onChange={(e) => {
                  setStageDuration(Math.max(100, Number(e.target.value) || 600));
                  setReplayKey((k) => k + 1);
                }}
                className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Delay (ms)
              <input
                type="number"
                min={0}
                max={3000}
                step={50}
                value={stageDelay}
                onChange={(e) => {
                  setStageDelay(Math.max(0, Number(e.target.value) || 0));
                  setReplayKey((k) => k + 1);
                }}
                className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
              Easing Curve
              <select
                value={stageEasing}
                onChange={(e) => {
                  setStageEasing(e.target.value as AnimationEasing);
                  setReplayKey((k) => k + 1);
                }}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                {ANIMATION_EASINGS.map((es) => (
                  <option key={es.value} value={es.value}>
                    {es.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
              Trigger Mode
              <select
                value={stageTrigger}
                onChange={(e) => {
                  setStageTrigger(e.target.value as 'viewport' | 'hover');
                  setReplayKey((k) => k + 1);
                }}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="viewport">On Scroll Into Viewport</option>
                <option value="hover">On Hover / Focus</option>
              </select>
            </label>
          </div>

          {/* Stage Canvas */}
          <div
            onMouseEnter={() => {
              if (stageTrigger === 'hover') {
                setReplayKey((k) => k + 1);
              }
            }}
            className="flex min-h-[170px] items-center justify-center overflow-hidden rounded-md border border-dashed border-slate-300 bg-slate-50 p-6"
          >
            <div
              key={`${stageEffect}-${replayKey}`}
              style={{
                animation: `bc-${stageEffect} ${stageDuration}ms ${stageEasing} ${stageDelay}ms both`,
              }}
              className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="font-mono text-[11px] text-blue-600">
                data-bc-anim=&ldquo;{stageEffect}&rdquo; · {stageDuration}ms
              </div>
              <div className="mt-1 text-base font-bold text-slate-900">
                Sample Gutenberg Block
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Applies cleanly to Core Heading, Group, Columns, BlockCraft Element, or any Custom Block.
              </p>
            </div>
          </div>

          {/* Rendered HTML Attributes Output */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-700">
              {sampleAttributesMarkup}
            </code>
            <button
              type="button"
              onClick={() => copyText(sampleAttributesMarkup, 'Animation HTML attributes')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Attributes
            </button>
          </div>
        </section>

        {/* Inline Effects Sandbox (Count-Up & Typing) */}
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Inline Effects Sandbox
            </h3>
            <p className="text-xs text-slate-500">
              Drop lightweight HTML attributes inside any Heading, Paragraph, or Custom Block template.
            </p>
          </div>

          {/* Count-Up Sandbox */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                Count-Up Number · data-bc-count
              </span>
              <button
                type="button"
                onClick={() => setCountRunId((n) => n + 1)}
                className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" /> Replay
              </button>
            </div>

            <div className="flex items-baseline justify-between rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
              <span className="text-xs text-slate-500">Live Preview</span>
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {countDisplay.toLocaleString()}
                {countSuffix}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block text-[11px] font-medium text-slate-600">
                Target Number
                <input
                  type="number"
                  value={countTarget}
                  onChange={(e) => setCountTarget(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1 font-mono text-xs text-slate-900 tabular-nums"
                />
              </label>
              <label className="block text-[11px] font-medium text-slate-600">
                Suffix
                <input
                  type="text"
                  value={countSuffix}
                  onChange={(e) => setCountSuffix(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1 font-mono text-xs text-slate-900"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-2">
              <code className="truncate font-mono text-[11px] text-slate-600">
                {countUpSnippet}
              </code>
              <button
                type="button"
                onClick={() => copyText(countUpSnippet, 'Count-up HTML snippet')}
                className="shrink-0 text-xs font-medium text-blue-600 hover:underline"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Typing Text Sandbox */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                Typing Text · data-bc-typing
              </span>
              <button
                type="button"
                onClick={() => setTypingRunId((n) => n + 1)}
                className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" /> Replay
              </button>
            </div>

            <div className="min-h-[48px] rounded-md border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm font-medium text-slate-900">
              {typingDisplay}
              <span className="ml-0.5 inline-block h-4 w-0.5 bg-blue-600 align-middle" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <label className="sm:col-span-2 block text-[11px] font-medium text-slate-600">
                Text String
                <input
                  type="text"
                  value={typingSource}
                  onChange={(e) => setTypingSource(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-900"
                />
              </label>
              <label className="block text-[11px] font-medium text-slate-600">
                ms / char
                <input
                  type="number"
                  min={15}
                  max={200}
                  step={5}
                  value={typingSpeed}
                  onChange={(e) => setTypingSpeed(Number(e.target.value) || 45)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1 font-mono text-xs text-slate-900 tabular-nums"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-2">
              <code className="truncate font-mono text-[11px] text-slate-600">
                {typingSnippet}
              </code>
              <button
                type="button"
                onClick={() => copyText(typingSnippet, 'Typing text HTML snippet')}
                className="shrink-0 text-xs font-medium text-blue-600 hover:underline"
              >
                Copy
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Reusable Animation Presets CRUD */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Gutenberg Quick Presets ({anim.presets.length})
            </h3>
            <p className="text-xs text-slate-600">
              Named presets automatically populate the Quick Preset dropdown inside the universal WordPress Animations inspector panel.
            </p>
          </div>
          <button
            type="button"
            onClick={addPreset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" /> Add Preset
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-medium text-slate-500">
                <th className="px-4 py-3">Preset Name</th>
                <th className="px-3 py-3">Effect</th>
                <th className="px-3 py-3">Duration (ms)</th>
                <th className="px-3 py-3">Delay (ms)</th>
                <th className="px-3 py-3">Easing</th>
                <th className="px-3 py-3">Trigger</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {anim.presets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center">
                    <p className="text-xs text-slate-500">
                      No animation quick presets configured yet. All 15 entrance effects remain available in Gutenberg directly.
                    </p>
                    <button
                      type="button"
                      onClick={addPreset}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add First Preset
                    </button>
                  </td>
                </tr>
              ) : (
                anim.presets.map((preset) => (
                  <tr key={preset.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        aria-label="Preset name"
                        value={preset.name}
                        onChange={(e) => updatePreset(preset.id, { name: e.target.value })}
                        className="w-full min-w-[140px] rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        aria-label="Preset effect"
                        value={preset.effect}
                        onChange={(e) =>
                          updatePreset(preset.id, { effect: e.target.value as AnimationEffect })
                        }
                        className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900"
                      >
                        {ANIMATION_EFFECTS.map((ef) => (
                          <option key={ef.value} value={ef.value}>
                            {ef.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        aria-label="Preset duration"
                        min={100}
                        max={3000}
                        step={50}
                        value={preset.durationMs}
                        onChange={(e) =>
                          updatePreset(preset.id, {
                            durationMs: Math.max(100, Number(e.target.value) || 600),
                          })
                        }
                        className="w-20 rounded border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        aria-label="Preset delay"
                        min={0}
                        max={3000}
                        step={50}
                        value={preset.delayMs}
                        onChange={(e) =>
                          updatePreset(preset.id, {
                            delayMs: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 rounded border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        aria-label="Preset easing"
                        value={preset.easing}
                        onChange={(e) =>
                          updatePreset(preset.id, { easing: e.target.value as AnimationEasing })
                        }
                        className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900"
                      >
                        {ANIMATION_EASINGS.map((es) => (
                          <option key={es.value} value={es.value}>
                            {es.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        aria-label="Preset trigger"
                        value={preset.trigger}
                        onChange={(e) =>
                          updatePreset(preset.id, {
                            trigger: e.target.value as 'viewport' | 'hover',
                          })
                        }
                        className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900"
                      >
                        <option value="viewport">Viewport</option>
                        <option value="hover">Hover</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => loadPresetOnStage(preset)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <Play className="h-3 w-3 text-blue-600" /> Preview
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete preset ${preset.name}`}
                          onClick={() => deletePreset(preset.id)}
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
