import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Code,
  Columns,
  Copy,
  FileText,
  GripVertical,
  Heading,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Menu as MenuIcon,
  Minus,
  MousePointerClick,
  Plus,
  Search,
  ShoppingCart,
  Square,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  MegaMenuColumn,
  MegaMenuDefinition,
  MegaMenuDisplayMode,
  MegaMenuHeaderBehavior,
  MegaMenuItem,
  MegaMenuLayout,
  MegaMenuLogos,
  MegaMenuTab,
  MegaMenuVisibility,
  MegaMenuWidget,
  MegaMenuWidgetType,
  StudioConfig,
} from '../types/plugin';
import {
  applyColumnPresetToColumns,
  BUILTIN_MENU_ICONS,
  createColumn,
  createMegaMenu,
  createMegaMenuFromPreset,
  createMenuItem,
  createTab,
  createWidget,
  defaultHeaderBehavior,
  defaultLogos,
  getSuggestedWpLocations,
  MEGA_MENU_BADGE_PRESETS,
  MEGA_MENU_COLUMN_PRESETS,
  MEGA_MENU_DISPLAY_MODES,
  MEGA_MENU_LAYOUT_OPTIONS,
  MEGA_MENU_STYLE_PRESETS,
  MEGA_MENU_WIDGET_PALETTE,
  uid,
  widgetTypeLabel,
} from '../utils/megaMenuHelpers';
import { MegaMenuPreview } from './MegaMenuPreview';

interface MegaMenuViewProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

type MenuSubTab = 'builder' | 'connections' | 'theme-mobile' | 'preview';
type MobileBuilderPane = 'canvas' | 'palette' | 'inspector' | 'preview';

type SelectionTarget =
  | { kind: 'item'; itemId: string }
  | { kind: 'column'; itemId: string; tabId?: string; columnId: string }
  | { kind: 'tab'; itemId: string; tabId: string }
  | { kind: 'featured'; itemId: string }
  | { kind: 'widget'; itemId: string; tabId?: string; columnId: string; widgetId: string };

type DragPayload =
  | { source: 'palette'; widgetType: MegaMenuWidgetType }
  | { source: 'widget'; fromColumnId: string; fromTabId?: string; widgetId: string }
  | { source: 'top-item'; itemId: string };

function getWidgetIcon(type: MegaMenuWidgetType) {
  switch (type) {
    case 'link':
      return Link2;
    case 'heading':
      return Heading;
    case 'card':
      return Square;
    case 'image':
      return ImageIcon;
    case 'cta':
      return MousePointerClick;
    case 'icon':
      return Star;
    case 'divider':
      return Minus;
    case 'search':
      return Search;
    case 'shortcode':
      return Code;
    case 'dynamic-posts':
      return LayoutGrid;
    case 'wc-cart':
      return ShoppingCart;
  }
}

export const MegaMenuView: React.FC<MegaMenuViewProps> = ({
  config,
  onChange,
  onToast,
}) => {
  const megaMenu = config.megaMenu;
  const [selectedMenuId, setSelectedMenuId] = useState<string>(megaMenu.menus[0]?.id ?? '');
  const [subTab, setSubTab] = useState<MenuSubTab>('builder');
  const [mobilePane, setMobilePane] = useState<MobileBuilderPane>('canvas');
  const [activeItemId, setActiveItemId] = useState<string>(megaMenu.menus[0]?.items[0]?.id ?? '');
  const [activeTabId, setActiveTabId] = useState<string>('');
  const [activeColumnId, setActiveColumnId] = useState<string>('');
  const [selection, setSelection] = useState<SelectionTarget | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [customLocationInput, setCustomLocationInput] = useState('');
  const [dragState, setDragState] = useState<DragPayload | null>(null);
  const [dropHint, setDropHint] = useState<string | null>(null);
  const [presetModalOpen, setPresetModalOpen] = useState(false);

  const selectedMenu = useMemo(
    () => megaMenu.menus.find((m) => m.id === selectedMenuId) ?? megaMenu.menus[0] ?? null,
    [megaMenu.menus, selectedMenuId]
  );

  const activeItem = useMemo(
    () =>
      selectedMenu?.items.find((i) => i.id === activeItemId) ??
      selectedMenu?.items[0] ??
      null,
    [selectedMenu, activeItemId]
  );

  const activeTab = useMemo(() => {
    if (!activeItem || activeItem.layout !== 'sidebar-tabs') return null;
    return activeItem.tabs.find((t) => t.id === activeTabId) ?? activeItem.tabs[0] ?? null;
  }, [activeItem, activeTabId]);

  const activeColumns: MegaMenuColumn[] = useMemo(() => {
    if (!activeItem) return [];
    if (activeItem.layout === 'sidebar-tabs') {
      return activeTab?.columns ?? [];
    }
    return activeItem.columns;
  }, [activeItem, activeTab]);

  const updateMegaMenuConfig = (updater: (prev: StudioConfig['megaMenu']) => StudioConfig['megaMenu']) => {
    onChange({
      ...config,
      megaMenu: updater(config.megaMenu),
    });
  };

  const updateSelectedMenu = (updater: (menu: MegaMenuDefinition) => MegaMenuDefinition) => {
    if (!selectedMenu) return;
    updateMegaMenuConfig((prev) => ({
      ...prev,
      menus: prev.menus.map((m) => (m.id === selectedMenu.id ? updater(m) : m)),
    }));
  };

  const updateActiveItem = (updater: (item: MegaMenuItem) => MegaMenuItem) => {
    if (!activeItem) return;
    updateSelectedMenu((m) => ({
      ...m,
      items: m.items.map((i) => (i.id === activeItem.id ? updater(i) : i)),
    }));
  };

  const updateColumnsContainer = (
    itemId: string,
    tabId: string | undefined,
    updater: (cols: MegaMenuColumn[]) => MegaMenuColumn[]
  ) => {
    updateSelectedMenu((m) => ({
      ...m,
      items: m.items.map((item) => {
        if (item.id !== itemId) return item;
        if (tabId && item.layout === 'sidebar-tabs') {
          return {
            ...item,
            tabs: item.tabs.map((t) =>
              t.id === tabId ? { ...t, columns: updater(t.columns) } : t
            ),
          };
        }
        return { ...item, columns: updater(item.columns) };
      }),
    }));
  };

  const handleToggleGlobalEnabled = () => {
    const nextEnabled = !megaMenu.enabled;
    updateMegaMenuConfig((prev) => ({ ...prev, enabled: nextEnabled }));
    onToast(
      nextEnabled
        ? 'Mega Menu activated. Configure a connection mode to attach it in WordPress.'
        : 'Mega Menu disabled. WordPress will use your active theme navigation untouched.'
    );
  };

  const handleCreateMenu = () => {
    const created = createMegaMenu(megaMenu.menus.length + 1);
    updateMegaMenuConfig((prev) => ({ ...prev, menus: [...prev.menus, created] }));
    setSelectedMenuId(created.id);
    setActiveItemId(created.items[0]?.id ?? '');
    setSelection({ kind: 'item', itemId: created.items[0]?.id ?? '' });
    setSubTab('builder');
    setPresetModalOpen(false);
    onToast(`Created "${created.name}".`);
  };

  const handleCreateFromPreset = (presetId: string) => {
    const created = createMegaMenuFromPreset(presetId, megaMenu.menus.length + 1);
    updateMegaMenuConfig((prev) => ({ ...prev, menus: [...prev.menus, created] }));
    setSelectedMenuId(created.id);
    setActiveItemId(created.items[0]?.id ?? '');
    setSelection({ kind: 'item', itemId: created.items[0]?.id ?? '' });
    setSubTab('builder');
    setPresetModalOpen(false);
    onToast(`Created "${created.name}" from preset.`);
  };

  const patchHeaderBehavior = (patch: Partial<MegaMenuHeaderBehavior>) => {
    updateSelectedMenu((m) => ({
      ...m,
      headerBehavior: { ...defaultHeaderBehavior(), ...(m.headerBehavior ?? {}), ...patch },
    }));
  };

  const patchLogos = (patch: Partial<MegaMenuLogos>) => {
    updateSelectedMenu((m) => ({
      ...m,
      logos: { ...defaultLogos(), ...(m.logos ?? {}), ...patch },
    }));
  };

  const handleDeleteMenu = (id: string) => {
    const remaining = megaMenu.menus.filter((m) => m.id !== id);
    updateMegaMenuConfig((prev) => ({ ...prev, menus: remaining }));
    setSelectedMenuId(remaining[0]?.id ?? '');
    setActiveItemId(remaining[0]?.items[0]?.id ?? '');
    setSelection(null);
    onToast('Removed Mega Menu.');
  };

  const handleAddTopItem = () => {
    if (!selectedMenu) return;
    const item = createMenuItem(selectedMenu.items.length + 1);
    updateSelectedMenu((m) => ({ ...m, items: [...m.items, item] }));
    setActiveItemId(item.id);
    setSelection({ kind: 'item', itemId: item.id });
    setActiveTabId(item.tabs[0]?.id ?? '');
    setActiveColumnId(item.columns[0]?.id ?? '');
    onToast(`Added top-level item "${item.label}".`);
  };

  const handleMoveTopItem = (itemId: string, delta: -1 | 1) => {
    if (!selectedMenu) return;
    const idx = selectedMenu.items.findIndex((i) => i.id === itemId);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= selectedMenu.items.length) return;
    updateSelectedMenu((m) => {
      const next = [...m.items];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...m, items: next };
    });
  };

  const handleReorderTopItem = (fromId: string, toId: string) => {
    if (!selectedMenu || fromId === toId) return;
    updateSelectedMenu((m) => {
      const list = [...m.items];
      const fromIdx = list.findIndex((i) => i.id === fromId);
      const toIdx = list.findIndex((i) => i.id === toId);
      if (fromIdx < 0 || toIdx < 0) return m;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return { ...m, items: list };
    });
  };

  const handleDeleteTopItem = (itemId: string) => {
    if (!selectedMenu) return;
    const remaining = selectedMenu.items.filter((i) => i.id !== itemId);
    updateSelectedMenu((m) => ({ ...m, items: remaining }));
    setActiveItemId(remaining[0]?.id ?? '');
    setSelection(remaining[0] ? { kind: 'item', itemId: remaining[0].id } : null);
    onToast('Removed menu item.');
  };

  const handleLayoutChange = (layout: MegaMenuLayout) => {
    if (!activeItem) return;
    updateActiveItem((item) => {
      if (layout === 'compact-flyout') {
        return {
          ...item,
          layout,
          panelWidth: '340px',
          columnPreset: '1-full',
          columns: applyColumnPresetToColumns(item.columns, '1-full'),
        };
      }
      if (layout === 'sidebar-tabs') {
        return {
          ...item,
          layout,
          panelWidth: '1040px',
          tabs: item.tabs.length > 0 ? item.tabs : [createTab('Overview'), createTab('Guides')],
        };
      }
      return {
        ...item,
        layout,
        panelWidth: layout === 'featured-split' ? '1040px' : '960px',
        columns: item.columns.length > 0 ? item.columns : [createColumn(6, 'Column 1'), createColumn(6, 'Column 2')],
      };
    });
    if (layout === 'sidebar-tabs' && activeItem.tabs[0]) {
      setActiveTabId(activeItem.tabs[0].id);
    }
  };

  const handleApplyColumnPreset = (presetId: string) => {
    if (!activeItem) return;
    const tabId = activeItem.layout === 'sidebar-tabs' ? activeTab?.id : undefined;
    updateColumnsContainer(activeItem.id, tabId, (cols) =>
      applyColumnPresetToColumns(cols, presetId)
    );
    if (!tabId) {
      updateActiveItem((i) => ({ ...i, columnPreset: presetId }));
    }
    onToast(`Applied column layout preset.`);
  };

  const handleAddTab = () => {
    if (!activeItem) return;
    const tab = createTab(`Tab ${activeItem.tabs.length + 1}`);
    updateActiveItem((i) => ({ ...i, tabs: [...i.tabs, tab] }));
    setActiveTabId(tab.id);
    setSelection({ kind: 'tab', itemId: activeItem.id, tabId: tab.id });
  };

  const handleDeleteTab = (tabId: string) => {
    if (!activeItem) return;
    const nextTabs = activeItem.tabs.filter((t) => t.id !== tabId);
    updateActiveItem((i) => ({ ...i, tabs: nextTabs }));
    setActiveTabId(nextTabs[0]?.id ?? '');
    setSelection({ kind: 'item', itemId: activeItem.id });
  };

  const handleAddColumn = () => {
    if (!activeItem) return;
    const tabId = activeItem.layout === 'sidebar-tabs' ? activeTab?.id : undefined;
    const col = createColumn(4, `Column ${activeColumns.length + 1}`);
    updateColumnsContainer(activeItem.id, tabId, (cols) => [...cols, col]);
    setActiveColumnId(col.id);
  };

  const handleDeleteColumn = (colId: string) => {
    if (!activeItem) return;
    const tabId = activeItem.layout === 'sidebar-tabs' ? activeTab?.id : undefined;
    updateColumnsContainer(activeItem.id, tabId, (cols) => cols.filter((c) => c.id !== colId));
    setSelection({ kind: 'item', itemId: activeItem.id });
  };

  const handleAddWidget = (
    widgetType: MegaMenuWidgetType,
    targetColumnId?: string,
    insertIndex?: number
  ) => {
    if (!activeItem) return;
    const tabId = activeItem.layout === 'sidebar-tabs' ? activeTab?.id : undefined;
    const fallbackCol =
      activeColumns.find((c) => c.id === (targetColumnId || activeColumnId)) ??
      activeColumns[0];
    if (!fallbackCol) {
      onToast('Add a column first before adding items.');
      return;
    }
    const created = createWidget(widgetType);
    updateColumnsContainer(activeItem.id, tabId, (cols) =>
      cols.map((c) => {
        if (c.id !== fallbackCol.id) return c;
        const nextWidgets = [...c.widgets];
        if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= nextWidgets.length) {
          nextWidgets.splice(insertIndex, 0, created);
        } else {
          nextWidgets.push(created);
        }
        return { ...c, widgets: nextWidgets };
      })
    );
    setActiveColumnId(fallbackCol.id);
    setSelection({
      kind: 'widget',
      itemId: activeItem.id,
      tabId,
      columnId: fallbackCol.id,
      widgetId: created.id,
    });
    if (window.innerWidth < 1024) {
      setMobilePane('canvas');
      setMobileSheetOpen(true);
    }
    onToast(`Added ${widgetTypeLabel(widgetType)}.`);
  };

  const handleMoveWidget = (
    fromColId: string,
    widgetId: string,
    toColId: string,
    targetIndex?: number
  ) => {
    if (!activeItem) return;
    const tabId = activeItem.layout === 'sidebar-tabs' ? activeTab?.id : undefined;
    updateColumnsContainer(activeItem.id, tabId, (cols) => {
      let moving: MegaMenuWidget | null = null;
      const stripped = cols.map((c) => {
        if (c.id !== fromColId) return c;
        const found = c.widgets.find((w) => w.id === widgetId);
        if (found) moving = found;
        return { ...c, widgets: c.widgets.filter((w) => w.id !== widgetId) };
      });
      if (!moving) return cols;
      return stripped.map((c) => {
        if (c.id !== toColId) return c;
        const nextWidgets = [...c.widgets];
        const idx =
          targetIndex !== undefined
            ? Math.max(0, Math.min(nextWidgets.length, targetIndex))
            : nextWidgets.length;
        nextWidgets.splice(idx, 0, moving!);
        return { ...c, widgets: nextWidgets };
      });
    });
    setActiveColumnId(toColId);
    setSelection({ kind: 'widget', itemId: activeItem.id, tabId, columnId: toColId, widgetId });
  };

  const handleStepWidget = (colId: string, widgetId: string, delta: -1 | 1) => {
    const col = activeColumns.find((c) => c.id === colId);
    if (!col) return;
    const idx = col.widgets.findIndex((w) => w.id === widgetId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= col.widgets.length) return;
    handleMoveWidget(colId, widgetId, colId, nextIdx);
  };

  const handleDuplicateWidget = (colId: string, widget: MegaMenuWidget) => {
    if (!activeItem) return;
    const tabId = activeItem.layout === 'sidebar-tabs' ? activeTab?.id : undefined;
    const copy: MegaMenuWidget = { ...widget, id: uid('mw') };
    updateColumnsContainer(activeItem.id, tabId, (cols) =>
      cols.map((c) => {
        if (c.id !== colId) return c;
        const idx = c.widgets.findIndex((w) => w.id === widget.id);
        const next = [...c.widgets];
        next.splice(idx + 1, 0, copy);
        return { ...c, widgets: next };
      })
    );
    setSelection({ kind: 'widget', itemId: activeItem.id, tabId, columnId: colId, widgetId: copy.id });
    onToast('Duplicated item.');
  };

  const handleDeleteWidget = (colId: string, widgetId: string) => {
    if (!activeItem) return;
    const tabId = activeItem.layout === 'sidebar-tabs' ? activeTab?.id : undefined;
    updateColumnsContainer(activeItem.id, tabId, (cols) =>
      cols.map((c) =>
        c.id === colId ? { ...c, widgets: c.widgets.filter((w) => w.id !== widgetId) } : c
      )
    );
    setSelection({ kind: 'column', itemId: activeItem.id, tabId, columnId: colId });
    setMobileSheetOpen(false);
    onToast('Removed item.');
  };

  const handleDropOnColumn = (e: React.DragEvent, colId: string, index?: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDropHint(null);
    if (!dragState) return;
    if (dragState.source === 'palette') {
      handleAddWidget(dragState.widgetType, colId, index);
    } else if (dragState.source === 'widget') {
      handleMoveWidget(dragState.fromColumnId, dragState.widgetId, colId, index);
    }
    setDragState(null);
  };

  const openInspector = (target: SelectionTarget, showSheetOnMobile = true) => {
    setSelection(target);
    if (target.kind === 'column' || target.kind === 'widget') {
      setActiveColumnId(target.columnId);
    }
    if (showSheetOnMobile && window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`${label} copied.`);
    } catch {
      onToast('Clipboard unavailable in this browser.');
    }
  };

  const iconChoices = useMemo(
    () => [
      ...BUILTIN_MENU_ICONS.map((i) => ({ id: i.id, label: `${i.name} (Built-in)` })),
      ...config.assets
        .filter((a) => a.category === 'icon')
        .map((a) => ({ id: a.id, label: `${a.name} (Asset Library)` })),
    ],
    [config.assets]
  );

  // Render contextual inspector body (shared between desktop right column and mobile bottom sheet)
  const renderInspectorContent = () => {
    if (!selectedMenu || !activeItem) {
      return <p className="text-xs text-slate-500">Select a navigation item, column, or widget to inspect settings.</p>;
    }

    const eff = selection ?? { kind: 'item', itemId: activeItem.id };

    if (eff.kind === 'widget') {
      const col = activeColumns.find((c) => c.id === eff.columnId);
      const widget = col?.widgets.find((w) => w.id === eff.widgetId);
      if (!col || !widget) {
        return <p className="text-xs text-slate-500">Select a widget to edit its properties.</p>;
      }
      const patchWidget = (patch: Partial<MegaMenuWidget>) => {
        updateColumnsContainer(activeItem.id, eff.tabId, (cols) =>
          cols.map((c) =>
            c.id === col.id
              ? {
                  ...c,
                  widgets: c.widgets.map((w) => (w.id === widget.id ? { ...w, ...patch } : w)),
                }
              : c
          )
        );
      };

      return (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div>
              <div className="text-xs font-semibold text-slate-900">{widgetTypeLabel(widget.type)}</div>
              <div className="text-[11px] text-slate-500">Column: {col.title || 'Untitled'}</div>
            </div>
            <button
              type="button"
              aria-label="Delete widget"
              onClick={() => handleDeleteWidget(col.id, widget.id)}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {widget.type !== 'divider' && (
            <label className="block text-xs font-medium text-slate-700">
              {widget.type === 'image' ? 'Caption (optional)' : 'Label / Title'}
              <input
                type="text"
                value={widget.label}
                onChange={(e) => patchWidget({ label: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
              />
            </label>
          )}

          {(widget.type === 'link' || widget.type === 'card') && (
            <label className="block text-xs font-medium text-slate-700">
              Description
              <textarea
                rows={2}
                value={widget.description}
                onChange={(e) => patchWidget({ description: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white p-2.5 text-xs text-slate-900"
              />
            </label>
          )}

          {(widget.type === 'link' || widget.type === 'card' || widget.type === 'cta' || widget.type === 'icon' || widget.type === 'image') && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <label className="block text-xs font-medium text-slate-700">
                Link URL
                <input
                  type="text"
                  value={widget.url}
                  placeholder="https:// or /page"
                  onChange={(e) => patchWidget({ url: e.target.value })}
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Open In
                <select
                  value={widget.target}
                  onChange={(e) => patchWidget({ target: e.target.value as '_self' | '_blank' })}
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                >
                  <option value="_self">Same Tab</option>
                  <option value="_blank">New Tab</option>
                </select>
              </label>
            </div>
          )}

          {(widget.type === 'image' || widget.type === 'card') && (
            <>
              <label className="block text-xs font-medium text-slate-700">
                Image URL
                <input
                  type="url"
                  value={widget.imageUrl}
                  placeholder="https://example.com/banner.jpg"
                  onChange={(e) => patchWidget({ imageUrl: e.target.value })}
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Image Alt Text
                <input
                  type="text"
                  value={widget.altText}
                  onChange={(e) => patchWidget({ altText: e.target.value })}
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
                />
              </label>
            </>
          )}

          {(widget.type === 'cta' || widget.type === 'card') && (
            <label className="block text-xs font-medium text-slate-700">
              CTA Button Text
              <input
                type="text"
                value={widget.ctaLabel}
                onChange={(e) => patchWidget({ ctaLabel: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
              />
            </label>
          )}

          {widget.type === 'cta' && (
            <label className="block text-xs font-medium text-slate-700">
              Button Style
              <select
                value={widget.ctaVariant}
                onChange={(e) => patchWidget({ ctaVariant: e.target.value as MegaMenuWidget['ctaVariant'] })}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
              >
                <option value="primary">Primary Solid</option>
                <option value="secondary">Secondary Subtle</option>
                <option value="ghost">Outline / Ghost</option>
              </select>
            </label>
          )}

          {(widget.type === 'link' || widget.type === 'icon') && (
            <label className="block text-xs font-medium text-slate-700">
              Icon (Shared Library + Built-ins)
              <select
                value={widget.iconId}
                onChange={(e) => patchWidget({ iconId: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
              >
                <option value="">No Icon</option>
                {iconChoices.map((ic) => (
                  <option key={ic.id} value={ic.id}>
                    {ic.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {widget.type === 'search' && (
            <>
              <label className="block text-xs font-medium text-slate-700">
                Input Placeholder
                <input
                  type="text"
                  value={widget.placeholder ?? ''}
                  onChange={(e) => patchWidget({ placeholder: e.target.value })}
                  placeholder="Search articles, docs, products…"
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Button Text
                <input
                  type="text"
                  value={widget.ctaLabel}
                  onChange={(e) => patchWidget({ ctaLabel: e.target.value })}
                  placeholder="Search"
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
                />
              </label>
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={widget.showLiveResults !== false}
                  onChange={(e) => patchWidget({ showLiveResults: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Enable instant REST live search results
              </label>
            </>
          )}

          {widget.type === 'shortcode' && (
            <label className="block text-xs font-medium text-slate-700">
              WordPress Shortcode
              <textarea
                rows={2}
                value={widget.shortcode ?? ''}
                onChange={(e) => patchWidget({ shortcode: e.target.value })}
                placeholder='[my_shortcode foo="bar"]'
                className="mt-1 w-full rounded-md border border-slate-200 bg-white p-2.5 font-mono text-xs text-slate-900"
              />
              <span className="mt-1 block text-[11px] text-slate-500">
                Executed on render via WordPress <code className="font-mono">do_shortcode()</code>.
              </span>
            </label>
          )}

          {widget.type === 'dynamic-posts' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Source
                  <select
                    value={widget.dynamicSource ?? 'posts'}
                    onChange={(e) =>
                      patchWidget({ dynamicSource: e.target.value as 'posts' | 'categories' })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-900"
                  >
                    <option value="posts">Posts / CPT</option>
                    <option value="categories">Categories</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Count (1–12)
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={widget.itemCount ?? 3}
                    onChange={(e) =>
                      patchWidget({ itemCount: Math.max(1, Math.min(12, Number(e.target.value) || 3)) })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs tabular-nums"
                  />
                </label>
              </div>
              {(widget.dynamicSource ?? 'posts') === 'posts' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Post Type
                    <input
                      type="text"
                      value={widget.postType ?? 'post'}
                      onChange={(e) => patchWidget({ postType: e.target.value })}
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Category Slug
                    <input
                      type="text"
                      value={widget.categorySlug ?? ''}
                      onChange={(e) => patchWidget({ categorySlug: e.target.value })}
                      placeholder="Optional"
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs"
                    />
                  </label>
                </div>
              )}
              <label className="block text-xs font-medium text-slate-700">
                Grid Columns
                <select
                  value={widget.gridColumns ?? 1}
                  onChange={(e) =>
                    patchWidget({ gridColumns: Number(e.target.value) as 1 | 2 | 3 | 4 })
                  }
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value={1}>1 Column (List)</option>
                  <option value={2}>2 Columns</option>
                  <option value={3}>3 Columns</option>
                  <option value={4}>4 Columns</option>
                </select>
              </label>
              {(widget.dynamicSource ?? 'posts') === 'posts' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="flex min-h-[38px] cursor-pointer items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={widget.showThumb !== false}
                      onChange={(e) => patchWidget({ showThumb: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Thumbnail
                  </label>
                  <label className="flex min-h-[38px] cursor-pointer items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(widget.showExcerpt)}
                      onChange={(e) => patchWidget({ showExcerpt: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Excerpt
                  </label>
                </div>
              )}
            </div>
          )}

          {widget.type === 'wc-cart' && (
            <div className="space-y-2.5">
              <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                Automatically hides on WordPress sites without WooCommerce active. Updates via AJAX cart fragments when active.
              </p>
              <label className="block text-xs font-medium text-slate-700">
                Empty Cart Label
                <input
                  type="text"
                  value={widget.emptyLabel ?? 'Cart (0)'}
                  onChange={(e) => patchWidget({ emptyLabel: e.target.value })}
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs"
                />
              </label>
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={widget.showSubtotal !== false}
                  onChange={(e) => patchWidget({ showSubtotal: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Show live cart subtotal
              </label>
            </div>
          )}

          {activeColumns.length > 1 && (
            <label className="block text-xs font-medium text-slate-700">
              Move to Column
              <select
                value={col.id}
                onChange={(e) => handleMoveWidget(col.id, widget.id, e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
              >
                {activeColumns.map((c, idx) => (
                  <option key={c.id} value={c.id}>
                    {c.title || `Column ${idx + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="grid grid-cols-1 gap-2.5 border-t border-slate-200 pt-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">
              Device Visibility
              <select
                value={widget.visibility}
                onChange={(e) => patchWidget({ visibility: e.target.value as MegaMenuVisibility })}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-900"
              >
                <option value="all">All Devices</option>
                <option value="desktop">Desktop Only</option>
                <option value="mobile">Mobile Only</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Alignment
              <select
                value={widget.align}
                onChange={(e) => patchWidget({ align: e.target.value as MegaMenuWidget['align'] })}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-900"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </label>
          </div>
        </div>
      );
    }

    if (eff.kind === 'column') {
      const col = activeColumns.find((c) => c.id === eff.columnId);
      if (!col) return null;
      const patchCol = (patch: Partial<MegaMenuColumn>) => {
        updateColumnsContainer(activeItem.id, eff.tabId, (cols) =>
          cols.map((c) => (c.id === col.id ? { ...c, ...patch } : c))
        );
      };
      return (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div className="text-xs font-semibold text-slate-900">Column Settings</div>
            {activeColumns.length > 1 && (
              <button
                type="button"
                onClick={() => handleDeleteColumn(col.id)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>
          <label className="block text-xs font-medium text-slate-700">
            Column Heading (optional)
            <input
              type="text"
              value={col.title}
              onChange={(e) => patchCol({ title: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Grid Span (1–12 tracks)
            <input
              type="range"
              min={2}
              max={12}
              value={col.span}
              onChange={(e) => patchCol({ span: Number(e.target.value) })}
              className="mt-2 w-full accent-blue-600"
            />
            <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
              {col.span} / 12 columns ({Math.round((col.span / 12) * 100)}%)
            </div>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Device Visibility
            <select
              value={col.visibility}
              onChange={(e) => patchCol({ visibility: e.target.value as MegaMenuVisibility })}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
            >
              <option value="all">All Devices</option>
              <option value="desktop">Desktop Only</option>
              <option value="mobile">Mobile Only</option>
            </select>
          </label>
        </div>
      );
    }

    if (eff.kind === 'tab') {
      const tab = activeItem.tabs.find((t) => t.id === eff.tabId);
      if (!tab) return null;
      const patchTab = (patch: Partial<MegaMenuTab>) => {
        updateActiveItem((i) => ({
          ...i,
          tabs: i.tabs.map((t) => (t.id === tab.id ? { ...t, ...patch } : t)),
        }));
      };
      return (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div className="text-xs font-semibold text-slate-900">Sidebar Tab Settings</div>
            {activeItem.tabs.length > 1 && (
              <button
                type="button"
                onClick={() => handleDeleteTab(tab.id)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>
          <label className="block text-xs font-medium text-slate-700">
            Tab Label
            <input
              type="text"
              value={tab.label}
              onChange={(e) => patchTab({ label: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Short Description
            <input
              type="text"
              value={tab.description}
              onChange={(e) => patchTab({ description: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Tab Icon
            <select
              value={tab.iconId}
              onChange={(e) => patchTab({ iconId: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
            >
              <option value="">No Icon</option>
              {iconChoices.map((ic) => (
                <option key={ic.id} value={ic.id}>
                  {ic.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      );
    }

    if (eff.kind === 'featured') {
      const fc = activeItem.featuredCard;
      const patchFc = (patch: Partial<MegaMenuItem['featuredCard']>) => {
        updateActiveItem((i) => ({ ...i, featuredCard: { ...i.featuredCard, ...patch } }));
      };
      return (
        <div className="space-y-3.5">
          <div className="border-b border-slate-200 pb-2.5 text-xs font-semibold text-slate-900">
            Featured Split Card
          </div>
          <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={fc.enabled}
              onChange={(e) => patchFc({ enabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Show featured card panel
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Kicker Label
            <input
              type="text"
              value={fc.eyebrow}
              onChange={(e) => patchFc({ eyebrow: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Title
            <input
              type="text"
              value={fc.title}
              onChange={(e) => patchFc({ title: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Description
            <textarea
              rows={2}
              value={fc.description}
              onChange={(e) => patchFc({ description: e.target.value })}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white p-2.5 text-xs text-slate-900"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Image URL
            <input
              type="url"
              value={fc.imageUrl}
              onChange={(e) => patchFc({ imageUrl: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900"
            />
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">
              CTA Label
              <input
                type="text"
                value={fc.ctaLabel}
                onChange={(e) => patchFc({ ctaLabel: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              CTA URL
              <input
                type="text"
                value={fc.ctaUrl}
                onChange={(e) => patchFc({ ctaUrl: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900"
              />
            </label>
          </div>
        </div>
      );
    }

    // Top-level menu item inspector
    return (
      <div className="space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
          <div className="text-xs font-semibold text-slate-900">Top-Level Item</div>
          <button
            type="button"
            onClick={() => handleDeleteTopItem(activeItem.id)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>

        <label className="block text-xs font-medium text-slate-700">
          Navigation Label
          <input
            type="text"
            value={activeItem.label}
            onChange={(e) => updateActiveItem((i) => ({ ...i, label: e.target.value }))}
            className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Second-Row Subtitle (optional)
          <input
            type="text"
            value={activeItem.subtitle ?? ''}
            placeholder="e.g. Fast visual building"
            onChange={(e) => updateActiveItem((i) => ({ ...i, subtitle: e.target.value }))}
            className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900"
          />
        </label>

        <div className="space-y-2 rounded-md border border-slate-200 bg-white p-3">
          <div className="text-xs font-medium text-slate-700">Highlight Badge (optional)</div>
          <div className="flex flex-wrap gap-1.5">
            {MEGA_MENU_BADGE_PRESETS.map((preset) => (
              <button
                key={preset.text}
                type="button"
                onClick={() => updateActiveItem((i) => ({ ...i, badge: { ...preset } }))}
                className="min-h-[30px] rounded px-2 text-[10px] font-bold tracking-wide text-white"
                style={{ backgroundColor: preset.color }}
              >
                {preset.text}
              </button>
            ))}
            {activeItem.badge?.text && (
              <button
                type="button"
                onClick={() => updateActiveItem((i) => ({ ...i, badge: undefined }))}
                className="min-h-[30px] rounded border border-slate-200 px-2 text-[10px] font-medium text-slate-600 hover:bg-slate-50"
              >
                Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Custom text"
              value={activeItem.badge?.text ?? ''}
              onChange={(e) =>
                updateActiveItem((i) => ({
                  ...i,
                  badge: { text: e.target.value, color: i.badge?.color ?? '#2563eb' },
                }))
              }
              className="sm:col-span-2 min-h-[40px] sm:min-h-[36px] rounded border border-slate-200 px-2.5 text-xs"
            />
            <input
              type="color"
              aria-label="Badge color"
              value={activeItem.badge?.color ?? '#2563eb'}
              onChange={(e) =>
                updateActiveItem((i) => ({
                  ...i,
                  badge: { text: i.badge?.text ?? 'NEW', color: e.target.value },
                }))
              }
              className="h-9 w-full cursor-pointer rounded border border-slate-200 p-0.5"
            />
          </div>
        </div>

        <label className="block text-xs font-medium text-slate-700">
          Link URL
          <input
            type="text"
            value={activeItem.url}
            onChange={(e) => updateActiveItem((i) => ({ ...i, url: e.target.value }))}
            className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900"
          />
        </label>

        <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={activeItem.hasMegaPanel}
            onChange={(e) => updateActiveItem((i) => ({ ...i, hasMegaPanel: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 text-blue-600"
          />
          Enable Mega Menu Dropdown Panel
        </label>

        {activeItem.hasMegaPanel && (
          <div className="space-y-2 rounded-md border border-slate-200 bg-white p-3">
            <div className="text-xs font-medium text-slate-700">Dropdown Background Image</div>
            <input
              type="url"
              placeholder="https://example.com/bg.jpg"
              value={activeItem.panelBackground?.imageUrl ?? ''}
              onChange={(e) =>
                updateActiveItem((i) => ({
                  ...i,
                  panelBackground: {
                    imageUrl: e.target.value,
                    scrimColor: i.panelBackground?.scrimColor ?? '#ffffff',
                    scrimOpacity: i.panelBackground?.scrimOpacity ?? 85,
                  },
                }))
              }
              className="min-h-[38px] w-full rounded border border-slate-200 px-2.5 font-mono text-[11px]"
            />
            {activeItem.panelBackground?.imageUrl && (
              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-3">
                <input
                  type="color"
                  aria-label="Overlay scrim color"
                  value={activeItem.panelBackground.scrimColor ?? '#ffffff'}
                  onChange={(e) =>
                    updateActiveItem((i) => ({
                      ...i,
                      panelBackground: {
                        imageUrl: i.panelBackground?.imageUrl ?? '',
                        scrimColor: e.target.value,
                        scrimOpacity: i.panelBackground?.scrimOpacity ?? 85,
                      },
                    }))
                  }
                  className="h-10 sm:h-9 w-full cursor-pointer rounded border border-slate-200 p-0.5"
                />
                <label className="sm:col-span-2 text-[11px] text-slate-600">
                  Scrim opacity: <strong className="tabular-nums">{activeItem.panelBackground.scrimOpacity ?? 85}%</strong>
                  <input
                    type="range"
                    min={0}
                    max={98}
                    value={activeItem.panelBackground.scrimOpacity ?? 85}
                    onChange={(e) =>
                      updateActiveItem((i) => ({
                        ...i,
                        panelBackground: {
                          imageUrl: i.panelBackground?.imageUrl ?? '',
                          scrimColor: i.panelBackground?.scrimColor ?? '#ffffff',
                          scrimOpacity: Number(e.target.value),
                        },
                      }))
                    }
                    className="mt-1 w-full accent-blue-600"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700">
            Icon
            <select
              value={activeItem.iconId}
              onChange={(e) => updateActiveItem((i) => ({ ...i, iconId: e.target.value }))}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-900"
            >
              <option value="">None</option>
              {iconChoices.map((ic) => (
                <option key={ic.id} value={ic.id}>
                  {ic.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Panel Width
            <input
              type="text"
              value={activeItem.panelWidth}
              onChange={(e) => updateActiveItem((i) => ({ ...i, panelWidth: e.target.value }))}
              className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900"
            />
          </label>
        </div>

        <label className="block text-xs font-medium text-slate-700">
          Device Visibility
          <select
            value={activeItem.visibility}
            onChange={(e) =>
              updateActiveItem((i) => ({ ...i, visibility: e.target.value as MegaMenuVisibility }))
            }
            className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
          >
            <option value="all">All Devices</option>
            <option value="desktop">Desktop Only</option>
            <option value="mobile">Mobile Only</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Shared Display Condition
          <select
            value={activeItem.conditionId}
            onChange={(e) => updateActiveItem((i) => ({ ...i, conditionId: e.target.value }))}
            className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
          >
            <option value="">Always Visible</option>
            {config.conditions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  };

  const renderPaletteList = () => {
    const coreItems = MEGA_MENU_WIDGET_PALETTE.filter((w) => (w.group ?? 'core') === 'core');
    const proItems = MEGA_MENU_WIDGET_PALETTE.filter((w) => w.group === 'pro');
    const renderTile = (item: (typeof MEGA_MENU_WIDGET_PALETTE)[number]) => {
      const Icon = getWidgetIcon(item.type);
      return (
        <button
          key={item.type}
          type="button"
          draggable
          onDragStart={() => setDragState({ source: 'palette', widgetType: item.type })}
          onDragEnd={() => {
            setDragState(null);
            setDropHint(null);
          }}
          onClick={() => handleAddWidget(item.type)}
          className="flex min-h-[48px] w-full cursor-grab items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 active:cursor-grabbing"
        >
          <GripVertical className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 lg:block" />
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-700">
            <Icon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-slate-900">{item.label}</span>
            <span className="block truncate text-[11px] text-slate-500">{item.desc}</span>
          </span>
          <Plus className="h-4 w-4 shrink-0 text-blue-600 lg:opacity-70" />
        </button>
      );
    };

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-900">Core Content ({coreItems.length})</div>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Drag into any column on desktop, or tap to add straight into the active column on mobile &amp; tablet.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {coreItems.map(renderTile)}
          </div>
        </div>
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="text-xs font-semibold text-slate-900">Dynamic &amp; Pro ({proItems.length})</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {proItems.map(renderTile)}
          </div>
        </div>
      </div>
    );
  };

  const renderColumnsCanvas = () => {
    if (!activeItem) return null;
    if (!activeItem.hasMegaPanel) {
      return (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
          <p className="text-sm font-semibold text-slate-900">Simple Direct Link</p>
          <p className="mt-1 text-xs text-slate-600">
            This top-level item navigates directly to <code className="font-mono">{activeItem.url || '#'}</code> without a dropdown panel.
          </p>
          <button
            type="button"
            onClick={() => updateActiveItem((i) => ({ ...i, hasMegaPanel: true }))}
            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
          >
            Enable Mega Menu Panel
          </button>
        </div>
      );
    }

    const tabId = activeItem.layout === 'sidebar-tabs' ? activeTab?.id : undefined;

    return (
      <div className="space-y-4">
        {/* Sidebar Tabs Strip when layout is sidebar-tabs */}
        {activeItem.layout === 'sidebar-tabs' && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">Sidebar Category Tabs ({activeItem.tabs.length})</span>
              <button
                type="button"
                onClick={handleAddTab}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add Tab
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {activeItem.tabs.map((tab) => {
                const isSelected = activeTab?.id === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTabId(tab.id);
                      openInspector({ kind: 'tab', itemId: activeItem.id, tabId: tab.id }, false);
                    }}
                    className={`min-h-[40px] shrink-0 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Featured Card Shortcut when layout is featured-split */}
        {activeItem.layout === 'featured-split' && (
          <button
            type="button"
            onClick={() => openInspector({ kind: 'featured', itemId: activeItem.id }, true)}
            className="flex min-h-[48px] w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-left hover:border-blue-300"
          >
            <div>
              <div className="text-xs font-semibold text-slate-900">
                Featured Card: {activeItem.featuredCard.title || 'Untitled'}
              </div>
              <div className="text-[11px] text-slate-500">
                {activeItem.featuredCard.enabled ? 'Visible on right side of panel' : 'Hidden'} · Tap to edit
              </div>
            </div>
            <span className="text-xs font-medium text-blue-600">Edit Card</span>
          </button>
        )}

        {/* Column Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Columns className="h-3.5 w-3.5" />
            <span>
              {activeItem.layout === 'sidebar-tabs' && activeTab
                ? `Columns in "${activeTab.label}"`
                : 'Panel Columns'}{' '}
              ({activeColumns.length})
            </span>
          </div>
          <button
            type="button"
            onClick={handleAddColumn}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" /> Add Column
          </button>
        </div>

        {/* Columns Drop Grid */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {activeColumns.map((col, colIdx) => {
            const isActiveCol = activeColumnId === col.id;
            const isDroppingHere = dropHint === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropHint(col.id);
                }}
                onDragLeave={() => {
                  if (dropHint === col.id) setDropHint(null);
                }}
                onDrop={(e) => handleDropOnColumn(e, col.id)}
                className={`flex min-h-[168px] flex-col rounded-lg border p-3 transition-colors ${
                  isDroppingHere
                    ? 'border-2 border-dashed border-blue-500 bg-blue-50/50'
                    : isActiveCol
                      ? 'border-blue-300 bg-slate-50/80'
                      : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openInspector({ kind: 'column', itemId: activeItem.id, tabId, columnId: col.id }, true)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="truncate text-xs font-semibold text-slate-900">
                      {col.title || `Column ${colIdx + 1}`}
                    </span>
                    <span className="ml-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                      {col.span}/12
                      {col.visibility !== 'all' ? ` · ${col.visibility}` : ''}
                    </span>
                  </button>
                  <span className="text-[11px] text-slate-400 tabular-nums">{col.widgets.length}</span>
                </div>

                {col.widgets.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveColumnId(col.id);
                      if (window.innerWidth < 1024) setMobilePane('palette');
                    }}
                    className="flex flex-1 flex-col items-center justify-center rounded-md border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-500 hover:border-blue-400 hover:text-blue-600"
                  >
                    <span>Drop widget here</span>
                    <span className="mt-0.5 text-[11px] text-slate-400">or tap Add Item</span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    {col.widgets.map((widget, wIdx) => {
                      const Icon = getWidgetIcon(widget.type);
                      const isSel =
                        selection?.kind === 'widget' && selection.widgetId === widget.id;
                      const hintKey = `${col.id}:${wIdx}`;
                      return (
                        <div
                          key={widget.id}
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            setDragState({
                              source: 'widget',
                              fromColumnId: col.id,
                              fromTabId: tabId,
                              widgetId: widget.id,
                            });
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDropHint(hintKey);
                          }}
                          onDrop={(e) => handleDropOnColumn(e, col.id, wIdx)}
                          onDragEnd={() => {
                            setDragState(null);
                            setDropHint(null);
                          }}
                          className={`rounded-md border bg-white transition-colors ${
                            dropHint === hintKey
                              ? 'border-t-2 border-t-blue-600 border-slate-200'
                              : isSel
                                ? 'border-blue-500 ring-1 ring-blue-200'
                                : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 p-2">
                            <GripVertical className="hidden h-3.5 w-3.5 shrink-0 cursor-grab text-slate-300 lg:block" />
                            <button
                              type="button"
                              onClick={() =>
                                openInspector(
                                  {
                                    kind: 'widget',
                                    itemId: activeItem.id,
                                    tabId,
                                    columnId: col.id,
                                    widgetId: widget.id,
                                  },
                                  true
                                )
                              }
                              className="flex min-h-[36px] min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-medium text-slate-900">
                                  {widget.label || widgetTypeLabel(widget.type)}
                                </span>
                                <span className="block truncate text-[10px] text-slate-500">
                                  {widget.type}
                                  {widget.visibility !== 'all' ? ` · ${widget.visibility} only` : ''}
                                </span>
                              </span>
                            </button>
                            <div className="flex shrink-0 items-center">
                              <button
                                type="button"
                                aria-label="Move item up"
                                disabled={wIdx === 0}
                                onClick={() => handleStepWidget(col.id, widget.id, -1)}
                                className="inline-flex h-9 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25 lg:h-7 lg:w-7"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Move item down"
                                disabled={wIdx === col.widgets.length - 1}
                                onClick={() => handleStepWidget(col.id, widget.id, 1)}
                                className="inline-flex h-9 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25 lg:h-7 lg:w-7"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Duplicate item"
                                onClick={() => handleDuplicateWidget(col.id, widget)}
                                className="hidden h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-800 sm:inline-flex"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                aria-label="Delete item"
                                onClick={() => handleDeleteWidget(col.id, widget.id)}
                                className="inline-flex h-9 w-8 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 lg:h-7 lg:w-7"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + Master Safe Activation Bar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Responsive Mega Menu Builder
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Six display modes (horizontal sticky/transparent, vertical sidebar, expandable icon rail, fullscreen overlay, desktop push drawer, and one-page scroll-spy) with dual logos and 12 drag-and-drop widgets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={megaMenu.enabled}
            onClick={handleToggleGlobalEnabled}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              megaMenu.enabled
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {megaMenu.enabled && <Check className="h-3.5 w-3.5" />}
            <span>
              {megaMenu.enabled ? 'Active · Mega Menu Enabled' : 'Disabled · Using Theme Nav'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPresetModalOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Style Presets
          </button>

          <button
            type="button"
            onClick={handleCreateMenu}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" /> Create Blank
          </button>
        </div>
      </div>

      {/* Safe Theme Passthrough Notice */}
      {!megaMenu.enabled && (
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-700">
            <strong className="text-slate-900">Theme navigation protected:</strong>{' '}
            The Mega Menu module is off by default. WordPress will render your active theme&apos;s menu untouched and skip loading mega menu CSS/JS until you switch it on. You can still build and preview menus privately below.
          </div>
          <button
            type="button"
            onClick={handleToggleGlobalEnabled}
            className="min-h-[38px] shrink-0 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap"
          >
            Activate Module
          </button>
        </div>
      )}

      {/* Empty State when 0 menus exist — includes read-only Style Presets Gallery */}
      {!selectedMenu ? (
        <div className="space-y-6 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 sm:p-8">
          <div className="mx-auto max-w-xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500">
              <MenuIcon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">No mega menus configured yet</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Fresh installs stay completely clean with zero pre-seeded menus. Start from a curated style preset below or create a blank menu.
            </p>
            <button
              type="button"
              onClick={handleCreateMenu}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Create Blank Menu
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MEGA_MENU_STYLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleCreateFromPreset(preset.id)}
                className="flex flex-col rounded-lg border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-400 hover:bg-blue-50/20"
              >
                <div
                  className="mb-3 flex h-10 items-center justify-between rounded-md border border-slate-200/70 px-3"
                  style={{ backgroundColor: preset.previewBg, color: preset.previewText }}
                >
                  <span className="text-[11px] font-bold">Brand</span>
                  <span className="flex items-center gap-1.5 text-[10px]">
                    <span>Home</span>
                    <span>Explore</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                      style={{ backgroundColor: preset.previewAccent }}
                    >
                      NEW
                    </span>
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-900">{preset.name}</div>
                <div className="mt-0.5 text-[11px] font-medium text-blue-700">{preset.displayMode} · {preset.inspiration}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{preset.description}</p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Menu Selector + Primary Sub-Tab Bar */}
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Select Mega Menu"
                value={selectedMenu.id}
                onChange={(e) => {
                  const found = megaMenu.menus.find((m) => m.id === e.target.value);
                  setSelectedMenuId(e.target.value);
                  setActiveItemId(found?.items[0]?.id ?? '');
                  setSelection(found?.items[0] ? { kind: 'item', itemId: found.items[0].id } : null);
                }}
                className="min-h-[40px] rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900"
              >
                {megaMenu.menus.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.items.length} items)
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={`Delete ${selectedMenu.name}`}
                onClick={() => handleDeleteMenu(selectedMenu.id)}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Mega Menu Workspace Tabs"
              className="inline-flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1"
            >
              {(
                [
                  ['builder', 'Builder'],
                  ['connections', 'Connections'],
                  ['theme-mobile', 'Theme & Mobile'],
                  ['preview', 'Live Preview'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={subTab === id}
                  onClick={() => setSubTab(id)}
                  className={`min-h-[38px] shrink-0 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    subTab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* SUB-TAB 1: DRAG-AND-DROP BUILDER */}
          {subTab === 'builder' && (
            <div className="space-y-4">
              {/* Top-Level Navigation Bar (Touch-Scrollable + DnD Reorderable) */}
              <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Top-Level Navigation Items ({selectedMenu.items.length})</h2>
                    <p className="text-xs text-slate-500">Drag horizontally or use arrows to reorder items.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddTopItem}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Top Item
                  </button>
                </div>

                {selectedMenu.items.length === 0 ? (
                  <p className="py-3 text-center text-xs text-slate-500">
                    Add your first top-level menu item to start assembling dropdown panels.
                  </p>
                ) : (
                  <div className="flex snap-x gap-2 overflow-x-auto pb-1">
                    {selectedMenu.items.map((item, idx) => {
                      const active = activeItem?.id === item.id;
                      return (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => setDragState({ source: 'top-item', itemId: item.id })}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (dragState?.source === 'top-item') {
                              handleReorderTopItem(dragState.itemId, item.id);
                            }
                            setDragState(null);
                          }}
                          className={`flex snap-start shrink-0 items-center gap-1 rounded-lg border p-1 transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveItemId(item.id);
                              setActiveTabId(item.tabs[0]?.id ?? '');
                              setActiveColumnId(item.columns[0]?.id ?? '');
                              openInspector({ kind: 'item', itemId: item.id }, false);
                            }}
                            className="inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs font-semibold text-slate-900 whitespace-nowrap"
                          >
                            <span>{item.label}</span>
                            {item.hasMegaPanel && (
                              <span className="text-[10px] font-normal text-blue-700">· panel</span>
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${item.label} left`}
                            disabled={idx === 0}
                            onClick={() => handleMoveTopItem(item.id, -1)}
                            className="inline-flex h-10 w-9 sm:h-8 sm:w-7 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-25"
                          >
                            <ArrowLeft className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${item.label} right`}
                            disabled={idx === selectedMenu.items.length - 1}
                            onClick={() => handleMoveTopItem(item.id, 1)}
                            className="inline-flex h-10 w-9 sm:h-8 sm:w-7 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-25"
                          >
                            <ArrowRight className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Layout & Column Preset Bar */}
              {activeItem && activeItem.hasMegaPanel && (
                <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      Dropdown Layout for &ldquo;{activeItem.label}&rdquo;
                    </span>
                    <button
                      type="button"
                      onClick={() => openInspector({ kind: 'item', itemId: activeItem.id }, true)}
                      className="text-xs font-medium text-blue-600 hover:underline lg:hidden"
                    >
                      Edit Item Settings
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {MEGA_MENU_LAYOUT_OPTIONS.map((opt) => {
                      const active = activeItem.layout === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleLayoutChange(opt.id)}
                          className={`min-h-[54px] rounded-lg border p-3 text-left transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900">{opt.label}</div>
                          <div className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>

                  {activeItem.layout !== 'compact-flyout' && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                      <span className="mr-1 text-[11px] font-medium text-slate-500">Column Presets:</span>
                      {MEGA_MENU_COLUMN_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyColumnPreset(preset.id)}
                          className="min-h-[34px] rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 whitespace-nowrap"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Mobile/Tablet Adaptive Builder Switcher (< 1024px) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1 lg:hidden">
                {(
                  [
                    ['canvas', 'Canvas'],
                    ['palette', 'Add Item'],
                    ['inspector', 'Inspector'],
                    ['preview', 'Preview'],
                  ] as const
                ).map(([pane, label]) => (
                  <button
                    key={pane}
                    type="button"
                    onClick={() => setMobilePane(pane)}
                    className={`min-h-[44px] rounded-md px-2 text-xs font-semibold whitespace-nowrap ${
                      mobilePane === pane ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Mobile/Tablet Pane View */}
              <div className="lg:hidden">
                {mobilePane === 'canvas' && (
                  <div className="rounded-lg border border-slate-200 bg-white p-4">
                    {renderColumnsCanvas()}
                  </div>
                )}
                {mobilePane === 'palette' && (
                  <div className="rounded-lg border border-slate-200 bg-white p-4">
                    {renderPaletteList()}
                  </div>
                )}
                {mobilePane === 'inspector' && (
                  <div className="rounded-lg border border-slate-200 bg-white p-4">
                    {renderInspectorContent()}
                  </div>
                )}
                {mobilePane === 'preview' && (
                  <MegaMenuPreview
                    menu={selectedMenu}
                    assets={config.assets}
                    globalEnabled={megaMenu.enabled}
                    initialViewport="mobile"
                  />
                )}
              </div>

              {/* Desktop 3-Column Visual Drag-and-Drop Builder (>= 1024px) */}
              <div className="hidden gap-4 lg:grid lg:grid-cols-12 lg:items-start">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 lg:col-span-3">
                  {renderPaletteList()}
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-6">
                  {renderColumnsCanvas()}
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 lg:col-span-3 sticky top-20">
                  {renderInspectorContent()}
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 2: ALL WORDPRESS CONNECTION MODES */}
          {subTab === 'connections' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Menu Name
                    <input
                      type="text"
                      value={selectedMenu.name}
                      onChange={(e) => updateSelectedMenu((m) => ({ ...m, name: e.target.value }))}
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 text-sm text-slate-900"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Menu Slug
                    <input
                      type="text"
                      value={selectedMenu.slug}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''),
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs text-slate-900"
                    />
                  </label>
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <h3 className="text-sm font-semibold text-slate-900">1. Auto-Replace Primary Theme Menu</h3>
                  <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedMenu.connection.autoReplacePrimary}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          connection: { ...m.connection, autoReplacePrimary: e.target.checked },
                        }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    <span>
                      <strong className="block text-slate-900">Automatically take over primary / header / main menu location</strong>
                      Only runs when Mega Menu is enabled globally. Otherwise WordPress keeps your theme&apos;s menu untouched.
                    </span>
                  </label>
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <h3 className="text-sm font-semibold text-slate-900">2. Replace Specific WordPress Theme Location(s)</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {getSuggestedWpLocations().map((loc) => {
                      const checked = selectedMenu.connection.replaceLocations.includes(loc.slug);
                      return (
                        <label
                          key={loc.slug}
                          className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              updateSelectedMenu((m) => ({
                                ...m,
                                connection: {
                                  ...m.connection,
                                  replaceLocations: e.target.checked
                                    ? Array.from(new Set([...m.connection.replaceLocations, loc.slug]))
                                    : m.connection.replaceLocations.filter((x) => x !== loc.slug),
                                },
                              }))
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-600"
                          />
                          <span>{loc.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Custom location slug (e.g. secondary)"
                      value={customLocationInput}
                      onChange={(e) => setCustomLocationInput(e.target.value)}
                      className="min-h-[40px] flex-1 rounded-md border border-slate-200 px-3 font-mono text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const slug = customLocationInput.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
                        if (!slug) return;
                        updateSelectedMenu((m) => ({
                          ...m,
                          connection: {
                            ...m.connection,
                            replaceLocations: Array.from(new Set([...m.connection.replaceLocations, slug])),
                          },
                        }));
                        setCustomLocationInput('');
                      }}
                      className="min-h-[40px] rounded-md border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                    >
                      Add Location
                    </button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <h3 className="text-sm font-semibold text-slate-900">3. Overlay Binding on Existing Theme Links</h3>
                  <label className="block text-xs font-medium text-slate-700">
                    CSS Selector (optional)
                    <input
                      type="text"
                      placeholder="e.g. .site-header .menu-item-products > a"
                      value={selectedMenu.connection.overlayTriggerSelector}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          connection: { ...m.connection, overlayTriggerSelector: e.target.value },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs text-slate-900"
                    />
                    <span className="mt-1 block text-[11px] text-slate-500">
                      Attaches the first mega panel as an accessible overlay dropdown triggered from an existing theme link.
                    </span>
                  </label>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">4. Gutenberg Block &amp; 5. Shortcode</h3>

                  <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedMenu.connection.enableBlock}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          connection: { ...m.connection, enableBlock: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Enable Gutenberg Block (<code className="font-mono">blockcraft/mega-menu</code>)
                  </label>

                  <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedMenu.connection.enableShortcode}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          connection: { ...m.connection, enableShortcode: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Enable Shortcode Embed
                  </label>

                  <div className="rounded-md border border-slate-200 bg-white p-3 space-y-2">
                    <div className="text-[11px] font-medium text-slate-500">Shortcode</div>
                    <div className="flex items-center justify-between gap-2">
                      <code className="truncate font-mono text-xs text-slate-900">
                        [blockcraft_mega_menu id=&quot;{selectedMenu.slug}&quot;]
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            `[blockcraft_mega_menu id="${selectedMenu.slug}"]`,
                            'Mega Menu shortcode'
                          )
                        }
                        className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded border border-slate-200 px-2.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: DISPLAY MODE, DUAL LOGOS, THEME & MOBILE DRAWER */}
          {subTab === 'theme-mobile' && (() => {
            const hb = { ...defaultHeaderBehavior(), ...(selectedMenu.headerBehavior ?? {}) };
            const logos = { ...defaultLogos(), ...(selectedMenu.logos ?? {}) };
            const mode = selectedMenu.displayMode ?? 'horizontal';
            return (
            <div className="space-y-6">
              {/* Display Mode & Header Behavior */}
              <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Navigation Display Mode</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Choose how this menu renders on desktop viewports.</p>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {MEGA_MENU_DISPLAY_MODES.map((opt) => {
                    const active = mode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSelectedMenu((m) => ({ ...m, displayMode: opt.id as MegaMenuDisplayMode }))
                        }
                        className={`min-h-[60px] rounded-lg border p-3 text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900">{opt.label}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Contextual mode options */}
                <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(mode === 'horizontal' || mode === 'one-page') && (
                    <>
                      <label className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={hb.sticky}
                          onChange={(e) => patchHeaderBehavior({ sticky: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        Sticky header on scroll
                      </label>
                      <label className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={hb.transparentOverHero}
                          onChange={(e) => patchHeaderBehavior({ transparentOverHero: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        Transparent over hero banner
                      </label>
                      {(hb.sticky || hb.transparentOverHero) && (
                        <label className="block text-xs font-medium text-slate-700">
                          Sticky Scroll Offset (px)
                          <input
                            type="number"
                            min={0}
                            max={400}
                            value={hb.stickyScrollOffsetPx}
                            onChange={(e) =>
                              patchHeaderBehavior({ stickyScrollOffsetPx: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className="mt-1 min-h-[38px] w-full rounded border border-slate-200 px-2.5 font-mono text-xs tabular-nums"
                          />
                        </label>
                      )}
                      {(hb.sticky || hb.transparentOverHero) && (
                        <label className="block text-xs font-medium text-slate-700">
                          Solidified Sticky Background
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="color"
                              value={hb.stickySolidBg}
                              onChange={(e) => patchHeaderBehavior({ stickySolidBg: e.target.value })}
                              className="h-9 w-9 cursor-pointer rounded border border-slate-200 p-0.5"
                            />
                            <input
                              type="text"
                              value={hb.stickySolidBg}
                              onChange={(e) => patchHeaderBehavior({ stickySolidBg: e.target.value })}
                              className="min-h-[36px] flex-1 rounded border border-slate-200 px-2 font-mono text-[11px]"
                            />
                          </div>
                        </label>
                      )}
                    </>
                  )}
                  {(mode === 'vertical-sidebar' || mode === 'icon-rail') && (
                    <label className="block text-xs font-medium text-slate-700">
                      Sidebar Edge
                      <select
                        value={hb.sidebarPosition}
                        onChange={(e) =>
                          patchHeaderBehavior({ sidebarPosition: e.target.value as 'left' | 'right' })
                        }
                        className="mt-1 min-h-[40px] w-full rounded border border-slate-200 bg-white px-2.5 text-xs"
                      >
                        <option value="left">Left Edge</option>
                        <option value="right">Right Edge</option>
                      </select>
                    </label>
                  )}
                  {mode === 'icon-rail' && (
                    <label className="block text-xs font-medium text-slate-700">
                      Collapsed Rail Width (px)
                      <input
                        type="number"
                        min={52}
                        max={120}
                        value={hb.iconRailWidthPx}
                        onChange={(e) =>
                          patchHeaderBehavior({
                            iconRailWidthPx: Math.max(52, Math.min(120, Number(e.target.value) || 68)),
                          })
                        }
                        className="mt-1 min-h-[40px] w-full rounded border border-slate-200 px-2.5 font-mono text-xs tabular-nums"
                      />
                    </label>
                  )}
                  {mode === 'push-drawer' && (
                    <label className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={hb.drawerPushContent}
                        onChange={(e) => patchHeaderBehavior({ drawerPushContent: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      Push page content aside when opened
                    </label>
                  )}
                  {mode === 'one-page' && (
                    <>
                      <label className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={hb.smoothScroll}
                          onChange={(e) => patchHeaderBehavior({ smoothScroll: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        Smooth anchor scrolling
                      </label>
                      <label className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={hb.scrollSpy}
                          onChange={(e) => patchHeaderBehavior({ scrollSpy: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        Active section scroll-spy
                      </label>
                    </>
                  )}
                </div>
              </div>

              {/* Dual Logos */}
              <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Dual Logos (Default + Sticky / Mobile Alt)</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Automatically swaps to the alt logo when a sticky/transparent header solidifies on scroll or on mobile screens.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="block text-xs font-medium text-slate-700">
                    Default Logo URL
                    <input
                      type="url"
                      placeholder="https://example.com/logo-light.svg"
                      value={logos.defaultUrl}
                      onChange={(e) => patchLogos({ defaultUrl: e.target.value })}
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Alt Sticky / Mobile Logo URL
                    <input
                      type="url"
                      placeholder="https://example.com/logo-dark.svg"
                      value={logos.altLogoUrl}
                      onChange={(e) => patchLogos({ altLogoUrl: e.target.value })}
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Logo Alt Text
                    <input
                      type="text"
                      placeholder={selectedMenu.name}
                      value={logos.altText}
                      onChange={(e) => patchLogos({ altText: e.target.value })}
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 text-xs"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Max Logo Height (px)
                    <input
                      type="number"
                      min={20}
                      max={96}
                      value={logos.maxHeightPx}
                      onChange={(e) =>
                        patchLogos({ maxHeightPx: Math.max(20, Math.min(96, Number(e.target.value) || 36)) })
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs tabular-nums"
                    />
                  </label>
                </div>
              </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Desktop Panel Styling &amp; Motion</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Open Trigger
                    <select
                      value={selectedMenu.theme.trigger}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          theme: { ...m.theme, trigger: e.target.value as 'hover' | 'click' },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="hover">Hover (with click support)</option>
                      <option value="click">Click Only</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Panel Alignment
                    <select
                      value={selectedMenu.theme.alignment}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          theme: { ...m.theme, alignment: e.target.value as 'full' | 'container' | 'anchored' },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="container">Container Centered</option>
                      <option value="full">Full Viewport Width</option>
                      <option value="anchored">Anchored to Item</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Animation
                    <select
                      value={selectedMenu.theme.animation}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          theme: { ...m.theme, animation: e.target.value as 'fade' | 'slide-down' | 'none' },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="slide-down">Slide Down (≤200ms)</option>
                      <option value="fade">Fade Only</option>
                      <option value="none">Instant (None)</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Elevation Shadow
                    <select
                      value={selectedMenu.theme.shadow}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          theme: { ...m.theme, shadow: e.target.value as 'none' | 'subtle' | 'elevated' },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="elevated">Elevated</option>
                      <option value="subtle">Subtle</option>
                      <option value="none">Flat (Border Only)</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Max Width
                    <input
                      type="text"
                      value={selectedMenu.theme.maxWidth}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          theme: { ...m.theme, maxWidth: e.target.value },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Border Radius
                    <input
                      type="text"
                      value={selectedMenu.theme.borderRadius}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          theme: { ...m.theme, borderRadius: e.target.value },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 md:grid-cols-3">
                  {(
                    [
                      ['surfaceColor', 'Surface'],
                      ['textColor', 'Text Ink'],
                      ['mutedColor', 'Muted Ink'],
                      ['accentColor', 'Accent'],
                      ['borderColor', 'Border'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="block text-xs font-medium text-slate-700">
                      {label}
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={selectedMenu.theme[key]}
                          onChange={(e) =>
                            updateSelectedMenu((m) => ({
                              ...m,
                              theme: { ...m.theme, [key]: e.target.value },
                            }))
                          }
                          className="h-9 w-9 cursor-pointer rounded border border-slate-200 p-0.5"
                        />
                        <input
                          type="text"
                          value={selectedMenu.theme[key]}
                          onChange={(e) =>
                            updateSelectedMenu((m) => ({
                              ...m,
                              theme: { ...m.theme, [key]: e.target.value },
                            }))
                          }
                          className="min-h-[36px] min-w-0 flex-1 rounded border border-slate-200 px-2 font-mono text-[11px]"
                        />
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Mobile &amp; Tablet Slide-In Drawer</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Mobile Breakpoint (px)
                    <input
                      type="number"
                      min={480}
                      max={1440}
                      value={megaMenu.mobileBreakpoint}
                      onChange={(e) =>
                        updateMegaMenuConfig((prev) => ({
                          ...prev,
                          mobileBreakpoint: Math.max(480, Math.min(1440, Number(e.target.value) || 1024)),
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs tabular-nums"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Drawer Side
                    <select
                      value={selectedMenu.mobile.drawerSide}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          mobile: { ...m.mobile, drawerSide: e.target.value as 'left' | 'right' },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="right">Slide from Right</option>
                      <option value="left">Slide from Left</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Toggle Button Label
                    <input
                      type="text"
                      value={selectedMenu.mobile.toggleLabel}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          mobile: { ...m.mobile, toggleLabel: e.target.value },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 text-xs"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Drawer Header Title
                    <input
                      type="text"
                      value={selectedMenu.mobile.brandTitle}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          mobile: { ...m.mobile, brandTitle: e.target.value },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 text-xs"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      ['swipeToClose', 'Swipe-to-close gesture'],
                      ['closeOnLinkClick', 'Close drawer on link tap'],
                      ['showBrandHeader', 'Show header title in drawer'],
                      ['stickyDrawerHeader', 'Sticky drawer top bar'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-xs text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMenu.mobile[key]}
                        onChange={(e) =>
                          updateSelectedMenu((m) => ({
                            ...m,
                            mobile: { ...m.mobile, [key]: e.target.checked },
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Sticky Footer CTA Label (optional)
                    <input
                      type="text"
                      placeholder="e.g. Get Quote"
                      value={selectedMenu.mobile.footerCtaLabel}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          mobile: { ...m.mobile, footerCtaLabel: e.target.value },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 text-xs"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Sticky Footer CTA URL
                    <input
                      type="text"
                      value={selectedMenu.mobile.footerCtaUrl}
                      onChange={(e) =>
                        updateSelectedMenu((m) => ({
                          ...m,
                          mobile: { ...m.mobile, footerCtaUrl: e.target.value },
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-slate-200 px-3 font-mono text-xs"
                    />
                  </label>
                </div>
              </div>
            </div>
            </div>
            );
          })()}

          {/* SUB-TAB 4: LIVE MULTI-VIEWPORT PREVIEW */}
          {subTab === 'preview' && (
            <MegaMenuPreview
              menu={selectedMenu}
              assets={config.assets}
              globalEnabled={megaMenu.enabled}
            />
          )}
        </div>
      )}

      {/* Mobile Slide-Up Bottom Sheet Inspector (< 1024px) */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit selected menu element"
          className="fixed inset-0 z-50 flex items-end bg-slate-900/45 backdrop-blur-[1px] lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSheetOpen(false);
          }}
        >
          <div className="flex max-h-[84vh] w-full flex-col rounded-t-3xl border-t border-slate-200 bg-white shadow-2xl">
            <div className="mx-auto my-3 h-1.5 w-10 rounded-full bg-slate-300" />
            <div className="flex items-center justify-between border-b border-slate-200 px-5 pb-3">
              <span className="text-sm font-semibold text-slate-900">Element Settings</span>
              <button
                type="button"
                aria-label="Close inspector sheet"
                onClick={() => setMobileSheetOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{renderInspectorContent()}</div>
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="min-h-[48px] w-full rounded-xl bg-slate-900 text-sm font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Style Presets Picker Modal */}
      {presetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose a Mega Menu style preset"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPresetModalOpen(false);
          }}
        >
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Mega Menu Style Presets</h2>
                <p className="text-xs text-slate-500">Pick a curated layout to clone into a new editable menu.</p>
              </div>
              <button
                type="button"
                aria-label="Close presets picker"
                onClick={() => setPresetModalOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
              {MEGA_MENU_STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleCreateFromPreset(preset.id)}
                  className="flex flex-col rounded-lg border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-400 hover:bg-blue-50/20"
                >
                  <div
                    className="mb-3 flex h-10 items-center justify-between rounded-md border border-slate-200/70 px-3"
                    style={{ backgroundColor: preset.previewBg, color: preset.previewText }}
                  >
                    <span className="text-[11px] font-bold">Brand</span>
                    <span className="flex items-center gap-1.5 text-[10px]">
                      <span>Explore</span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                        style={{ backgroundColor: preset.previewAccent }}
                      >
                        NEW
                      </span>
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{preset.name}</div>
                  <div className="mt-0.5 text-[11px] font-medium text-blue-700">{preset.displayMode} · {preset.inspiration}</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{preset.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
