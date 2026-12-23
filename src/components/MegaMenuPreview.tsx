import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Code,
  Image as ImageIcon,
  Menu,
  Monitor,
  Search,
  ShoppingCart,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import {
  MegaMenuColumn,
  MegaMenuDefinition,
  MegaMenuItem,
  MegaMenuWidget,
  SvgAsset,
} from '../types/plugin';
import { resolveIconSvg } from '../utils/megaMenuHelpers';
import { sanitizeSvg } from '../utils/sanitizeHtml';

interface MegaMenuPreviewProps {
  menu: MegaMenuDefinition;
  assets: SvgAsset[];
  globalEnabled: boolean;
  initialViewport?: 'desktop' | 'tablet' | 'mobile';
}

function isVisibleOn(
  visibility: 'all' | 'desktop' | 'mobile',
  mode: 'desktop' | 'mobile'
): boolean {
  if (visibility === 'all') return true;
  return visibility === mode;
}

export const MegaMenuPreview: React.FC<MegaMenuPreviewProps> = ({
  menu,
  assets,
  globalEnabled,
  initialViewport = 'desktop',
}) => {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>(initialViewport);
  const [openItemId, setOpenItemId] = useState<string | null>(
    menu.items.find((i) => i.hasMegaPanel)?.id ?? null
  );
  const [activeTabId, setActiveTabId] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [pushOpen, setPushOpen] = useState(false);
  const [simScrolled, setSimScrolled] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);
  const [spyActiveId, setSpyActiveId] = useState<string>(menu.items[0]?.id ?? '');
  const [expandedAccordions, setExpandedAccordions] = useState<Record<string, boolean>>({});
  const [swipeDelta, setSwipeDelta] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const isMobileFrame = viewport === 'mobile' || viewport === 'tablet';
  const displayMode = menu.displayMode ?? 'horizontal';
  const hb = menu.headerBehavior;
  const logos = menu.logos;

  const renderBrandLogo = (forceAlt: boolean) => {
    const defaultUrl = logos?.defaultUrl?.trim() ?? '';
    const altUrl = logos?.altLogoUrl?.trim() ?? '';
    const maxH = Math.max(20, Math.min(96, logos?.maxHeightPx ?? 36));
    const chosen = forceAlt ? altUrl || defaultUrl : defaultUrl || altUrl;
    if (!chosen) {
      return <span className="text-sm font-bold tracking-tight">{menu.mobile.brandTitle || menu.name || 'Site Brand'}</span>;
    }
    return (
      <img
        src={chosen}
        alt={logos?.altText || menu.name}
        referrerPolicy="no-referrer"
        style={{ maxHeight: `${maxH}px` }}
        className="w-auto object-contain"
      />
    );
  };

  const renderBadge = (item: MegaMenuItem) => {
    if (!item.badge?.text?.trim()) return null;
    return (
      <span
        className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white"
        style={{ backgroundColor: item.badge.color || menu.theme.accentColor }}
      >
        {item.badge.text}
      </span>
    );
  };

  useEffect(() => {
    const current = menu.items.find((i) => i.id === openItemId);
    if (current && current.layout === 'sidebar-tabs' && current.tabs.length > 0) {
      if (!current.tabs.some((t) => t.id === activeTabId)) {
        setActiveTabId(current.tabs[0].id);
      }
    }
  }, [openItemId, activeTabId, menu.items]);

  const toggleAccordion = (key: string) => {
    setExpandedAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderSvgIcon = (iconId: string, className = 'h-4 w-4') => {
    const svg = resolveIconSvg(iconId, assets);
    if (!svg) return null;
    const safeSvg = sanitizeSvg(svg);
    if (!safeSvg) return null;
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center [&>svg]:h-full [&>svg]:w-full ${className}`}
        dangerouslySetInnerHTML={{ __html: safeSvg }}
      />
    );
  };

  const renderWidget = (w: MegaMenuWidget, mode: 'desktop' | 'mobile') => {
    if (!isVisibleOn(w.visibility, mode)) return null;
    const alignClass =
      w.align === 'center' ? 'text-center items-center' : w.align === 'right' ? 'text-right items-end' : 'text-left items-start';
    const spaceClass =
      w.spacing === 'compact' ? 'py-1' : w.spacing === 'relaxed' ? 'py-3' : 'py-2';

    switch (w.type) {
      case 'heading':
        return (
          <div
            key={w.id}
            className={`${spaceClass} text-[11px] font-semibold tracking-wide text-slate-500 ${
              w.align === 'center' ? 'text-center' : w.align === 'right' ? 'text-right' : 'text-left'
            }`}
          >
            {w.label || 'Heading'}
          </div>
        );

      case 'divider':
        return (
          <hr
            key={w.id}
            className="my-2 border-t"
            style={{ borderColor: menu.theme.borderColor }}
          />
        );

      case 'link':
        return (
          <a
            key={w.id}
            href={w.url || '#'}
            onClick={(e) => {
              e.preventDefault();
              if (mode === 'mobile' && menu.mobile.closeOnLinkClick) setDrawerOpen(false);
            }}
            className={`group flex min-h-[44px] items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-slate-100/80 ${
              w.align === 'center' ? 'justify-center text-center' : ''
            }`}
          >
            {w.iconId && (
              <span
                className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50"
                style={{ color: menu.theme.accentColor }}
              >
                {renderSvgIcon(w.iconId, 'h-3.5 w-3.5')}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span
                className="block text-sm font-medium leading-snug group-hover:underline"
                style={{ color: menu.theme.textColor }}
              >
                {w.label || 'Link'}
              </span>
              {w.description && (
                <span
                  className="mt-0.5 block text-xs leading-relaxed"
                  style={{ color: menu.theme.mutedColor }}
                >
                  {w.description}
                </span>
              )}
            </span>
          </a>
        );

      case 'icon':
        return (
          <a
            key={w.id}
            href={w.url || '#'}
            onClick={(e) => e.preventDefault()}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors hover:bg-slate-100/80 ${
              w.align === 'center' ? 'mx-auto' : ''
            }`}
            style={{ color: menu.theme.textColor }}
          >
            <span style={{ color: menu.theme.accentColor }}>
              {renderSvgIcon(w.iconId || 'builtin-star', 'h-4 w-4')}
            </span>
            <span>{w.label || 'Icon item'}</span>
          </a>
        );

      case 'cta': {
        const variantStyle: React.CSSProperties =
          w.ctaVariant === 'primary'
            ? { backgroundColor: menu.theme.accentColor, color: '#ffffff', borderColor: menu.theme.accentColor }
            : w.ctaVariant === 'secondary'
              ? { backgroundColor: '#f1f5f9', color: menu.theme.textColor, borderColor: menu.theme.borderColor }
              : { backgroundColor: 'transparent', color: menu.theme.accentColor, borderColor: menu.theme.accentColor };
        return (
          <div key={w.id} className={`flex flex-col ${alignClass} ${spaceClass}`}>
            <a
              href={w.url || '#'}
              onClick={(e) => e.preventDefault()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={variantStyle}
            >
              {w.ctaLabel || w.label || 'Learn More'}
            </a>
          </div>
        );
      }

      case 'image':
        return (
          <figure key={w.id} className={`space-y-1.5 ${spaceClass}`}>
            {w.imageUrl ? (
              <img
                src={w.imageUrl}
                alt={w.altText || w.label || 'Menu graphic'}
                referrerPolicy="no-referrer"
                className="aspect-[16/9] w-full rounded-lg border object-cover"
                style={{ borderColor: menu.theme.borderColor }}
              />
            ) : (
              <div
                className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-slate-50 text-xs text-slate-400"
                style={{ borderColor: menu.theme.borderColor }}
              >
                <ImageIcon className="h-5 w-5" />
                <span>{w.altText || 'Image slot (add URL in inspector)'}</span>
              </div>
            )}
            {w.label && (
              <figcaption className="text-xs" style={{ color: menu.theme.mutedColor }}>
                {w.label}
              </figcaption>
            )}
          </figure>
        );

      case 'card':
        return (
          <div
            key={w.id}
            className="flex flex-col gap-2 rounded-lg border bg-slate-50/70 p-3.5"
            style={{ borderColor: menu.theme.borderColor }}
          >
            {w.imageUrl && (
              <img
                src={w.imageUrl}
                alt={w.altText || w.label || 'Card image'}
                referrerPolicy="no-referrer"
                className="aspect-[16/9] w-full rounded-md object-cover"
              />
            )}
            <div className="text-sm font-semibold" style={{ color: menu.theme.textColor }}>
              {w.label || 'Featured Card'}
            </div>
            {w.description && (
              <p className="text-xs leading-relaxed" style={{ color: menu.theme.mutedColor }}>
                {w.description}
              </p>
            )}
            {w.ctaLabel && (
              <a
                href={w.url || '#'}
                onClick={(e) => e.preventDefault()}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: menu.theme.accentColor }}
              >
                <span>{w.ctaLabel}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        );

      case 'search':
        return (
          <div key={w.id} className={`space-y-1.5 ${spaceClass}`}>
            <div className="flex gap-1.5">
              <div className="flex min-h-[40px] flex-1 items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-400">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{w.placeholder || 'Search site…'}</span>
              </div>
              <span
                className="inline-flex min-h-[40px] items-center rounded-md px-3 text-xs font-semibold text-white"
                style={{ backgroundColor: menu.theme.accentColor }}
              >
                {w.ctaLabel || 'Search'}
              </span>
            </div>
            {w.showLiveResults !== false && (
              <div className="text-[10px] text-slate-500">Live REST instant search enabled</div>
            )}
          </div>
        );

      case 'shortcode':
        return (
          <div
            key={w.id}
            className="flex items-center gap-2 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-700"
          >
            <Code className="h-4 w-4 shrink-0 text-slate-500" />
            <code className="truncate font-mono text-[11px]">
              {w.shortcode?.trim() || '[shortcode_placeholder]'}
            </code>
          </div>
        );

      case 'dynamic-posts': {
        const count = Math.max(1, Math.min(4, w.itemCount ?? 3));
        const cols = Math.max(1, Math.min(4, w.gridColumns ?? 1));
        const isCats = w.dynamicSource === 'categories';
        return (
          <div key={w.id} className="space-y-1.5">
            {w.label && (
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {w.label}
              </div>
            )}
            <div
              className="grid gap-2"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: count }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-md border border-slate-200 bg-white/90 p-2"
                >
                  {!isCats && w.showThumb !== false && (
                    <div className="h-8 w-8 shrink-0 rounded bg-slate-200" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-semibold text-slate-900">
                      {isCats ? `Category ${idx + 1}` : `Latest ${w.postType || 'Post'} ${idx + 1}`}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {isCats ? 'Auto count' : w.showExcerpt ? 'Dynamic excerpt preview…' : 'Live WP_Query'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'wc-cart':
        return (
          <div
            key={w.id}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900"
          >
            <ShoppingCart className="h-4 w-4" style={{ color: menu.theme.accentColor }} />
            <span>
              {w.showSubtotal !== false ? '2 items · $98.00' : '2 items'}
            </span>
            <span className="text-[10px] font-normal text-slate-400">(WC only)</span>
          </div>
        );
    }
  };

  const renderColumnsGrid = (columns: MegaMenuColumn[], mode: 'desktop' | 'mobile') => {
    const visibleCols = columns.filter((c) => isVisibleOn(c.visibility, mode));
    if (visibleCols.length === 0) {
      return (
        <div className="p-4 text-center text-xs text-slate-500">
          No visible columns for {mode} view.
        </div>
      );
    }

    if (mode === 'mobile') {
      return (
        <div className="space-y-4">
          {visibleCols.map((col) => (
            <div key={col.id} className="space-y-1">
              {col.title && (
                <div className="px-2.5 text-[11px] font-semibold text-slate-500">{col.title}</div>
              )}
              <div className="space-y-0.5">{col.widgets.map((w) => renderWidget(w, 'mobile'))}</div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-12 gap-4">
        {visibleCols.map((col) => (
          <div
            key={col.id}
            style={{ gridColumn: `span ${Math.max(1, Math.min(12, col.span || 4))} / span ${Math.max(1, Math.min(12, col.span || 4))}` }}
            className="min-w-0 space-y-1"
          >
            {col.title && (
              <div className="px-2.5 pb-1 text-xs font-semibold text-slate-500">{col.title}</div>
            )}
            {col.widgets.length === 0 ? (
              <div className="rounded border border-dashed border-slate-200 px-3 py-4 text-center text-[11px] text-slate-400">
                Empty column
              </div>
            ) : (
              col.widgets.map((w) => renderWidget(w, 'desktop'))
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderDesktopPanel = (item: MegaMenuItem) => {
    const shadowClass =
      menu.theme.shadow === 'none'
        ? ''
        : menu.theme.shadow === 'subtle'
          ? 'shadow-sm'
          : 'shadow-xl';

    const widthStyle =
      item.layout === 'compact-flyout'
        ? 'min(340px, 100%)'
        : menu.theme.alignment === 'full'
          ? '100%'
          : item.panelWidth || menu.theme.maxWidth || '960px';

    const bgUrl = item.panelBackground?.imageUrl?.trim() ?? '';
    const scrimColor = item.panelBackground?.scrimColor ?? '#ffffff';
    const scrimOp = Math.max(0, Math.min(1, (item.panelBackground?.scrimOpacity ?? 85) / 100));

    return (
      <div
        role="region"
        aria-label={`${item.label} submenu`}
        className={`relative z-20 mx-auto mt-2 overflow-hidden border p-5 transition-all ${shadowClass}`}
        style={{
          maxWidth: widthStyle,
          backgroundColor: menu.theme.surfaceColor,
          borderColor: menu.theme.borderColor,
          borderRadius: menu.theme.borderRadius,
          color: menu.theme.textColor,
          backgroundImage: bgUrl ? `url("${bgUrl}")` : undefined,
          backgroundSize: bgUrl ? 'cover' : undefined,
          backgroundPosition: bgUrl ? 'center' : undefined,
        }}
      >
        {bgUrl && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: scrimColor, opacity: scrimOp }}
          />
        )}
        <div className="relative z-10">
        {item.layout === 'compact-flyout' && (
          <div className="space-y-1">
            {item.columns.flatMap((c) => c.widgets).map((w) => renderWidget(w, 'desktop'))}
          </div>
        )}

        {item.layout === 'multi-column' && renderColumnsGrid(item.columns, 'desktop')}

        {item.layout === 'featured-split' && (
          <div className="grid grid-cols-12 gap-5 items-start">
            <div className={item.featuredCard.enabled ? 'col-span-8' : 'col-span-12'}>
              {renderColumnsGrid(item.columns, 'desktop')}
            </div>
            {item.featuredCard.enabled && (
              <div
                className="col-span-4 flex flex-col gap-2.5 rounded-lg border bg-slate-50 p-4"
                style={{ borderColor: menu.theme.borderColor }}
              >
                {item.featuredCard.imageUrl ? (
                  <img
                    src={item.featuredCard.imageUrl}
                    alt={item.featuredCard.altText || item.featuredCard.title}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/9] w-full rounded-md object-cover"
                  />
                ) : null}
                {item.featuredCard.eyebrow && (
                  <div className="text-[11px] font-semibold" style={{ color: menu.theme.accentColor }}>
                    {item.featuredCard.eyebrow}
                  </div>
                )}
                <div className="text-sm font-bold" style={{ color: menu.theme.textColor }}>
                  {item.featuredCard.title}
                </div>
                {item.featuredCard.description && (
                  <p className="text-xs leading-relaxed" style={{ color: menu.theme.mutedColor }}>
                    {item.featuredCard.description}
                  </p>
                )}
                {item.featuredCard.ctaLabel && (
                  <a
                    href={item.featuredCard.ctaUrl || '#'}
                    onClick={(e) => e.preventDefault()}
                    className="mt-1 inline-flex min-h-[40px] items-center justify-center rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
                    style={{ backgroundColor: menu.theme.accentColor }}
                  >
                    {item.featuredCard.ctaLabel}
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {item.layout === 'sidebar-tabs' && (
          <div className="grid grid-cols-12 gap-5">
            <div
              role="tablist"
              aria-label={`${item.label} categories`}
              className="col-span-4 space-y-1 border-r pr-4"
              style={{ borderColor: menu.theme.borderColor }}
            >
              {item.tabs.map((tab) => {
                const isActive = tab.id === activeTabId || (!activeTabId && tab.id === item.tabs[0]?.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveTabId(tab.id)}
                    onClick={() => setActiveTabId(tab.id)}
                    className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${
                      isActive ? 'bg-slate-100 font-semibold' : 'hover:bg-slate-50'
                    }`}
                  >
                    {tab.iconId && (
                      <span
                        className="mt-0.5 shrink-0"
                        style={{ color: isActive ? menu.theme.accentColor : menu.theme.mutedColor }}
                      >
                        {renderSvgIcon(tab.iconId, 'h-4 w-4')}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs" style={{ color: menu.theme.textColor }}>
                        {tab.label}
                      </span>
                      {tab.description && (
                        <span className="mt-0.5 block truncate text-[11px] font-normal" style={{ color: menu.theme.mutedColor }}>
                          {tab.description}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="col-span-8">
              {(() => {
                const currentTab =
                  item.tabs.find((t) => t.id === activeTabId) ?? item.tabs[0];
                if (!currentTab) {
                  return <div className="p-4 text-xs text-slate-500">Add a sidebar tab to preview content.</div>;
                }
                return renderColumnsGrid(currentTab.columns, 'desktop');
              })()}
            </div>
          </div>
        )}
        </div>
      </div>
    );
  };

  const activeDesktopItem = menu.items.find((i) => i.id === openItemId && i.hasMegaPanel && isVisibleOn(i.visibility, 'desktop'));

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!menu.mobile.swipeToClose) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!menu.mobile.swipeToClose || touchStartX.current === null) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    if (menu.mobile.drawerSide === 'right' && dx > 0) setSwipeDelta(dx);
    if (menu.mobile.drawerSide === 'left' && dx < 0) setSwipeDelta(dx);
  };

  const handleTouchEnd = () => {
    if (Math.abs(swipeDelta) > 64) {
      setDrawerOpen(false);
    }
    setSwipeDelta(0);
    touchStartX.current = null;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          Interactive preview ·{' '}
          <span className={globalEnabled ? 'font-medium text-emerald-700' : 'font-medium text-slate-700'}>
            {globalEnabled ? 'Live on WordPress when exported' : 'Draft preview (module currently OFF — theme nav used)'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(hb?.sticky || hb?.transparentOverHero) && !isMobileFrame && (
            <button
              type="button"
              onClick={() => setSimScrolled((s) => !s)}
              className={`min-h-[36px] rounded-md border px-2.5 text-xs font-medium whitespace-nowrap ${
                simScrolled
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {simScrolled ? 'Scrolled State: ON' : 'Simulate Scrolled'}
            </button>
          )}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['desktop', 'Desktop', Monitor],
                ['tablet', 'Tablet 768px', Tablet],
                ['mobile', 'Mobile 375px', Smartphone],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setViewport(id);
                  setDrawerOpen(false);
                }}
                className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  viewport === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Simulated Site Frame */}
      <div
        className="mx-auto overflow-x-auto rounded-xl border border-slate-200 bg-slate-100/80 transition-all"
        style={{
          maxWidth: viewport === 'mobile' ? '390px' : viewport === 'tablet' ? '768px' : '100%',
        }}
      >
        <div className="min-h-[380px] p-3 sm:p-4">
          {!isMobileFrame ? (
            /* DESKTOP MODE PREVIEW */
            displayMode === 'vertical-sidebar' || displayMode === 'icon-rail' ? (
              <div className={`relative flex min-h-[348px] overflow-hidden rounded-lg border border-slate-200 bg-white ${hb?.sidebarPosition === 'right' ? 'flex-row-reverse' : 'flex-row'}`}>
                <aside
                  onMouseEnter={() => displayMode === 'icon-rail' && setRailExpanded(true)}
                  onMouseLeave={() => displayMode === 'icon-rail' && setRailExpanded(false)}
                  className="flex shrink-0 flex-col gap-2 border-slate-200 p-3 transition-all"
                  style={{
                    width:
                      displayMode === 'icon-rail'
                        ? railExpanded
                          ? '220px'
                          : `${hb?.iconRailWidthPx ?? 68}px`
                        : '220px',
                    backgroundColor: menu.theme.surfaceColor,
                    color: menu.theme.textColor,
                    borderRightWidth: hb?.sidebarPosition === 'right' ? 0 : 1,
                    borderLeftWidth: hb?.sidebarPosition === 'right' ? 1 : 0,
                    borderColor: menu.theme.borderColor,
                  }}
                >
                  <div className="px-1 py-2">{renderBrandLogo(false)}</div>
                  <nav className="space-y-1">
                    {menu.items
                      .filter((i) => isVisibleOn(i.visibility, 'desktop'))
                      .map((item) => {
                        const collapsed = displayMode === 'icon-rail' && !railExpanded;
                        const active = openItemId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => item.hasMegaPanel && setOpenItemId(active ? null : item.id)}
                            className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-medium hover:bg-slate-100/70"
                            style={{ color: active ? menu.theme.accentColor : menu.theme.textColor }}
                          >
                            {renderSvgIcon(item.iconId || 'builtin-layers', 'h-4 w-4 shrink-0')}
                            {!collapsed && (
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-1.5 truncate">
                                  {item.label}
                                  {renderBadge(item)}
                                </span>
                                {item.subtitle && (
                                  <span className="block truncate text-[10px] font-normal" style={{ color: menu.theme.mutedColor }}>
                                    {item.subtitle}
                                  </span>
                                )}
                              </span>
                            )}
                          </button>
                        );
                      })}
                  </nav>
                </aside>
                <div className="flex-1 bg-slate-50 p-4">
                  <div className="mb-2 text-[11px] font-medium text-slate-500">
                    {displayMode === 'icon-rail'
                      ? 'Hover the rail to expand labels, subtext & badges.'
                      : 'Static vertical sidebar pinned to page edge.'}
                  </div>
                  {activeDesktopItem && renderDesktopPanel(activeDesktopItem)}
                </div>
              </div>
            ) : displayMode === 'fullscreen' || displayMode === 'push-drawer' ? (
              <div className="relative min-h-[348px] overflow-hidden rounded-lg border border-slate-200 bg-white">
                <div
                  className="flex h-16 items-center justify-between border-b px-5"
                  style={{ borderColor: menu.theme.borderColor, backgroundColor: menu.theme.surfaceColor, color: menu.theme.textColor }}
                >
                  {renderBrandLogo(false)}
                  <button
                    type="button"
                    onClick={() =>
                      displayMode === 'fullscreen' ? setFullscreenOpen(true) : setPushOpen((p) => !p)
                    }
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 px-3.5 text-xs font-semibold"
                  >
                    <Menu className="h-4 w-4" />
                    <span>{menu.mobile.toggleLabel || 'Menu'}</span>
                  </button>
                </div>
                <div
                  className="p-8 text-center text-xs text-slate-500 transition-transform"
                  style={{
                    transform:
                      displayMode === 'push-drawer' && pushOpen && hb?.drawerPushContent
                        ? menu.mobile.drawerSide === 'left'
                          ? 'translateX(260px)'
                          : 'translateX(-260px)'
                        : 'none',
                  }}
                >
                  <p className="font-semibold text-slate-800">
                    {displayMode === 'fullscreen' ? 'Fullscreen Overlay Mode' : 'Desktop Push Drawer Mode'}
                  </p>
                  <p className="mt-1">
                    Click <strong>{menu.mobile.toggleLabel || 'Menu'}</strong> to preview the {displayMode === 'fullscreen' ? 'full-viewport overlay' : hb?.drawerPushContent ? 'page-pushing drawer' : 'slide-in drawer'}.
                  </p>
                </div>

                {displayMode === 'fullscreen' && fullscreenOpen && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    className="absolute inset-0 z-30 flex flex-col p-6 overflow-y-auto"
                    style={{ backgroundColor: menu.theme.surfaceColor, color: menu.theme.textColor }}
                  >
                    <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: menu.theme.borderColor }}>
                      {renderBrandLogo(false)}
                      <button
                        type="button"
                        onClick={() => setFullscreenOpen(false)}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="my-auto space-y-2 py-4">
                      {menu.items.map((item) => (
                        <div key={item.id} className="border-b border-slate-200/30 pb-2">
                          <div className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <span>{item.label}</span>
                            {renderBadge(item)}
                          </div>
                          {item.subtitle && (
                            <div className="text-xs" style={{ color: menu.theme.mutedColor }}>
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {displayMode === 'push-drawer' && pushOpen && (
                  <div
                    className={`absolute inset-y-0 z-30 flex w-[260px] flex-col border bg-white p-4 shadow-xl ${
                      menu.mobile.drawerSide === 'left' ? 'left-0' : 'right-0'
                    }`}
                    style={{
                      backgroundColor: menu.theme.surfaceColor,
                      color: menu.theme.textColor,
                      borderColor: menu.theme.borderColor,
                    }}
                  >
                    <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: menu.theme.borderColor }}>
                      <span className="text-sm font-bold">{menu.mobile.brandTitle || menu.name}</span>
                      <button
                        type="button"
                        aria-label="Close drawer preview"
                        onClick={() => setPushOpen(false)}
                        className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded hover:bg-slate-100/40"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 space-y-2">
                      {menu.items.map((item) => (
                        <div key={item.id} className="rounded-md px-2 py-1.5 text-sm font-medium hover:bg-slate-100/30">
                          <div className="flex items-center gap-2">
                            <span>{item.label}</span>
                            {renderBadge(item)}
                          </div>
                          {item.subtitle && (
                            <div className="text-[11px] font-normal" style={{ color: menu.theme.mutedColor }}>
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* HORIZONTAL / ONE-PAGE HEADER + LIVE PANEL */
              <div
                className={hb?.transparentOverHero && !simScrolled ? 'rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 p-3' : ''}
                onMouseLeave={() => menu.theme.trigger === 'hover' && setOpenItemId(null)}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-4 rounded-lg border px-5 py-3 transition-colors"
                  style={{
                    backgroundColor:
                      hb?.transparentOverHero && !simScrolled
                        ? 'transparent'
                        : simScrolled && hb?.stickySolidBg
                          ? hb.stickySolidBg
                          : menu.theme.surfaceColor,
                    borderColor: hb?.transparentOverHero && !simScrolled ? 'rgba(255,255,255,0.18)' : menu.theme.borderColor,
                    color: menu.theme.textColor,
                  }}
                >
                  {renderBrandLogo(simScrolled)}
                  <nav
                    aria-label={`${menu.name} preview`}
                    className="flex flex-wrap items-center"
                    style={{ gap: menu.theme.itemGap || '24px' }}
                  >
                    {menu.items
                      .filter((item) => isVisibleOn(item.visibility, 'desktop'))
                      .map((item) => {
                        const isOpen = openItemId === item.id;
                        const isSpyActive = displayMode === 'one-page' && hb?.scrollSpy && spyActiveId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-expanded={item.hasMegaPanel ? isOpen : undefined}
                            onMouseEnter={() => {
                              if (menu.theme.trigger === 'hover' && item.hasMegaPanel) {
                                setOpenItemId(item.id);
                              }
                            }}
                            onClick={() => {
                              if (displayMode === 'one-page') setSpyActiveId(item.id);
                              if (item.hasMegaPanel) {
                                setOpenItemId(isOpen ? null : item.id);
                              }
                            }}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors whitespace-nowrap"
                            style={{
                              color: isOpen || isSpyActive ? menu.theme.accentColor : menu.theme.textColor,
                            }}
                          >
                            {item.iconId && renderSvgIcon(item.iconId, 'h-4 w-4')}
                            <span className="flex flex-col items-start leading-tight">
                              <span className="flex items-center gap-1.5">
                                <span>{item.label}</span>
                                {renderBadge(item)}
                              </span>
                              {item.subtitle && (
                                <span className="text-[10px] font-normal" style={{ color: menu.theme.mutedColor }}>
                                  {item.subtitle}
                                </span>
                              )}
                            </span>
                            {item.hasMegaPanel && (
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                              />
                            )}
                          </button>
                        );
                      })}
                  </nav>
                  <div className="text-xs opacity-60">
                    {displayMode === 'one-page'
                      ? 'Smooth scroll-spy'
                      : menu.theme.trigger === 'hover'
                        ? 'Hover or click'
                        : 'Click to open'}
                  </div>
                </div>

                {activeDesktopItem ? (
                  renderDesktopPanel(activeDesktopItem)
                ) : (
                  <div className={`mt-10 text-center text-xs ${hb?.transparentOverHero && !simScrolled ? 'text-slate-300' : 'text-slate-500'}`}>
                    {hb?.transparentOverHero && !simScrolled
                      ? 'Transparent header over hero banner — toggle "Simulate Scrolled" above to verify solid background & alt logo swap.'
                      : 'Hover or click a navigation item above to test its mega menu panel.'}
                  </div>
                )}
              </div>
            )
          ) : (
            /* MOBILE / TABLET HEADER + SLIDE-IN ACCORDION DRAWER */
            <div className="relative min-h-[348px] overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div
                className="flex h-14 items-center justify-between border-b px-4"
                style={{ borderColor: menu.theme.borderColor, backgroundColor: menu.theme.surfaceColor, color: menu.theme.textColor }}
              >
                {renderBrandLogo(true)}
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 px-3 text-xs font-semibold text-slate-900"
                >
                  <Menu className="h-4 w-4" />
                  {menu.mobile.toggleLabel && <span>{menu.mobile.toggleLabel}</span>}
                </button>
              </div>

              <div className="p-5 text-center text-xs text-slate-500 space-y-2">
                <p>Tap <strong>{menu.mobile.toggleLabel || 'Menu'}</strong> above to open the slide-in accordion drawer.</p>
                <p className="text-[11px] text-slate-400">
                  Side: {menu.mobile.drawerSide} · {menu.items.length} top items · Swipe to close: {menu.mobile.swipeToClose ? 'On' : 'Off'}
                </p>
              </div>

              {drawerOpen && (
                <div
                  className={`absolute inset-0 z-30 flex bg-slate-900/45 ${
                    menu.mobile.drawerSide === 'right' ? 'justify-end' : 'justify-start'
                  }`}
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setDrawerOpen(false);
                  }}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${menu.name} mobile drawer`}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="flex h-full w-[86%] max-w-[330px] flex-col bg-white shadow-xl transition-transform"
                    style={{
                      transform: swipeDelta ? `translateX(${swipeDelta}px)` : 'translateX(0)',
                      backgroundColor: menu.theme.surfaceColor,
                    }}
                  >
                    <div
                      className="flex min-h-[56px] items-center justify-between border-b px-4"
                      style={{ borderColor: menu.theme.borderColor }}
                    >
                      <span className="text-sm font-bold" style={{ color: menu.theme.textColor }}>
                        {menu.mobile.showBrandHeader ? menu.mobile.brandTitle || menu.name : 'Menu'}
                      </span>
                      <button
                        type="button"
                        aria-label="Close mobile menu"
                        onClick={() => setDrawerOpen(false)}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="flex-1 divide-y overflow-y-auto px-2 py-2" style={{ borderColor: menu.theme.borderColor }}>
                      {menu.items
                        .filter((item) => isVisibleOn(item.visibility, 'mobile'))
                        .map((item) => {
                          const expanded = Boolean(expandedAccordions[item.id]);
                          return (
                            <div key={item.id} className="py-1">
                              {item.hasMegaPanel ? (
                                <>
                                  <button
                                    type="button"
                                    aria-expanded={expanded}
                                    onClick={() => toggleAccordion(item.id)}
                                    className="flex min-h-[48px] w-full items-center justify-between rounded-lg px-3 text-left text-sm font-semibold hover:bg-slate-50"
                                    style={{ color: menu.theme.textColor }}
                                  >
                                    <span className="flex items-center gap-2">
                                      {item.iconId && renderSvgIcon(item.iconId, 'h-4 w-4')}
                                      <span>{item.label}</span>
                                    </span>
                                    <ChevronDown
                                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                                        expanded ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </button>
                                  {expanded && (
                                    <div className="space-y-3 px-2 pb-3 pt-1">
                                      {item.layout === 'sidebar-tabs' ? (
                                        <div className="space-y-2">
                                          {item.tabs.map((tab) => {
                                            const tabKey = `${item.id}:${tab.id}`;
                                            const tabOpen = Boolean(expandedAccordions[tabKey]);
                                            return (
                                              <div
                                                key={tab.id}
                                                className="rounded-lg border"
                                                style={{ borderColor: menu.theme.borderColor }}
                                              >
                                                <button
                                                  type="button"
                                                  aria-expanded={tabOpen}
                                                  onClick={() => toggleAccordion(tabKey)}
                                                  className="flex min-h-[44px] w-full items-center justify-between px-3 text-left text-xs font-semibold"
                                                  style={{ color: menu.theme.textColor }}
                                                >
                                                  <span>{tab.label}</span>
                                                  <ChevronDown
                                                    className={`h-3.5 w-3.5 transition-transform ${tabOpen ? 'rotate-180' : ''}`}
                                                  />
                                                </button>
                                                {tabOpen && (
                                                  <div className="border-t px-2 py-2" style={{ borderColor: menu.theme.borderColor }}>
                                                    {renderColumnsGrid(tab.columns, 'mobile')}
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      ) : (
                                        <>
                                          {renderColumnsGrid(item.columns, 'mobile')}
                                          {item.layout === 'featured-split' && item.featuredCard.enabled && (
                                            <div
                                              className="rounded-lg border bg-slate-50 p-3 space-y-1.5"
                                              style={{ borderColor: menu.theme.borderColor }}
                                            >
                                              <div className="text-xs font-bold" style={{ color: menu.theme.textColor }}>
                                                {item.featuredCard.title}
                                              </div>
                                              {item.featuredCard.description && (
                                                <p className="text-xs text-slate-600">{item.featuredCard.description}</p>
                                              )}
                                              {item.featuredCard.ctaLabel && (
                                                <a
                                                  href={item.featuredCard.ctaUrl || '#'}
                                                  onClick={(e) => e.preventDefault()}
                                                  className="inline-flex min-h-[40px] items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold text-white"
                                                  style={{ backgroundColor: menu.theme.accentColor }}
                                                >
                                                  {item.featuredCard.ctaLabel}
                                                </a>
                                              )}
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <a
                                  href={item.url || '#'}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    if (menu.mobile.closeOnLinkClick) setDrawerOpen(false);
                                  }}
                                  className="flex min-h-[48px] items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-slate-50"
                                  style={{ color: menu.theme.textColor }}
                                >
                                  {item.iconId && renderSvgIcon(item.iconId, 'h-4 w-4')}
                                  <span>{item.label}</span>
                                </a>
                              )}
                            </div>
                          );
                        })}
                    </div>

                    {menu.mobile.footerCtaLabel && (
                      <div className="border-t p-3" style={{ borderColor: menu.theme.borderColor }}>
                        <a
                          href={menu.mobile.footerCtaUrl || '#'}
                          onClick={(e) => e.preventDefault()}
                          className="flex min-h-[46px] w-full items-center justify-center rounded-lg text-sm font-semibold text-white"
                          style={{ backgroundColor: menu.theme.accentColor }}
                        >
                          {menu.mobile.footerCtaLabel}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
