import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  BlockControl,
  ControlType,
  CustomBlockDefinition,
  FieldConditionOperator,
  FieldConditionalLogic,
  MetaFieldGroup,
  MetaFieldItem,
  MetaFieldType,
  StudioConfig,
} from '../types/plugin';
import { renderHandlebarsPreview } from '../utils/handlebarsPreview';
import { sanitizeCssForInlineStyle, sanitizePreviewHtml } from '../utils/sanitizeHtml';

interface CustomBlocksViewProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

type TopSection = 'custom-blocks' | 'field-groups';
type BlockEditorTab = 'identity' | 'controls' | 'template' | 'assets';

const CONTROL_GROUPS: Array<{ group: string; items: Array<{ type: ControlType; label: string }> }> = [
  {
    group: 'Basic Controls',
    items: [
      { type: 'text', label: 'Text' },
      { type: 'textarea', label: 'Textarea' },
      { type: 'number', label: 'Number' },
      { type: 'range', label: 'Range Slider' },
      { type: 'url', label: 'URL' },
      { type: 'email', label: 'Email' },
      { type: 'password', label: 'Password' },
    ],
  },
  {
    group: 'Content & Choice',
    items: [
      { type: 'rich_text', label: 'Rich Text' },
      { type: 'classic_editor', label: 'Classic Editor' },
      { type: 'code_editor', label: 'Code Editor' },
      { type: 'image', label: 'Image' },
      { type: 'gallery', label: 'Gallery' },
      { type: 'file', label: 'File' },
      { type: 'inner_blocks', label: 'Inner Blocks' },
      { type: 'select', label: 'Select' },
      { type: 'radio', label: 'Radio' },
      { type: 'checkbox', label: 'Checkbox' },
      { type: 'toggle', label: 'Toggle' },
      { type: 'color', label: 'Color Picker' },
      { type: 'date_time', label: 'Date / Time Picker' },
      { type: 'repeater', label: 'Repeater (Nested Rows)' },
    ],
  },
  {
    group: 'Lazy Blocks Pro Pickers & Layout',
    items: [
      { type: 'posts', label: 'Posts Picker (Pro)' },
      { type: 'taxonomy', label: 'Taxonomy Picker (Pro)' },
      { type: 'users', label: 'Users Picker (Pro)' },
      { type: 'link', label: 'Link Control (Pro)' },
      { type: 'units', label: 'CSS Units (Pro)' },
      { type: 'token', label: 'Token Field (Pro)' },
      { type: 'panel', label: 'Collapsible Panel (Pro)' },
      { type: 'divider', label: 'Divider Line (Pro)' },
      { type: 'message', label: 'Helper Message (Pro)' },
    ],
  },
];

function evaluateControlVisibility(
  logic: FieldConditionalLogic | undefined,
  values: Record<string, unknown>
): boolean {
  if (!logic || !logic.enabled || logic.rules.length === 0) return true;
  const matchAll = logic.match !== 'any';
  for (const rule of logic.rules) {
    const raw = values[rule.targetControl];
    const actual = raw === undefined || raw === null ? '' : String(raw);
    const expected = rule.value;
    let passed = true;
    switch (rule.operator) {
      case 'equals':
        passed = actual === expected;
        break;
      case 'not_equals':
        passed = actual !== expected;
        break;
      case 'contains':
        passed = actual.includes(expected);
        break;
      case 'has_value':
        passed = actual.trim() !== '' && actual !== 'false';
        break;
      case 'gt':
        passed = Number(actual) > Number(expected);
        break;
      case 'lt':
        passed = Number(actual) < Number(expected);
        break;
    }
    if (!matchAll && passed) return true;
    if (matchAll && !passed) return false;
  }
  return matchAll;
}

export const CustomBlocksView: React.FC<CustomBlocksViewProps> = ({
  config,
  onChange,
  onToast,
}) => {
  const [section, setSection] = useState<TopSection>('custom-blocks');
  const [selectedBlockId, setSelectedBlockId] = useState<string>(config.customBlocks[0]?.id ?? '');
  const [editorTab, setEditorTab] = useState<BlockEditorTab>('controls');
  const [newControlType, setNewControlType] = useState<ControlType>('text');

  const selectedBlock = useMemo(
    () => config.customBlocks.find((b) => b.id === selectedBlockId) ?? config.customBlocks[0],
    [config.customBlocks, selectedBlockId]
  );

  const previewResult = useMemo(() => {
    if (!selectedBlock) return { html: '', error: null };
    return renderHandlebarsPreview(selectedBlock.handlebarsTemplate, selectedBlock.previewValues);
  }, [selectedBlock]);

  const updateSelectedBlock = (updater: (b: CustomBlockDefinition) => CustomBlockDefinition) => {
    if (!selectedBlock) return;
    onChange({
      ...config,
      customBlocks: config.customBlocks.map((b) => (b.id === selectedBlock.id ? updater(b) : b)),
    });
  };

  const createCustomBlock = () => {
    const idx = config.customBlocks.length + 1;
    const slug = `custom-module-${idx}`;
    const created: CustomBlockDefinition = {
      id: `cb-${Date.now()}`,
      title: `Custom Module ${idx}`,
      slug,
      namespace: config.pluginSlug,
      description: 'Custom visual block created with BlockCraft Pro.',
      category: 'blockcraft-custom',
      iconId: config.assets[0]?.id ?? 'asset-grid',
      keywords: ['custom', 'blockcraft'],
      supportsAlign: true,
      supportsAnchor: true,
      supportsCustomClassName: true,
      preloadPreview: true,
      seoIndexing: true,
      allowedParentBlocks: [],
      providesContext: '',
      usesContext: [],
      scopedFrontendCss: `.bc-${slug} {\n  border: 1px solid #e2e8f0;\n  border-radius: 8px;\n  padding: 20px;\n  background: #ffffff;\n}`,
      scopedEditorCss: '',
      scopedFrontendJs: '',
      outputMethod: 'handlebars',
      handlebarsTemplate: `<div class="bc-${slug}">\n  <h3 style="margin:0 0 8px;font-size:17px;font-weight:700;">{{heading}}</h3>\n  <p style="margin:0;font-size:14px;color:#475569;">{{summary}}</p>\n</div>`,
      phpTemplatePath: `blockcraft-blocks/${slug}/block.php`,
      phpTemplateStarter: `<?php\ndefined( 'ABSPATH' ) || exit;\n?>\n<div class="bc-${slug}">\n\t<h3><?php echo esc_html( $attributes['heading'] ?? '' ); ?></h3>\n\t<p><?php echo esc_html( $attributes['summary'] ?? '' ); ?></p>\n</div>`,
      controls: [
        {
          id: `c-${Date.now()}-1`,
          label: 'Heading',
          name: 'heading',
          type: 'text',
          placement: 'content',
          defaultValue: 'New Custom Block',
          help: 'Main block title.',
          required: true,
          editInPlace: true,
        },
        {
          id: `c-${Date.now()}-2`,
          label: 'Summary',
          name: 'summary',
          type: 'textarea',
          placement: 'content',
          defaultValue: 'Rendered safely via Handlebars or PHP theme template.',
          help: 'Descriptive copy.',
          required: false,
        },
      ],
      previewValues: {
        heading: 'New Custom Block',
        summary: 'Rendered safely via Handlebars or PHP theme template.',
      },
    };
    onChange({ ...config, customBlocks: [...config.customBlocks, created] });
    setSelectedBlockId(created.id);
    setEditorTab('controls');
    onToast(`Created custom block "${created.title}".`);
  };

  const deleteCustomBlock = (id: string) => {
    const remaining = config.customBlocks.filter((b) => b.id !== id);
    onChange({ ...config, customBlocks: remaining });
    setSelectedBlockId(remaining[0]?.id ?? '');
    onToast('Deleted custom block.');
  };

  const addControl = () => {
    if (!selectedBlock) return;
    const count = selectedBlock.controls.length + 1;
    const name = `${newControlType}_${count}`;
    const ctrl: BlockControl = {
      id: `ctrl-${Date.now()}`,
      label: `New ${newControlType.replace('_', ' ')} ${count}`,
      name,
      type: newControlType,
      placement: newControlType === 'repeater' || newControlType === 'rich_text' ? 'content' : 'inspector',
      defaultValue: newControlType === 'toggle' ? 'false' : newControlType === 'units' ? '16px' : '',
      help: '',
      required: false,
      pickerSource:
        newControlType === 'posts'
          ? 'post'
          : newControlType === 'taxonomy'
            ? 'category'
            : newControlType === 'users'
              ? 'editor'
              : newControlType === 'units'
                ? 'px,rem,%'
                : undefined,
      subFields:
        newControlType === 'repeater'
          ? [{ id: `sf-${Date.now()}`, label: 'Item Label', name: 'label', type: 'text', defaultValue: 'Entry' }]
          : undefined,
    };
    updateSelectedBlock((b) => ({
      ...b,
      controls: [...b.controls, ctrl],
      previewValues: {
        ...b.previewValues,
        [name]:
          newControlType === 'repeater'
            ? [{ label: 'Sample Row 1' }]
            : newControlType === 'toggle'
              ? false
              : ctrl.defaultValue || 'Sample value',
      },
    }));
    onToast(`Added ${newControlType} control.`);
  };

  const updateControl = (ctrlId: string, patch: Partial<BlockControl>) => {
    updateSelectedBlock((b) => ({
      ...b,
      controls: b.controls.map((c) => (c.id === ctrlId ? { ...c, ...patch } : c)),
    }));
  };

  const moveControl = (index: number, delta: -1 | 1) => {
    if (!selectedBlock) return;
    const target = index + delta;
    if (target < 0 || target >= selectedBlock.controls.length) return;
    const copy = [...selectedBlock.controls];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    updateSelectedBlock((b) => ({ ...b, controls: copy }));
  };

  const removeControl = (ctrlId: string) => {
    updateSelectedBlock((b) => ({
      ...b,
      controls: b.controls.filter((c) => c.id !== ctrlId),
    }));
  };

  const toggleControlConditionalLogic = (ctrl: BlockControl) => {
    const enabled = !ctrl.conditionalLogic?.enabled;
    const sibling = selectedBlock?.controls.find((c) => c.id !== ctrl.id)?.name ?? '$block_style';
    updateControl(ctrl.id, {
      conditionalLogic: {
        enabled,
        match: ctrl.conditionalLogic?.match ?? 'all',
        rules:
          ctrl.conditionalLogic?.rules && ctrl.conditionalLogic.rules.length > 0
            ? ctrl.conditionalLogic.rules
            : [{ id: `fcr-${Date.now()}`, targetControl: sibling, operator: 'equals', value: 'true' }],
      },
    });
  };

  // Field Groups CRUD
  const addFieldGroup = () => {
    const idx = config.fieldGroups.length + 1;
    const created: MetaFieldGroup = {
      id: `fg-${Date.now()}`,
      title: `Custom Meta Group ${idx}`,
      slug: `custom-meta-group-${idx}`,
      postTypes: ['post'],
      showInRest: true,
      exposeToDynamicTags: true,
      fields: [
        {
          id: `mf-${Date.now()}`,
          label: 'Subtitle',
          metaKey: `bc_subtitle_${idx}`,
          type: 'string',
          defaultValue: '',
          description: 'Exposed via REST API and {{post_meta}} Dynamic Tags.',
        },
      ],
    };
    onChange({ ...config, fieldGroups: [...config.fieldGroups, created] });
    onToast('Created Post Meta Field Group.');
  };

  const updateFieldGroup = (id: string, patch: Partial<MetaFieldGroup>) => {
    onChange({
      ...config,
      fieldGroups: config.fieldGroups.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    });
  };

  const deleteFieldGroup = (id: string) => {
    onChange({ ...config, fieldGroups: config.fieldGroups.filter((g) => g.id !== id) });
    onToast('Removed Field Group.');
  };

  const addMetaField = (groupId: string) => {
    const newField: MetaFieldItem = {
      id: `mf-${Date.now()}`,
      label: 'New Custom Field',
      metaKey: `bc_field_${Math.floor(Math.random() * 900 + 100)}`,
      type: 'string',
      defaultValue: '',
      description: 'Synced automatically to Dynamic Tags.',
    };
    onChange({
      ...config,
      fieldGroups: config.fieldGroups.map((g) =>
        g.id === groupId ? { ...g, fields: [...g.fields, newField] } : g
      ),
    });
  };

  const updateMetaField = (groupId: string, fieldId: string, patch: Partial<MetaFieldItem>) => {
    onChange({
      ...config,
      fieldGroups: config.fieldGroups.map((g) =>
        g.id === groupId
          ? { ...g, fields: g.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)) }
          : g
      ),
    });
  };

  const removeMetaField = (groupId: string, fieldId: string) => {
    onChange({
      ...config,
      fieldGroups: config.fieldGroups.map((g) =>
        g.id === groupId ? { ...g, fields: g.fields.filter((f) => f.id !== fieldId) } : g
      ),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Custom Block Builder &amp; Meta Fields (Lazy Blocks Pro)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            30 field control types, live Control &amp; Field Conditional Logic, Scoped CSS/JS, Block Context, Preloading, Yoast/Rank Math indexing, and dual Handlebars + PHP templates.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setSection('custom-blocks')}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              section === 'custom-blocks' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Custom Blocks ({config.customBlocks.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('field-groups')}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              section === 'field-groups' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Post Meta Field Groups ({config.fieldGroups.length})
          </button>
        </div>
      </div>

      {/* SECTION 1: CUSTOM BLOCK BUILDER PRO */}
      {section === 'custom-blocks' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Block Directory */}
          <div className="space-y-3 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Registered Blocks</h2>
              <button
                type="button"
                onClick={createCustomBlock}
                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> New Block
              </button>
            </div>
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {config.customBlocks.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No custom blocks created yet.
                </div>
              ) : (
                config.customBlocks.map((cb) => (
                  <div
                    key={cb.id}
                    className={`flex items-center justify-between gap-2 p-3 transition-colors ${
                      selectedBlock?.id === cb.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedBlockId(cb.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-sm font-semibold text-slate-900">{cb.title}</div>
                      <div className="truncate font-mono text-[11px] text-slate-500">
                        {cb.namespace}/{cb.slug} · {cb.controls.length} fields
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${cb.title}`}
                      onClick={() => deleteCustomBlock(cb.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Active Block Editor */}
          {!selectedBlock ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-10 text-center lg:col-span-9">
              <p className="text-sm font-semibold text-slate-900">No custom blocks registered yet</p>
              <p className="mt-1 max-w-md text-xs text-slate-600">
                Build custom Gutenberg blocks with 30 field controls, conditional logic, scoped CSS/JS, and Handlebars or PHP theme templates.
              </p>
              <button
                type="button"
                onClick={createCustomBlock}
                className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Create First Custom Block
              </button>
            </div>
          ) : (
            <div className="space-y-5 lg:col-span-9">
              {/* Sub-navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{selectedBlock.title}</div>
                  <div className="font-mono text-xs text-slate-500">
                    {selectedBlock.namespace}/{selectedBlock.slug} · {selectedBlock.outputMethod}
                    {selectedBlock.preloadPreview ? ' · Preload' : ''}
                    {selectedBlock.seoIndexing ? ' · Yoast/RankMath' : ''}
                  </div>
                </div>
                <div className="inline-flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5">
                  {(
                    [
                      ['identity', 'Identity & Context'],
                      ['controls', `Controls (${selectedBlock.controls.length})`],
                      ['template', 'Template & Preview'],
                      ['assets', 'Scoped CSS / JS'],
                    ] as const
                  ).map(([tab, label]) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setEditorTab(tab)}
                      className={`rounded px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                        editorTab === tab ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SUB-TAB 1: Identity, Relationships, Context & Pro Integrations */}
              {editorTab === 'identity' && (
                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="block text-xs font-medium text-slate-700">
                      Block Title
                      <input
                        type="text"
                        value={selectedBlock.title}
                        onChange={(e) => updateSelectedBlock((b) => ({ ...b, title: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900"
                      />
                    </label>
                    <label className="block text-xs font-medium text-slate-700">
                      Vendor Namespace (Pro)
                      <input
                        type="text"
                        value={selectedBlock.namespace}
                        onChange={(e) =>
                          updateSelectedBlock((b) => ({
                            ...b,
                            namespace: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                          }))
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900"
                      />
                    </label>
                    <label className="block text-xs font-medium text-slate-700">
                      Block Slug
                      <input
                        type="text"
                        value={selectedBlock.slug}
                        onChange={(e) => {
                          const slug = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                          updateSelectedBlock((b) => ({
                            ...b,
                            slug,
                            phpTemplatePath: `blockcraft-blocks/${slug}/block.php`,
                          }));
                        }}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Shared Category (Unified CategoryRegistry)
                      <select
                        value={selectedBlock.category}
                        onChange={(e) => updateSelectedBlock((b) => ({ ...b, category: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                      >
                        {config.categories.map((cat) => (
                          <option key={cat.slug} value={cat.slug}>
                            {cat.title} ({cat.slug})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-medium text-slate-700">
                      Shared SVG Icon (Unified Asset Library)
                      <select
                        value={selectedBlock.iconId}
                        onChange={(e) => updateSelectedBlock((b) => ({ ...b, iconId: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                      >
                        <option value="">Default Block Icon</option>
                        {config.assets.map((asset) => (
                          <option key={asset.id} value={asset.id}>
                            {asset.name} ({asset.category})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Lazy Blocks Pro: Relationships & Context */}
                  <div className="border-t border-slate-200 pt-4 space-y-4">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Block Relationships &amp; Context (Lazy Blocks Pro)
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <label className="block text-xs font-medium text-slate-700">
                        Allowed Parent Blocks (comma-separated)
                        <input
                          type="text"
                          placeholder="e.g. blockcraft/element, core/group"
                          value={selectedBlock.allowedParentBlocks.join(', ')}
                          onChange={(e) =>
                            updateSelectedBlock((b) => ({
                              ...b,
                              allowedParentBlocks: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }))
                          }
                          className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                        />
                      </label>
                      <label className="block text-xs font-medium text-slate-700">
                        Provides Context (key:attribute)
                        <input
                          type="text"
                          placeholder="blockcraft/memberName:full_name"
                          value={selectedBlock.providesContext}
                          onChange={(e) =>
                            updateSelectedBlock((b) => ({ ...b, providesContext: e.target.value }))
                          }
                          className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                        />
                      </label>
                      <label className="block text-xs font-medium text-slate-700">
                        Uses Context (comma-separated)
                        <input
                          type="text"
                          placeholder="postId, postType"
                          value={selectedBlock.usesContext.join(', ')}
                          onChange={(e) =>
                            updateSelectedBlock((b) => ({
                              ...b,
                              usesContext: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }))
                          }
                          className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Pro Runtime Toggles */}
                  <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-5">
                    {(
                      [
                        ['preloadPreview', 'Block Preloading (REST)'],
                        ['seoIndexing', 'Yoast / Rank Math SEO'],
                        ['supportsAlign', 'Wide & Full Align'],
                        ['supportsAnchor', 'HTML Anchor'],
                        ['supportsCustomClassName', 'Custom CSS Class'],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={selectedBlock[key]}
                          onChange={(e) =>
                            updateSelectedBlock((b) => ({ ...b, [key]: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* SUB-TAB 2: 30 Controls + Control Conditional Logic */}
              {editorTab === 'controls' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Choose field control type"
                        value={newControlType}
                        onChange={(e) => setNewControlType(e.target.value as ControlType)}
                        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                      >
                        {CONTROL_GROUPS.map((grp) => (
                          <optgroup key={grp.group} label={grp.group}>
                            {grp.items.map((item) => (
                              <option key={item.type} value={item.type}>
                                {item.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={addControl}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Control
                      </button>
                    </div>
                    <p className="text-xs text-slate-500">
                      30 types supported · Control Conditional Logic runs live in Template &amp; Preview
                    </p>
                  </div>

                  <div className="space-y-3">
                    {selectedBlock.controls.map((ctrl, idx) => (
                      <div
                        key={ctrl.id}
                        className="rounded-lg border border-slate-200 bg-white p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-400 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-sm font-semibold text-slate-900">{ctrl.label}</span>
                            <span className="font-mono text-xs text-blue-700">
                              {'{{'}{ctrl.name}{'}}'}
                            </span>
                            <span className="text-xs text-slate-500">· {ctrl.type}</span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Move control up"
                              disabled={idx === 0}
                              onClick={() => moveControl(idx, -1)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Move control down"
                              disabled={idx === selectedBlock.controls.length - 1}
                              onClick={() => moveControl(idx, 1)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${ctrl.label}`}
                              onClick={() => removeControl(ctrl.id)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                          <label className="block text-[11px] font-medium text-slate-600">
                            Label
                            <input
                              type="text"
                              value={ctrl.label}
                              onChange={(e) => updateControl(ctrl.id, { label: e.target.value })}
                              className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                            />
                          </label>
                          <label className="block text-[11px] font-medium text-slate-600">
                            Attribute Key
                            <input
                              type="text"
                              value={ctrl.name}
                              onChange={(e) =>
                                updateControl(ctrl.id, {
                                  name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                                })
                              }
                              className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                            />
                          </label>
                          <label className="block text-[11px] font-medium text-slate-600">
                            Placement
                            <select
                              value={ctrl.placement}
                              onChange={(e) =>
                                updateControl(ctrl.id, {
                                  placement: e.target.value as BlockControl['placement'],
                                })
                              }
                              className="mt-1 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                            >
                              <option value="content">Block Content</option>
                              <option value="inspector">Inspector Sidebar</option>
                              <option value="both">Both</option>
                            </select>
                          </label>
                          <label className="block text-[11px] font-medium text-slate-600">
                            {ctrl.pickerSource !== undefined ? 'Picker Source / Units' : 'Default Value'}
                            <input
                              type="text"
                              value={ctrl.pickerSource ?? ctrl.defaultValue}
                              onChange={(e) =>
                                ctrl.pickerSource !== undefined
                                  ? updateControl(ctrl.id, { pickerSource: e.target.value })
                                  : updateControl(ctrl.id, { defaultValue: e.target.value })
                              }
                              className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                            />
                          </label>
                        </div>

                        {/* Pro Toggles Row: On-Canvas Editing + Control Conditional Logic */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
                          <div className="flex flex-wrap items-center gap-4">
                            {(ctrl.type === 'text' || ctrl.type === 'rich_text') && (
                              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700">
                                <input
                                  type="checkbox"
                                  checked={Boolean(ctrl.editInPlace)}
                                  onChange={(e) =>
                                    updateControl(ctrl.id, { editInPlace: e.target.checked })
                                  }
                                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                                />
                                On-Canvas Editing (Pro)
                              </label>
                            )}
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700">
                              <input
                                type="checkbox"
                                checked={Boolean(ctrl.conditionalLogic?.enabled)}
                                onChange={() => toggleControlConditionalLogic(ctrl)}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                              />
                              Control Conditional Logic (Pro)
                            </label>
                          </div>
                        </div>

                        {/* Conditional Logic Editor */}
                        {ctrl.conditionalLogic?.enabled && (
                          <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
                            <div className="text-[11px] font-medium text-slate-600">
                              Show this field when sibling control or block style matches:
                            </div>
                            {ctrl.conditionalLogic.rules.map((rule) => (
                              <div key={rule.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                                <select
                                  value={rule.targetControl}
                                  onChange={(e) =>
                                    updateControl(ctrl.id, {
                                      conditionalLogic: {
                                        ...ctrl.conditionalLogic!,
                                        rules: ctrl.conditionalLogic!.rules.map((r) =>
                                          r.id === rule.id ? { ...r, targetControl: e.target.value } : r
                                        ),
                                      },
                                    })
                                  }
                                  className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900 sm:col-span-5"
                                >
                                  {selectedBlock.controls
                                    .filter((other) => other.id !== ctrl.id)
                                    .map((other) => (
                                      <option key={other.id} value={other.name}>
                                        {other.label} ({other.name})
                                      </option>
                                    ))}
                                  <option value="$block_style">Applied Block Style / CSS Class</option>
                                </select>
                                <select
                                  value={rule.operator}
                                  onChange={(e) =>
                                    updateControl(ctrl.id, {
                                      conditionalLogic: {
                                        ...ctrl.conditionalLogic!,
                                        rules: ctrl.conditionalLogic!.rules.map((r) =>
                                          r.id === rule.id
                                            ? { ...r, operator: e.target.value as FieldConditionOperator }
                                            : r
                                        ),
                                      },
                                    })
                                  }
                                  className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900 sm:col-span-3"
                                >
                                  <option value="equals">equals</option>
                                  <option value="not_equals">not equals</option>
                                  <option value="contains">contains</option>
                                  <option value="has_value">has any value</option>
                                  <option value="gt">&gt;</option>
                                  <option value="lt">&lt;</option>
                                </select>
                                <input
                                  type="text"
                                  value={rule.value}
                                  onChange={(e) =>
                                    updateControl(ctrl.id, {
                                      conditionalLogic: {
                                        ...ctrl.conditionalLogic!,
                                        rules: ctrl.conditionalLogic!.rules.map((r) =>
                                          r.id === rule.id ? { ...r, value: e.target.value } : r
                                        ),
                                      },
                                    })
                                  }
                                  className="rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900 sm:col-span-4"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUB-TAB 3: Dual Template Engine + Interactive Live Preview */}
              {editorTab === 'template' && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                  <div className="space-y-4 xl:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">Output Rendering Mode</span>
                      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                        <button
                          type="button"
                          onClick={() => updateSelectedBlock((b) => ({ ...b, outputMethod: 'handlebars' }))}
                          className={`rounded-md px-3 py-1 text-xs font-medium ${
                            selectedBlock.outputMethod === 'handlebars'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          Handlebars HTML
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelectedBlock((b) => ({ ...b, outputMethod: 'php-theme' }))}
                          className={`rounded-md px-3 py-1 text-xs font-medium ${
                            selectedBlock.outputMethod === 'php-theme'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          PHP Theme Template
                        </button>
                      </div>
                    </div>

                    {selectedBlock.outputMethod === 'handlebars' ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Handlebars Template (helpers: truncate, compare, math, date_i18n, each, if)</span>
                        </div>
                        <textarea
                          rows={14}
                          value={selectedBlock.handlebarsTemplate}
                          onChange={(e) =>
                            updateSelectedBlock((b) => ({ ...b, handlebarsTemplate: e.target.value }))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-900"
                        />
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <label className="block text-xs font-medium text-slate-700">
                          Theme Override Path (validated safely via realpath())
                          <input
                            type="text"
                            value={selectedBlock.phpTemplatePath}
                            onChange={(e) =>
                              updateSelectedBlock((b) => ({ ...b, phpTemplatePath: e.target.value }))
                            }
                            className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 font-mono text-xs text-slate-900"
                          />
                        </label>
                        <label className="block text-xs font-medium text-slate-700">
                          Bundled PHP Starter Template (included in ZIP)
                          <textarea
                            rows={12}
                            value={selectedBlock.phpTemplateStarter}
                            onChange={(e) =>
                              updateSelectedBlock((b) => ({ ...b, phpTemplateStarter: e.target.value }))
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-900"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Live Interactive Preview + Live Conditional Logic Test Inputs */}
                  <div className="space-y-4 xl:col-span-5">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <div className="text-xs font-semibold text-slate-900">
                        Live Preview Inputs (Conditional Logic Active)
                      </div>
                      <div className="space-y-2.5">
                        {selectedBlock.controls
                          .filter((c) => !['repeater', 'divider', 'panel', 'message'].includes(c.type))
                          .map((ctrl) => {
                            const visible = evaluateControlVisibility(
                              ctrl.conditionalLogic,
                              selectedBlock.previewValues
                            );
                            if (!visible) return null;
                            const val = selectedBlock.previewValues[ctrl.name];
                            return (
                              <div key={ctrl.id}>
                                {ctrl.type === 'toggle' || ctrl.type === 'checkbox' ? (
                                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(val)}
                                      onChange={(e) =>
                                        updateSelectedBlock((b) => ({
                                          ...b,
                                          previewValues: {
                                            ...b.previewValues,
                                            [ctrl.name]: e.target.checked,
                                          },
                                        }))
                                      }
                                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                                    />
                                    <span>{ctrl.label}</span>
                                  </label>
                                ) : (
                                  <label className="block text-[11px] font-medium text-slate-600">
                                    {ctrl.label}
                                    {ctrl.conditionalLogic?.enabled && (
                                      <span className="ml-1 text-blue-600">(conditional)</span>
                                    )}
                                    <input
                                      type={ctrl.type === 'color' ? 'color' : 'text'}
                                      value={String(val ?? '')}
                                      onChange={(e) =>
                                        updateSelectedBlock((b) => ({
                                          ...b,
                                          previewValues: {
                                            ...b.previewValues,
                                            [ctrl.name]: e.target.value,
                                          },
                                        }))
                                      }
                                      className="mt-1 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                                    />
                                  </label>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4">
                      <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                        <span>Rendered Preview (with Scoped CSS)</span>
                        <Code2 className="h-3.5 w-3.5" />
                      </div>
                      {previewResult.error ? (
                        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{previewResult.error}</span>
                        </div>
                      ) : (
                        <>
                          {selectedBlock.scopedFrontendCss && (
                            <style>{sanitizeCssForInlineStyle(selectedBlock.scopedFrontendCss)}</style>
                          )}
                          <div dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(previewResult.html) }} />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB 4: Scoped Per-Block CSS & Scripts (Lazy Blocks Pro) */}
              {editorTab === 'assets' && (
                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                  <p className="text-xs text-slate-600">
                    Compiled into <code className="font-mono">assets/custom-blocks/{selectedBlock.slug}.css</code> and{' '}
                    <code className="font-mono">.js</code>, loaded on demand only when this block renders—complementing shared Global Styles with zero conflict.
                  </p>
                  <label className="block text-xs font-medium text-slate-700">
                    Scoped Frontend CSS
                    <textarea
                      rows={6}
                      value={selectedBlock.scopedFrontendCss}
                      onChange={(e) =>
                        updateSelectedBlock((b) => ({ ...b, scopedFrontendCss: e.target.value }))
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 p-3 font-mono text-xs text-slate-900"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Scoped Editor CSS (Gutenberg Canvas Only)
                    <textarea
                      rows={4}
                      value={selectedBlock.scopedEditorCss}
                      onChange={(e) =>
                        updateSelectedBlock((b) => ({ ...b, scopedEditorCss: e.target.value }))
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 p-3 font-mono text-xs text-slate-900"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Scoped Deferred Frontend JavaScript
                    <textarea
                      rows={4}
                      value={selectedBlock.scopedFrontendJs}
                      onChange={(e) =>
                        updateSelectedBlock((b) => ({ ...b, scopedFrontendJs: e.target.value }))
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 p-3 font-mono text-xs text-slate-900"
                    />
                  </label>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: POST META FIELD GROUPS (LAZY BLOCKS PRO) */}
      {section === 'field-groups' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Every field registered here calls <code className="font-mono">register_post_meta()</code> with REST API exposure and appears automatically in Unified Dynamic Tags.
            </p>
            <button
              type="button"
              onClick={addFieldGroup}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add Field Group
            </button>
          </div>

          <div className="space-y-4">
            {config.fieldGroups.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">No post meta field groups defined</p>
                <p className="mt-1 text-xs text-slate-600">
                  Register custom WordPress post metadata exposed to the REST API and Dynamic Tags whenever your site needs structured fields.
                </p>
                <button
                  type="button"
                  onClick={addFieldGroup}
                  className="mt-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add First Field Group
                </button>
              </div>
            ) : (
              config.fieldGroups.map((group) => (
              <div key={group.id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      aria-label="Field Group Title"
                      value={group.title}
                      onChange={(e) => updateFieldGroup(group.id, { title: e.target.value })}
                      className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900"
                    />
                    <input
                      type="text"
                      aria-label="Target Post Types"
                      placeholder="post, page, case_study"
                      value={group.postTypes.join(', ')}
                      onChange={(e) =>
                        updateFieldGroup(group.id, {
                          postTypes: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="rounded-md border border-slate-200 px-3 py-1.5 font-mono text-xs text-slate-900"
                    />
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Check className="h-3.5 w-3.5" /> REST &amp; Dynamic Tags Synced
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${group.title}`}
                    onClick={() => deleteFieldGroup(group.id)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="divide-y divide-slate-100 border-t border-slate-200">
                  {group.fields.map((field) => (
                    <div key={field.id} className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-12 items-center">
                      <input
                        type="text"
                        aria-label="Meta field label"
                        value={field.label}
                        onChange={(e) => updateMetaField(group.id, field.id, { label: e.target.value })}
                        className="rounded border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-3"
                      />
                      <input
                        type="text"
                        aria-label="Meta key"
                        value={field.metaKey}
                        onChange={(e) =>
                          updateMetaField(group.id, field.id, {
                            metaKey: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                          })
                        }
                        className="rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-blue-700 sm:col-span-3"
                      />
                      <select
                        aria-label="Meta field type"
                        value={field.type}
                        onChange={(e) =>
                          updateMetaField(group.id, field.id, {
                            type: e.target.value as MetaFieldType,
                          })
                        }
                        className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 sm:col-span-2"
                      >
                        <option value="string">Text</option>
                        <option value="textarea">Textarea</option>
                        <option value="number">Number</option>
                        <option value="boolean">Toggle</option>
                        <option value="url">URL</option>
                        <option value="date">Date</option>
                        <option value="color">Color</option>
                        <option value="posts">Posts Picker (Pro)</option>
                        <option value="taxonomy">Taxonomy (Pro)</option>
                        <option value="users">Users Picker (Pro)</option>
                        <option value="link">Link (Pro)</option>
                        <option value="units">Units (Pro)</option>
                      </select>
                      <div className="truncate font-mono text-[11px] text-slate-500 sm:col-span-3">
                        {`{{post_meta key="${field.metaKey}"}}`}
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove field ${field.label}`}
                        onClick={() => removeMetaField(group.id, field.id)}
                        className="inline-flex justify-end text-slate-400 hover:text-red-600 sm:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => addMetaField(group.id)}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  + Add Meta Field
                </button>
              </div>
            )))}
          </div>
        </div>
      )}
    </div>
  );
};
