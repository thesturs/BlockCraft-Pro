/**
 * BlockCraft Pro v2.2.0 — Native Visual Gutenberg Canvas Runtime Generator
 *
 * Emits pure ES5-safe WordPress Block API v3 React components (wp.element.createElement)
 * for all 48 native visual blocks (3 InnerBlocks containers + 45 instant visual blocks),
 * complete with:
 *  - Direct on-canvas RichText typing and inline add/remove item editing
 *  - Native Gutenberg BlockControls toolbars (Alignment, HTML Tag, Link Popover, Replace/Add Media)
 *  - Native WordPress MediaPlaceholder & MediaUpload pickers
 *  - Interactive on-canvas panels (Tabs, Accordion, FAQ, Carousel, Toggle, Flip Box, Image Accordion,
 *    Hotspots, Image Comparison slider, Star Rating, Editable Data Table, Live SVG Charts & Gauges)
 *  - Full useBlockProps / useInnerBlocksProps reflection of WordPress native Styles tab
 */

export function generateNativeCanvasRuntimeJs(): string {
  return `
  // ---------------------------------------------------------------------------
  // Native Gutenberg Visual Helpers (Toolbars, MediaPlaceholder, Inline Rows)
  // ---------------------------------------------------------------------------
  var useInnerBlocksProps = wp.blockEditor.useInnerBlocksProps || null;
  var AlignmentControl = wp.blockEditor.AlignmentControl || wp.blockEditor.AlignmentToolbar || null;
  var MediaPlaceholder = wp.blockEditor.MediaPlaceholder || null;
  var Popover = wp.components.Popover || null;
  var Placeholder = wp.components.Placeholder || null;
  var ToolbarDropdownMenu = wp.components.ToolbarDropdownMenu || null;

  var __bcCurrentClientId = '';

  function bcWrapClass(base, a, explicitClientId) {
    var parts = [base];
    var cid = explicitClientId || __bcCurrentClientId || '';
    if (cid && typeof bcEbScopeClass === 'function') parts.push(bcEbScopeClass(cid));
    var preset = (a && a.ebPreset) ? String(a.ebPreset) : 'clean';
    if (preset) parts.push('bc-preset-' + preset);
    if (a && a.globalStyle) parts.push(a.globalStyle);
    if (a && a.textAlign) parts.push('has-text-align-' + a.textAlign);
    if (a && a.ebStyle && a.ebStyle.alignDesktop) parts.push('bc-align-' + a.ebStyle.alignDesktop);
    if (a && a.ebStyle && (a.ebStyle.breakoutMode === 'smart' || a.ebStyle.breakoutMode === 'force')) {
      parts.push('bc-bo-' + a.ebStyle.breakoutMode);
      parts.push('bc-bo-inner-' + (a.ebStyle.breakoutInnerMode === 'full' ? 'full' : 'boxed'));
    }
    if (a && typeof bcEbIsHiddenForDevice === 'function' && bcEbIsHiddenForDevice(a.ebStyle)) {
      parts.push('bc-eb-is-dimmed');
    }
    return parts.join(' ').trim();
  }

  function accentStyle(a, extra) {
    var st = Object.assign({}, extra || {});
    if (a && a.accentColor) st['--bc-accent'] = a.accentColor;
    if (a && a.ebStyle && (a.ebStyle.breakoutMode === 'smart' || a.ebStyle.breakoutMode === 'force')) {
      var boMax = parseInt(a.ebStyle.breakoutMaxWidth, 10) || 1200;
      st['--bc-bo-inner-max'] = Math.max(320, Math.min(2400, boMax)) + 'px';
    }
    return st;
  }

  function bcSplitLines(raw) {
    var txt = String(raw || '');
    if (!txt.trim()) return [];
    return txt.split(new RegExp('\\\\r?\\\\n')).filter(function (l) { return l.trim() !== ''; });
  }

  function bcParseRows(raw, fallbackRaw, minCols) {
    var lines = bcSplitLines(raw);
    if (lines.length === 0 && fallbackRaw) lines = bcSplitLines(fallbackRaw);
    return lines.map(function (line) {
      var cols = line.split('|').map(function (c) { return c.trim(); });
      while (minCols && cols.length < minCols) cols.push('');
      return cols;
    });
  }

  function bcSerializeRows(rows) {
    return rows.map(function (cols) {
      return cols.map(function (c) { return String(c === undefined || c === null ? '' : c).replace(new RegExp('\\\\r?\\\\n', 'g'), ' '); }).join('|');
    }).join('\\n');
  }

  function bcUpdateRowCell(raw, fallbackRaw, minCols, rowIdx, colIdx, value) {
    var rows = bcParseRows(raw, fallbackRaw, minCols);
    if (!rows[rowIdx]) return raw;
    rows[rowIdx][colIdx] = value;
    return bcSerializeRows(rows);
  }

  function bcAddRow(raw, fallbackRaw, minCols, newRow) {
    var rows = bcParseRows(raw, fallbackRaw, minCols);
    rows.push(newRow.slice());
    return bcSerializeRows(rows);
  }

  function bcRemoveRow(raw, fallbackRaw, minCols, rowIdx) {
    var rows = bcParseRows(raw, fallbackRaw, minCols);
    if (rows.length <= 1) return bcSerializeRows(rows);
    rows.splice(rowIdx, 1);
    return bcSerializeRows(rows);
  }

  function BcAlignToolbar(props) {
    var val = props.value || '';
    var onChange = props.onChange;
    if (AlignmentControl) {
      return el(AlignmentControl, {
        value: val,
        onChange: function (next) { onChange(next || ''); },
      });
    }
    if (!ToolbarGroup || !ToolbarButton) return null;
    return el(ToolbarGroup, null,
      ['left', 'center', 'right'].map(function (dir) {
        return el(ToolbarButton, {
          key: dir,
          icon: 'editor-align' + dir,
          label: 'Align ' + dir,
          isPressed: val === dir,
          onClick: function () { onChange(val === dir ? '' : dir); },
        });
      })
    );
  }

  function BcLinkToolbarButton(props) {
    var _open = useState(false);
    var isOpen = _open[0];
    var setOpen = _open[1];
    var url = props.url || '';
    var label = props.label || 'Edit Link';
    if (!ToolbarButton) return null;
    return el(Fragment, null,
      el(ToolbarButton, {
        icon: 'admin-links',
        label: label,
        isPressed: Boolean(url && url !== '#'),
        onClick: function () { setOpen(!isOpen); },
      }),
      isOpen && Popover && el(Popover, {
        position: 'bottom center',
        onClose: function () { setOpen(false); },
        focusOnMount: 'firstElement',
      },
        el('div', { className: 'bc-ed-link-pop' },
          el(TextControl, {
            label: label,
            value: url,
            placeholder: props.placeholder || 'https://example.com',
            onChange: function (v) { props.onChange(v); },
          }),
          el('div', { className: 'bc-ed-link-pop__acts' },
            el(Button, {
              variant: 'primary',
              size: 'small',
              onClick: function () { setOpen(false); },
            }, 'Done'),
            url && el(Button, {
              variant: 'tertiary',
              size: 'small',
              isDestructive: true,
              onClick: function () { props.onChange(''); setOpen(false); },
            }, 'Clear')
          )
        )
      )
    );
  }

  function BcMediaToolbarButton(props) {
    if (!MediaUpload || !ToolbarButton) return null;
    return el(MediaUploadCheck || Fragment, null,
      el(MediaUpload, {
        onSelect: props.onSelect,
        allowedTypes: props.allowedTypes || ['image'],
        multiple: Boolean(props.multiple),
        render: function (obj) {
          return el(ToolbarButton, {
            icon: props.icon || 'format-image',
            label: props.label || 'Replace Image',
            onClick: obj.open,
          }, props.text || props.label || 'Replace');
        },
      })
    );
  }

  function BcNativeMediaPlaceholder(props) {
    var _url = useState('');
    var draftUrl = _url[0];
    var setDraftUrl = _url[1];
    if (MediaPlaceholder) {
      return el(MediaPlaceholder, {
        icon: props.icon || 'format-image',
        labels: {
          title: props.title || 'Media',
          instructions: props.instructions || 'Upload an image, choose one from your Media Library, or insert from a URL.',
        },
        accept: props.accept || 'image/*',
        allowedTypes: props.allowedTypes || ['image'],
        multiple: Boolean(props.multiple),
        onSelect: props.onSelect,
        onSelectURL: props.onSelectURL,
      });
    }
    return el(Placeholder || 'div', {
      icon: props.icon || 'format-image',
      label: props.title || 'Media',
      instructions: props.instructions || 'Select an image from the Media Library or enter a URL.',
    },
      el('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
        MediaUpload && el(MediaUpload, {
          onSelect: props.onSelect,
          allowedTypes: props.allowedTypes || ['image'],
          multiple: Boolean(props.multiple),
          render: function (obj) {
            return el(Button, { variant: 'primary', onClick: obj.open }, 'Media Library');
          },
        }),
        props.onSelectURL && el('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } },
          el(TextControl, {
            value: draftUrl,
            placeholder: 'https://...',
            onChange: setDraftUrl,
            __nextHasNoMarginBottom: true,
          }),
          el(Button, {
            variant: 'secondary',
            onClick: function () { if (draftUrl.trim()) { props.onSelectURL(draftUrl.trim()); setDraftUrl(''); } },
          }, 'Insert URL')
        )
      )
    );
  }

  function bcInlineAddBtn(label, onClick) {
    return el('button', {
      type: 'button',
      className: 'bc-ed-inline-add',
      onClick: function (e) { e.stopPropagation(); onClick(); },
    }, '+ ' + label);
  }

  function bcInlineRemoveBtn(onClick, title) {
    return el('button', {
      type: 'button',
      className: 'bc-ed-inline-rm',
      title: title || 'Remove item',
      'aria-label': title || 'Remove item',
      onClick: function (e) { e.stopPropagation(); onClick(); },
    }, '×');
  }

  function bcComputeCountdown(targetStr) {
    var t = Date.parse(targetStr || '');
    if (isNaN(t)) return { expired: false, d: '14', h: '06', m: '30', s: '00' };
    var diff = Math.floor((t - Date.now()) / 1000);
    if (diff <= 0) return { expired: true, d: '00', h: '00', m: '00', s: '00' };
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    var d = Math.floor(diff / 86400);
    var h = Math.floor((diff % 86400) / 3600);
    var m = Math.floor((diff % 3600) / 60);
    var s = diff % 60;
    return { expired: false, d: pad(d), h: pad(h), m: pad(m), s: pad(s) };
  }

  // ---------------------------------------------------------------------------
  // Native Visual Block Renderers (58 Blocks: 5 InnerBlocks + 53 Direct Canvas)
  // ---------------------------------------------------------------------------
  function renderNativeVisualBlock(def, props) {
    __bcCurrentClientId = props.clientId || '';
    var s = def.shortSlug;
    var a = props.attributes;
    var set = props.setAttributes;
    var isSelected = Boolean(props.isSelected);

    // Local transient editor UI state (shared hook slots, unconditionally called at top of edit)
    var _idx = useState(0);
    var activeIdx = _idx[0];
    var setActiveIdx = _idx[1];

    var _openMap = useState({ 0: true });
    var openMap = _openMap[0];
    var setOpenMap = _openMap[1];

    var _flag = useState(false);
    var toggleFlag = _flag[0];
    var setToggleFlag = _flag[1];

    var _cmp = useState(50);
    var cmpPos = _cmp[0];
    var setCmpPos = _cmp[1];

    // =========================================================================
    // A. 3 NATIVE INNERBLOCKS CONTAINERS
    // =========================================================================
    if (s === 'element') {
      var tag = a.tagName || 'div';
      var elStyle = {};
      if (a.layout === 'flex') {
        elStyle.display = 'flex';
        elStyle.flexWrap = 'wrap';
        elStyle.gap = (a.gap || 20) + 'px';
      } else if (a.layout === 'grid') {
        elStyle.display = 'grid';
        elStyle.gridTemplateColumns = 'repeat(' + (a.columns || 2) + ', minmax(0, 1fr))';
        elStyle.gap = (a.gap || 20) + 'px';
      }
      if (a.padding) elStyle.padding = a.padding + 'px';
      if (a.borderRadius) elStyle.borderRadius = a.borderRadius + 'px';
      if (a.backgroundColor) elStyle.backgroundColor = a.backgroundColor;
      if (a.textColor) elStyle.color = a.textColor;

      var bpEl = useBlockProps({ className: bcWrapClass('bc-element', a), style: elStyle });
      var innerElProps = useInnerBlocksProps ? useInnerBlocksProps(bpEl, {}) : bpEl;

      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            ['block', 'flex', 'grid'].map(function (mode) {
              return el(ToolbarButton, {
                key: mode,
                isPressed: (a.layout || 'block') === mode,
                onClick: function () { set({ layout: mode }); },
              }, mode.charAt(0).toUpperCase() + mode.slice(1));
            })
          ),
          ToolbarDropdownMenu && el(ToolbarGroup, null,
            el(ToolbarDropdownMenu, {
              icon: 'html',
              label: 'Wrapper HTML Tag (' + tag + ')',
              controls: ['div', 'section', 'article', 'header', 'footer', 'main', 'aside'].map(function (t) {
                return {
                  title: '<' + t + '>',
                  isActive: tag === t,
                  onClick: function () { set({ tagName: t }); },
                };
              }),
            })
          )
        ),
        useInnerBlocksProps
          ? el(tag, innerElProps)
          : el(tag, bpEl, el(InnerBlocks, null))
      );
    }

    if (s === 'off-canvas') {
      var bpOc = useBlockProps({ className: bcWrapClass('bc-oc', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(ToolbarButton, {
              isPressed: toggleFlag,
              onClick: function () { setToggleFlag(!toggleFlag); },
            }, toggleFlag ? 'Hide Drawer' : 'Edit Drawer'),
            el(ToolbarButton, {
              onClick: function () { set({ side: a.side === 'left' ? 'right' : 'left' }); },
            }, 'Side: ' + (a.side === 'left' ? 'Left' : 'Right'))
          ),
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('div', bpOc,
          el('div', { className: 'bc-ed-inline-bar' },
            el('span', { className: 'bc-gk-btn bc-gk-btn--primary' },
              el(RichText, {
                tagName: 'span',
                allowedFormats: [],
                value: a.buttonLabel || 'Open Panel',
                onChange: function (v) { set({ buttonLabel: v }); },
              })
            ),
            isSelected && el('button', {
              type: 'button',
              className: 'bc-ed-inline-add',
              onClick: function () { setToggleFlag(!toggleFlag); },
            }, toggleFlag ? 'Close Drawer Canvas' : 'Open Drawer (' + (a.side || 'right') + ')')
          ),
          toggleFlag && el('div', { className: 'bc-ed-drawer-frame' },
            el('div', { className: 'bc-ed-drawer-head' },
              el(RichText, {
                tagName: 'strong',
                allowedFormats: [],
                value: a.title || 'Off-Canvas Panel',
                onChange: function (v) { set({ title: v }); },
              }),
              el('button', { type: 'button', className: 'bc-oc-close', onClick: function () { setToggleFlag(false); } }, '×')
            ),
            el('div', { className: 'bc-ed-drawer-body' }, el(InnerBlocks, null))
          )
        )
      );
    }

    if (s === 'modal') {
      var bpMod = useBlockProps({ className: bcWrapClass('bc-im', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(ToolbarButton, {
              isPressed: toggleFlag,
              onClick: function () { setToggleFlag(!toggleFlag); },
            }, toggleFlag ? 'Hide Modal' : 'Edit Modal')
          ),
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('div', bpMod,
          el('div', { className: 'bc-ed-inline-bar' },
            el('span', { className: 'bc-gk-btn bc-gk-btn--primary' },
              el(RichText, {
                tagName: 'span',
                allowedFormats: [],
                value: a.buttonLabel || 'Open Details',
                onChange: function (v) { set({ buttonLabel: v }); },
              })
            ),
            isSelected && el('button', {
              type: 'button',
              className: 'bc-ed-inline-add',
              onClick: function () { setToggleFlag(!toggleFlag); },
            }, toggleFlag ? 'Close Modal Canvas' : 'Open Modal Canvas')
          ),
          toggleFlag && el('div', { className: 'bc-ed-modal-frame', style: { maxWidth: (a.maxWidth || 560) + 'px' } },
            el('div', { className: 'bc-ed-modal-head' },
              el(RichText, {
                tagName: 'h3',
                style: { margin: 0, fontSize: '1.1rem' },
                allowedFormats: [],
                value: a.title || 'Modal Dialog',
                onChange: function (v) { set({ title: v }); },
              }),
              el('button', { type: 'button', className: 'bc-im-close', onClick: function () { setToggleFlag(false); } }, '×')
            ),
            el('div', { className: 'bc-ed-modal-body' }, el(InnerBlocks, null))
          )
        )
      );
    }

    // =========================================================================
    // B. 6 TYPOGRAPHY & BUTTON BLOCKS
    // =========================================================================
    if (s === 'text') {
      var curTag = a.tagName || 'p';
      var tTag = curTag === 'a' ? 'span' : curTag;
      var bpTxt = useBlockProps({
        className: bcWrapClass('bc-text', a),
        style: a.textColor ? { color: a.textColor } : {},
      });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          ToolbarDropdownMenu && ToolbarGroup && el(ToolbarGroup, null,
            el(ToolbarDropdownMenu, {
              icon: 'heading',
              label: 'Change HTML Tag (' + curTag.toUpperCase() + ')',
              controls: [
                { title: 'Paragraph (p)', val: 'p' },
                { title: 'Heading 1 (h1)', val: 'h1' },
                { title: 'Heading 2 (h2)', val: 'h2' },
                { title: 'Heading 3 (h3)', val: 'h3' },
                { title: 'Heading 4 (h4)', val: 'h4' },
                { title: 'Inline Span (span)', val: 'span' },
                { title: 'Link (a)', val: 'a' },
              ].map(function (opt) {
                return {
                  title: opt.title,
                  isActive: curTag === opt.val,
                  onClick: function () { set({ tagName: opt.val }); },
                };
              }),
            })
          ),
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } }),
          curTag === 'a' && ToolbarGroup && el(ToolbarGroup, null,
            el(BcLinkToolbarButton, {
              label: 'Link URL',
              url: a.url,
              onChange: function (v) { set({ url: v }); },
            })
          )
        ),
        el(RichText, Object.assign({}, bpTxt, {
          tagName: tTag,
          value: a.content || '',
          placeholder: 'Type text or {{post_title}}…',
          onChange: function (v) { set({ content: v }); },
        }))
      );
    }

    if (s === 'drop-cap') {
      var bpDc = useBlockProps({ className: bcWrapClass('bc-drop-cap', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el(RichText, Object.assign({}, bpDc, {
          tagName: 'p',
          value: a.content || '',
          placeholder: 'Write your editorial opening paragraph…',
          onChange: function (v) { set({ content: v }); },
        }))
      );
    }

    if (s === 'fancy-text') {
      var wordsArr = String(a.words || 'modern,accessible,lightweight').split(',').map(function (w) { return w.trim(); }).filter(Boolean);
      if (wordsArr.length === 0) wordsArr = ['modern'];
      var curWord = wordsArr[activeIdx % wordsArr.length];
      var bpFancy = useBlockProps({ className: bcWrapClass('bc-fancy', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } }),
          ToolbarGroup && ToolbarButton && el(ToolbarGroup, null,
            el(ToolbarButton, {
              icon: 'update',
              label: 'Preview Next Word',
              onClick: function () { setActiveIdx((activeIdx + 1) % wordsArr.length); },
            }, 'Next Word')
          )
        ),
        el('div', bpFancy,
          el('h2', { style: { margin: 0 } },
            el(RichText, {
              tagName: 'span',
              allowedFormats: [],
              value: a.prefix || '',
              placeholder: 'Prefix…',
              onChange: function (v) { set({ prefix: v }); },
            }),
            ' ',
            el('span', {
              className: 'bc-fancy__word',
              title: 'Click to preview next rotating word',
              style: { cursor: 'pointer' },
              onClick: function () { setActiveIdx((activeIdx + 1) % wordsArr.length); },
            }, curWord),
            ' ',
            el(RichText, {
              tagName: 'span',
              allowedFormats: [],
              value: a.suffix || '',
              placeholder: 'Suffix…',
              onChange: function (v) { set({ suffix: v }); },
            })
          ),
          isSelected && el('div', { className: 'bc-ed-inline-note' },
            el('label', { style: { fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' } },
              el('span', null, 'Rotating words:'),
              el('input', {
                type: 'text',
                className: 'bc-ed-inline-input',
                value: a.words || '',
                placeholder: 'modern, accessible, lightweight',
                onChange: function (e) { set({ words: e.target.value }); },
              })
            )
          )
        )
      );
    }

    if (s === 'dual-button') {
      var bpDb = useBlockProps({ className: bcWrapClass('bc-dual-btn', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } }),
          ToolbarGroup && el(ToolbarGroup, null,
            el(BcLinkToolbarButton, { label: 'Primary Button URL', url: a.primaryUrl, onChange: function (v) { set({ primaryUrl: v }); } }),
            el(BcLinkToolbarButton, { label: 'Secondary Button URL', url: a.secondaryUrl, onChange: function (v) { set({ secondaryUrl: v }); } })
          )
        ),
        el('div', bpDb,
          el('span', { className: 'bc-gk-btn bc-gk-btn--primary' },
            el(RichText, { tagName: 'span', allowedFormats: [], value: a.primaryLabel || 'Get Started', onChange: function (v) { set({ primaryLabel: v }); } })
          ),
          (a.dividerLabel || isSelected) ? el(RichText, {
            tagName: 'span',
            className: 'bc-dual-btn__sep',
            allowedFormats: [],
            value: a.dividerLabel || '',
            placeholder: 'or',
            onChange: function (v) { set({ dividerLabel: v }); },
          }) : null,
          el('span', { className: 'bc-gk-btn bc-gk-btn--outline' },
            el(RichText, { tagName: 'span', allowedFormats: [], value: a.secondaryLabel || 'Learn More', onChange: function (v) { set({ secondaryLabel: v }); } })
          )
        )
      );
    }

    if (s === 'creative-button') {
      var eff = a.effect || 'sweep';
      var bpCb = useBlockProps({ className: bcWrapClass('bc-creative-btn bc-creative-btn--' + eff, a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } }),
          ToolbarGroup && el(ToolbarGroup, null,
            el(BcLinkToolbarButton, { label: 'Button URL', url: a.url, onChange: function (v) { set({ url: v }); } })
          ),
          ToolbarDropdownMenu && ToolbarGroup && el(ToolbarGroup, null,
            el(ToolbarDropdownMenu, {
              icon: 'controls-forward',
              label: 'Hover Effect (' + eff + ')',
              controls: ['sweep', 'lift', 'underline'].map(function (ef) {
                return {
                  title: ef.charAt(0).toUpperCase() + ef.slice(1),
                  isActive: eff === ef,
                  onClick: function () { set({ effect: ef }); },
                };
              }),
            })
          )
        ),
        el('span', bpCb,
          el(RichText, { tagName: 'span', allowedFormats: [], value: a.content || 'Explore More', onChange: function (v) { set({ content: v }); } }),
          el('span', { className: 'bc-creative-btn__arr', 'aria-hidden': 'true' }, '→')
        )
      );
    }

    if (s === 'back-to-top') {
      var bpBtt = useBlockProps({
        className: bcWrapClass('bc-btt' + (a.floating !== false ? ' is-floating' : ''), a),
        style: accentStyle(a),
      });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } }),
          ToolbarGroup && ToolbarButton && el(ToolbarGroup, null,
            el(ToolbarButton, {
              isPressed: a.floating !== false,
              onClick: function () { set({ floating: a.floating === false }); },
            }, a.floating !== false ? 'Floating: On' : 'Floating: Off')
          )
        ),
        el('div', bpBtt,
          el('span', { 'aria-hidden': 'true' }, '↑ '),
          el(RichText, {
            tagName: 'span',
            allowedFormats: [],
            value: a.content || 'Back to top',
            onChange: function (v) { set({ content: v }); },
          })
        )
      );
    }

    // =========================================================================
    // C. 12 INTERACTIVE MULTI-PANEL & LIST BLOCKS
    // =========================================================================
    if (s === 'tabs') {
      var tabFallback = 'Overview|Tab one content goes here.\\nSpecifications|Tab two content with clear details.\\nFAQ|Common questions answered cleanly.';
      var tabRows = bcParseRows(a.itemsText, tabFallback, 2);
      var safeTab = activeIdx < tabRows.length ? activeIdx : 0;
      var bpTabs = useBlockProps({ className: bcWrapClass('bc-tabs', a), style: accentStyle(a) });
      return el('div', bpTabs,
        el('div', { role: 'tablist', className: 'bc-tabs__list' },
          tabRows.map(function (row, idx) {
            var isAct = idx === safeTab;
            return el('div', {
              key: idx,
              role: 'tab',
              'aria-selected': isAct ? 'true' : 'false',
              className: 'bc-ed-tab-btn' + (isAct ? ' is-active' : ''),
              onClick: function () { setActiveIdx(idx); },
            },
              el(RichText, {
                tagName: 'span',
                allowedFormats: [],
                value: row[0] || '',
                placeholder: 'Tab ' + (idx + 1),
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, tabFallback, 2, idx, 0, v) }); },
              }),
              isSelected && tabRows.length > 1 && bcInlineRemoveBtn(function () {
                set({ itemsText: bcRemoveRow(a.itemsText, tabFallback, 2, idx) });
                if (safeTab >= tabRows.length - 1) setActiveIdx(Math.max(0, tabRows.length - 2));
              }, 'Remove tab')
            );
          }),
          isSelected && bcInlineAddBtn('Add Tab', function () {
            set({ itemsText: bcAddRow(a.itemsText, tabFallback, 2, ['New Tab', 'Tab panel content.']) });
            setActiveIdx(tabRows.length);
          })
        ),
        el('div', { className: 'bc-tabs__panels' },
          tabRows[safeTab] && el('div', { role: 'tabpanel' },
            el(RichText, {
              tagName: 'div',
              value: tabRows[safeTab][1] || '',
              placeholder: 'Write tab content…',
              onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, tabFallback, 2, safeTab, 1, v) }); },
            })
          )
        )
      );
    }

    if (s === 'accordion' || s === 'faq') {
      var isFaq = s === 'faq';
      var accFallback = isFaq
        ? 'How fast are BlockCraft blocks?|All blocks use semantic HTML, minimal CSS, and on-demand JS.\\nIs FAQ Schema included?|Yes — optional Schema.org FAQPage JSON-LD is generated automatically.'
        : 'Section One|Accordion panel content.\\nSection Two|Additional expandable details.';
      var accRows = bcParseRows(a.itemsText, accFallback, 2);
      var bpAcc = useBlockProps({
        className: bcWrapClass(isFaq ? 'bc-faq bc-accordion' : 'bc-accordion', a),
        style: accentStyle(a),
      });
      var toggleAccRow = function (idx) {
        if (a.allowMultiple) {
          var copy = Object.assign({}, openMap);
          copy[idx] = !copy[idx];
          setOpenMap(copy);
        } else {
          var next = {};
          if (!openMap[idx]) next[idx] = true;
          setOpenMap(next);
        }
      };
      return el('div', bpAcc,
        accRows.map(function (row, idx) {
          var isRowOpen = Boolean(openMap[idx]);
          return el('div', { key: idx, className: 'bc-accordion__item' },
            el('div', { className: 'bc-accordion__trigger bc-ed-acc-head' },
              el(RichText, {
                tagName: 'span',
                className: 'bc-ed-acc-title',
                allowedFormats: [],
                value: row[0] || '',
                placeholder: isFaq ? 'Question…' : 'Section title…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, accFallback, 2, idx, 0, v) }); },
              }),
              el('div', { className: 'bc-ed-acc-acts' },
                isSelected && accRows.length > 1 && bcInlineRemoveBtn(function () {
                  set({ itemsText: bcRemoveRow(a.itemsText, accFallback, 2, idx) });
                }, isFaq ? 'Remove FAQ' : 'Remove item'),
                el('button', {
                  type: 'button',
                  className: 'bc-ed-acc-toggle',
                  'aria-expanded': isRowOpen ? 'true' : 'false',
                  onClick: function () { toggleAccRow(idx); },
                }, isRowOpen ? '−' : '+')
              )
            ),
            isRowOpen && el('div', { className: 'bc-accordion__panel' },
              el(RichText, {
                tagName: 'p',
                value: row[1] || '',
                placeholder: isFaq ? 'Answer…' : 'Panel body copy…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, accFallback, 2, idx, 1, v) }); },
              })
            )
          );
        }),
        isSelected && el('div', { className: 'bc-ed-inline-foot' },
          bcInlineAddBtn(isFaq ? 'Add FAQ' : 'Add Section', function () {
            var nextIdx = accRows.length;
            set({ itemsText: bcAddRow(a.itemsText, accFallback, 2, [isFaq ? 'New Question?' : 'New Section', isFaq ? 'Helpful answer.' : 'Panel details.']) });
            var nextMap = Object.assign({}, openMap);
            nextMap[nextIdx] = true;
            setOpenMap(nextMap);
          })
        )
      );
    }

    if (s === 'carousel') {
      var carFallback = 'Slide 1|Fast CSS scroll-snap carousel\\nSlide 2|Accessible keyboard navigation\\nSlide 3|Touch-friendly swipe momentum';
      var carRows = bcParseRows(a.itemsText, carFallback, 2);
      var safeSlide = activeIdx < carRows.length ? activeIdx : 0;
      var bpCar = useBlockProps({ className: bcWrapClass('bc-carousel', a), style: accentStyle(a) });
      return el('div', bpCar,
        el('div', { className: 'bc-carousel__track', style: { display: 'flex', gap: '16px', overflowX: 'auto' } },
          carRows.map(function (row, idx) {
            return el('div', {
              key: idx,
              className: 'bc-card' + (idx === safeSlide ? ' is-ed-active' : ''),
              style: { minWidth: '240px', flex: '0 0 auto', position: 'relative' },
              onClick: function () { setActiveIdx(idx); },
            },
              isSelected && carRows.length > 1 && el('div', { style: { position: 'absolute', top: '8px', right: '8px' } },
                bcInlineRemoveBtn(function () {
                  set({ itemsText: bcRemoveRow(a.itemsText, carFallback, 2, idx) });
                }, 'Remove slide')
              ),
              el(RichText, {
                tagName: 'h3',
                value: row[0] || '',
                placeholder: 'Slide title…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, carFallback, 2, idx, 0, v) }); },
              }),
              el(RichText, {
                tagName: 'p',
                value: row[1] || '',
                placeholder: 'Slide copy…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, carFallback, 2, idx, 1, v) }); },
              })
            );
          })
        ),
        el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px', flexWrap: 'wrap' } },
          el('button', {
            type: 'button',
            className: 'bc-btn',
            style: { minWidth: '38px', minHeight: '38px' },
            'aria-label': 'Previous slide',
            onClick: function () { setActiveIdx((safeSlide - 1 + carRows.length) % carRows.length); },
          }, '←'),
          el('button', {
            type: 'button',
            className: 'bc-btn',
            style: { minWidth: '38px', minHeight: '38px' },
            'aria-label': 'Next slide',
            onClick: function () { setActiveIdx((safeSlide + 1) % carRows.length); },
          }, '→'),
          el('span', { style: { fontSize: '12px', color: '#64748b' } }, 'Slide ' + (safeSlide + 1) + ' of ' + carRows.length),
          isSelected && bcInlineAddBtn('Add Slide', function () {
            set({ itemsText: bcAddRow(a.itemsText, carFallback, 2, ['Slide ' + (carRows.length + 1), 'Slide description']) });
            setActiveIdx(carRows.length);
          })
        )
      );
    }

    if (s === 'advanced-toggle') {
      var showB = Boolean(toggleFlag);
      var bpTog = useBlockProps({ className: bcWrapClass('bc-adv-toggle', a), style: accentStyle(a) });
      return el('div', bpTog,
        el('div', { className: 'bc-toggle-bar', role: 'tablist' },
          el('div', {
            role: 'tab',
            'aria-selected': !showB ? 'true' : 'false',
            className: 'bc-toggle-tab' + (!showB ? ' is-active' : ''),
            onClick: function () { setToggleFlag(false); },
          },
            el(RichText, {
              tagName: 'span',
              allowedFormats: [],
              value: a.labelA || 'Monthly',
              onChange: function (v) { set({ labelA: v }); },
            })
          ),
          el('div', {
            role: 'tab',
            'aria-selected': showB ? 'true' : 'false',
            className: 'bc-toggle-tab' + (showB ? ' is-active' : ''),
            onClick: function () { setToggleFlag(true); },
          },
            el(RichText, {
              tagName: 'span',
              allowedFormats: [],
              value: a.labelB || 'Annual',
              onChange: function (v) { set({ labelB: v }); },
            })
          )
        ),
        !showB
          ? el('div', { role: 'tabpanel', className: 'bc-toggle-pane' },
              el(RichText, {
                tagName: 'div',
                value: a.panelA || '',
                placeholder: 'Primary toggle content…',
                onChange: function (v) { set({ panelA: v }); },
              })
            )
          : el('div', { role: 'tabpanel', className: 'bc-toggle-pane' },
              el(RichText, {
                tagName: 'div',
                value: a.panelB || '',
                placeholder: 'Alternate toggle content…',
                onChange: function (v) { set({ panelB: v }); },
              })
            )
      );
    }

    if (s === 'advanced-tooltip') {
      var pos = a.position || 'top';
      var bpTip = useBlockProps({ className: bcWrapClass('bc-tip bc-tip--' + pos + ' bc-ed-tip-wrap', a) });
      return el(Fragment, null,
        BlockControls && ToolbarDropdownMenu && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(ToolbarDropdownMenu, {
              icon: 'info-outline',
              label: 'Tooltip Position (' + pos + ')',
              controls: ['top', 'bottom', 'left', 'right'].map(function (p) {
                return {
                  title: p.charAt(0).toUpperCase() + p.slice(1),
                  isActive: pos === p,
                  onClick: function () { set({ position: p }); },
                };
              }),
            })
          )
        ),
        el('div', bpTip,
          el('span', { className: 'bc-tip__trigger', onClick: function () { setToggleFlag(!toggleFlag); } },
            el(RichText, {
              tagName: 'span',
              allowedFormats: [],
              value: a.content || 'Hover for info',
              onChange: function (v) { set({ content: v }); },
            })
          ),
          (isSelected || toggleFlag) && el('div', { className: 'bc-ed-tip-bubble' },
            el(RichText, {
              tagName: 'span',
              allowedFormats: [],
              value: a.tooltipText || '',
              placeholder: 'Tooltip text…',
              onChange: function (v) { set({ tooltipText: v }); },
            })
          )
        )
      );
    }

    if (s === 'flip-box') {
      var flipped = Boolean(toggleFlag);
      var bpFlip = useBlockProps({ className: bcWrapClass('bc-flip' + (flipped ? ' is-flipped' : ''), a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          ToolbarGroup && ToolbarButton && el(ToolbarGroup, null,
            el(ToolbarButton, {
              icon: 'image-rotate',
              isPressed: flipped,
              onClick: function () { setToggleFlag(!flipped); },
            }, flipped ? 'Editing Back' : 'Flip to Back')
          ),
          ToolbarGroup && el(ToolbarGroup, null,
            el(BcLinkToolbarButton, { label: 'Back CTA URL', url: a.url, onChange: function (v) { set({ url: v }); } })
          )
        ),
        el('div', bpFlip,
          el('div', { className: 'bc-ed-flip-face ' + (flipped ? 'bc-flip__back' : 'bc-flip__front') },
            !flipped
              ? el(Fragment, null,
                  el(RichText, { tagName: 'h3', value: a.frontTitle || '', placeholder: 'Front title…', onChange: function (v) { set({ frontTitle: v }); } }),
                  el(RichText, { tagName: 'p', value: a.frontDesc || '', placeholder: 'Front description…', onChange: function (v) { set({ frontDesc: v }); } })
                )
              : el(Fragment, null,
                  el(RichText, { tagName: 'h3', value: a.backTitle || '', placeholder: 'Back title…', onChange: function (v) { set({ backTitle: v }); } }),
                  el(RichText, { tagName: 'p', value: a.backDesc || '', placeholder: 'Back description…', onChange: function (v) { set({ backDesc: v }); } }),
                  el('span', { className: 'bc-gk-btn bc-gk-btn--light' },
                    el(RichText, { tagName: 'span', allowedFormats: [], value: a.ctaLabel || '', placeholder: 'CTA label…', onChange: function (v) { set({ ctaLabel: v }); } })
                  )
                ),
            isSelected && el('button', {
              type: 'button',
              className: 'bc-ed-flip-switch',
              onClick: function () { setToggleFlag(!flipped); },
            }, flipped ? '↻ Edit Front Face' : '↻ Edit Back Face')
          )
        )
      );
    }

    if (s === 'image-accordion') {
      var iaFallback = 'Design|https://placehold.co/600x400/e2e8f0/0f172a?text=Design|Clean systems\\nBuild|https://placehold.co/600x400/dbeafe/1e3a8a?text=Build|Fast blocks\\nLaunch|https://placehold.co/600x400/dcfce7/14532d?text=Launch|Zero bloat';
      var iaRows = bcParseRows(a.itemsText, iaFallback, 3);
      var orient = a.orientation === 'vertical' ? 'vertical' : 'horizontal';
      var safeIa = activeIdx < iaRows.length ? activeIdx : 0;
      var bpIa = useBlockProps({ className: bcWrapClass('bc-img-acc bc-img-acc--' + orient, a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(ToolbarButton, { isPressed: orient === 'horizontal', onClick: function () { set({ orientation: 'horizontal' }); } }, 'Horizontal'),
            el(ToolbarButton, { isPressed: orient === 'vertical', onClick: function () { set({ orientation: 'vertical' }); } }, 'Vertical')
          )
        ),
        el('div', bpIa,
          iaRows.map(function (row, idx) {
            var isAct = idx === safeIa;
            var bgSty = row[1] ? { backgroundImage: 'url(' + row[1] + ')' } : {};
            return el('div', {
              key: idx,
              className: 'bc-img-acc__item' + (isAct ? ' is-active' : ''),
              style: bgSty,
              onClick: function () { setActiveIdx(idx); },
            },
              isSelected && el('div', { className: 'bc-ed-media-float' },
                MediaUpload && el(MediaUpload, {
                  onSelect: function (m) {
                    if (m && m.url) set({ itemsText: bcUpdateRowCell(a.itemsText, iaFallback, 3, idx, 1, m.url) });
                  },
                  allowedTypes: ['image'],
                  render: function (obj) {
                    return el('button', { type: 'button', className: 'bc-ed-inline-add', onClick: function (e) { e.stopPropagation(); obj.open(); } }, 'Image');
                  },
                }),
                iaRows.length > 1 && bcInlineRemoveBtn(function () {
                  set({ itemsText: bcRemoveRow(a.itemsText, iaFallback, 3, idx) });
                }, 'Remove panel')
              ),
              el('span', { className: 'bc-img-acc__scrim' },
                el(RichText, {
                  tagName: 'span',
                  className: 'bc-img-acc__title',
                  allowedFormats: [],
                  value: row[0] || '',
                  placeholder: 'Title…',
                  onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, iaFallback, 3, idx, 0, v) }); },
                }),
                el(RichText, {
                  tagName: 'span',
                  className: 'bc-img-acc__sub',
                  allowedFormats: [],
                  value: row[2] || '',
                  placeholder: 'Subtitle…',
                  onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, iaFallback, 3, idx, 2, v) }); },
                })
              )
            );
          }),
          isSelected && el('div', { className: 'bc-ed-inline-foot' },
            bcInlineAddBtn('Add Panel', function () {
              set({ itemsText: bcAddRow(a.itemsText, iaFallback, 3, ['New Panel', 'https://placehold.co/600x400/e2e8f0/0f172a?text=Panel', 'Caption']) });
              setActiveIdx(iaRows.length);
            })
          )
        )
      );
    }

    if (s === 'hotspot') {
      var hsFallback = '28|38|Feature A|Details about area A\\n68|62|Feature B|Details about area B';
      var hsRows = bcParseRows(a.itemsText, hsFallback, 4);
      var safePin = activeIdx < hsRows.length ? activeIdx : 0;
      var bpHs = useBlockProps({ className: bcWrapClass('bc-hotspot', a), style: accentStyle(a) });
      if (!a.imageUrl) {
        return el('div', bpHs,
          el(BcNativeMediaPlaceholder, {
            icon: 'location',
            title: 'Hotspot Image',
            instructions: 'Choose a base image to place interactive hotspot pins.',
            onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url, altText: m.alt || a.altText }); },
            onSelectURL: function (u) { set({ imageUrl: u }); },
          })
        );
      }
      var activePinRow = hsRows[safePin];
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: 'Replace Image',
              onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url, altText: m.alt || a.altText }); },
            }),
            ToolbarButton && el(ToolbarButton, {
              icon: 'plus-alt2',
              label: 'Add Hotspot Pin',
              onClick: function () {
                set({ itemsText: bcAddRow(a.itemsText, hsFallback, 4, ['50', '50', 'Hotspot ' + (hsRows.length + 1), 'Pin details']) });
                setActiveIdx(hsRows.length);
              },
            }, 'Add Pin')
          )
        ),
        el('div', bpHs,
          el('div', { style: { position: 'relative' } },
            el('img', { src: a.imageUrl, alt: a.altText || '', style: { display: 'block', width: '100%', height: 'auto' } }),
            hsRows.map(function (row, idx) {
              var x = Math.max(4, Math.min(96, parseInt(row[0], 10) || 50));
              var y = Math.max(4, Math.min(96, parseInt(row[1], 10) || 50));
              var isAct = idx === safePin && isSelected;
              return el('div', { key: idx, className: 'bc-hotspot__pin', style: { left: x + '%', top: y + '%' } },
                el('button', {
                  type: 'button',
                  className: 'bc-hotspot__dot' + (isAct ? ' is-active' : ''),
                  onClick: function () { setActiveIdx(idx); },
                }, String(idx + 1)),
                isAct && el('div', { className: 'bc-hotspot__card bc-ed-hs-card' },
                  el(RichText, {
                    tagName: 'strong',
                    allowedFormats: [],
                    value: row[2] || '',
                    placeholder: 'Pin title…',
                    onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, hsFallback, 4, idx, 2, v) }); },
                  }),
                  el(RichText, {
                    tagName: 'p',
                    value: row[3] || '',
                    placeholder: 'Description…',
                    onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, hsFallback, 4, idx, 3, v) }); },
                  })
                )
              );
            })
          ),
          isSelected && activePinRow && el('div', { className: 'bc-ed-inline-bar bc-ed-inline-foot' },
            el('span', { style: { fontSize: '12px', fontWeight: 600 } }, 'Pin #' + (safePin + 1) + ':'),
            el('label', { style: { fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' } },
              'X%',
              el('input', {
                type: 'range',
                min: 4,
                max: 96,
                value: parseInt(activePinRow[0], 10) || 50,
                onChange: function (e) { set({ itemsText: bcUpdateRowCell(a.itemsText, hsFallback, 4, safePin, 0, e.target.value) }); },
              })
            ),
            el('label', { style: { fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' } },
              'Y%',
              el('input', {
                type: 'range',
                min: 4,
                max: 96,
                value: parseInt(activePinRow[1], 10) || 50,
                onChange: function (e) { set({ itemsText: bcUpdateRowCell(a.itemsText, hsFallback, 4, safePin, 1, e.target.value) }); },
              })
            ),
            hsRows.length > 1 && bcInlineRemoveBtn(function () {
              set({ itemsText: bcRemoveRow(a.itemsText, hsFallback, 4, safePin) });
              setActiveIdx(0);
            }, 'Delete pin')
          )
        )
      );
    }

    if (s === 'timeline') {
      var tlFallback = '2024|Foundation|Launched core layout system.\\n2025|Expansion|Added snippets, performance, and animations.\\n2026|Unified Suite|59 live blocks plus Mega Menu Pro.';
      var tlRows = bcParseRows(a.itemsText, tlFallback, 3);
      var bpTl = useBlockProps({ className: bcWrapClass('bc-timeline', a), style: accentStyle(a) });
      return el('ol', bpTl,
        tlRows.map(function (row, idx) {
          return el('li', { key: idx, style: { position: 'relative' } },
            el('span', { className: 'bc-timeline__dot', 'aria-hidden': 'true' }),
            el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
              el(RichText, {
                tagName: 'div',
                className: 'bc-timeline__date',
                allowedFormats: [],
                value: row[0] || '',
                placeholder: 'Date…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, tlFallback, 3, idx, 0, v) }); },
              }),
              isSelected && tlRows.length > 1 && bcInlineRemoveBtn(function () {
                set({ itemsText: bcRemoveRow(a.itemsText, tlFallback, 3, idx) });
              }, 'Remove milestone')
            ),
            el(RichText, {
              tagName: 'h3',
              value: row[1] || '',
              placeholder: 'Milestone title…',
              onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, tlFallback, 3, idx, 1, v) }); },
            }),
            el(RichText, {
              tagName: 'p',
              value: row[2] || '',
              placeholder: 'Milestone summary…',
              onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, tlFallback, 3, idx, 2, v) }); },
            })
          );
        }),
        isSelected && el('li', { style: { listStyle: 'none', paddingLeft: 0 } },
          bcInlineAddBtn('Add Milestone', function () {
            set({ itemsText: bcAddRow(a.itemsText, tlFallback, 3, ['2026', 'New Milestone', 'Describe this milestone.']) });
          })
        )
      );
    }

    if (s === 'icon-list') {
      var ilFallback = 'Clean semantic HTML output\\nWCAG AA accessible interactions\\nZero third-party bloat';
      var ilRows = bcParseRows(a.itemsText, ilFallback, 1);
      var bpIl = useBlockProps({
        className: bcWrapClass('bc-icon-list' + (a.inline ? ' is-inline' : ''), a),
        style: accentStyle(a),
      });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(ToolbarButton, {
              isPressed: Boolean(a.inline),
              onClick: function () { set({ inline: !a.inline }); },
            }, a.inline ? 'Inline' : 'Stacked')
          ),
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('ul', bpIl,
          ilRows.map(function (row, idx) {
            return el('li', { key: idx },
              el('span', { className: 'bc-icon-list__mark', 'aria-hidden': 'true' }, '✓'),
              el(RichText, {
                tagName: 'span',
                allowedFormats: ['core/bold', 'core/italic', 'core/link'],
                value: row[0] || '',
                placeholder: 'List item…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, ilFallback, 1, idx, 0, v) }); },
              }),
              isSelected && ilRows.length > 1 && bcInlineRemoveBtn(function () {
                set({ itemsText: bcRemoveRow(a.itemsText, ilFallback, 1, idx) });
              }, 'Remove item')
            );
          }),
          isSelected && el('li', { style: { listStyle: 'none' } },
            bcInlineAddBtn('Add Item', function () {
              set({ itemsText: bcAddRow(a.itemsText, ilFallback, 1, ['New checklist item']) });
            })
          )
        )
      );
    }

    if (s === 'business-hours') {
      var bhFallback = 'Monday – Friday|9:00 AM – 6:00 PM\\nSaturday|10:00 AM – 2:00 PM\\nSunday|Closed';
      var bhRows = bcParseRows(a.itemsText, bhFallback, 2);
      var bpBh = useBlockProps({ className: bcWrapClass('bc-hours', a) });
      return el('dl', bpBh,
        bhRows.map(function (row, idx) {
          return el('div', { key: idx, className: 'bc-hours__row' },
            el(RichText, {
              tagName: 'dt',
              allowedFormats: [],
              value: row[0] || '',
              placeholder: 'Day…',
              onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, bhFallback, 2, idx, 0, v) }); },
            }),
            el('dd', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
              el(RichText, {
                tagName: 'span',
                allowedFormats: [],
                value: row[1] || '',
                placeholder: 'Hours…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, bhFallback, 2, idx, 1, v) }); },
              }),
              isSelected && bhRows.length > 1 && bcInlineRemoveBtn(function () {
                set({ itemsText: bcRemoveRow(a.itemsText, bhFallback, 2, idx) });
              }, 'Remove row')
            )
          );
        }),
        isSelected && el('div', { className: 'bc-ed-inline-foot' },
          bcInlineAddBtn('Add Day', function () {
            set({ itemsText: bcAddRow(a.itemsText, bhFallback, 2, ['Holiday', 'Closed']) });
          })
        )
      );
    }

    // =========================================================================
    // D. 9 NATIVE MEDIA & VISUAL SHOWCASE BLOCKS
    // =========================================================================
    if (s === 'media') {
      var bpMed = useBlockProps({ className: bcWrapClass('bc-media', a) });
      if (!a.imageUrl) {
        return el('div', bpMed,
          el(BcNativeMediaPlaceholder, {
            icon: 'format-image',
            title: 'Responsive Media',
            onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url, altText: m.alt || '', title: a.title || m.caption || '' }); },
            onSelectURL: function (u) { set({ imageUrl: u }); },
          })
        );
      }
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: 'Replace',
              onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url, altText: m.alt || a.altText }); },
            }),
            ToolbarButton && el(ToolbarButton, {
              icon: 'trash',
              label: 'Remove Image',
              onClick: function () { set({ imageUrl: '' }); },
            })
          )
        ),
        el('figure', bpMed,
          el('img', {
            src: a.imageUrl,
            alt: a.altText || '',
            style: { maxWidth: '100%', height: 'auto', borderRadius: (a.borderRadius || 8) + 'px', display: 'block' },
          }),
          (a.title || isSelected) && el(RichText, {
            tagName: 'figcaption',
            style: { marginTop: '8px', fontSize: '0.875rem', color: '#475569' },
            value: a.title || '',
            placeholder: 'Add caption…',
            onChange: function (v) { set({ title: v }); },
          })
        )
      );
    }

    if (s === 'image-box') {
      var bpImgBox = useBlockProps({ className: bcWrapClass('bc-img-box', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          ToolbarGroup && el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: 'Replace Image',
              onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
            }),
            el(BcLinkToolbarButton, { label: 'Card Link URL', url: a.url, onChange: function (v) { set({ url: v }); } })
          ),
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('article', bpImgBox,
          a.imageUrl
            ? el('img', { src: a.imageUrl, alt: a.title || '' })
            : el(BcNativeMediaPlaceholder, {
                icon: 'format-image',
                title: 'Card Image',
                onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
                onSelectURL: function (u) { set({ imageUrl: u }); },
              }),
          el('div', { className: 'bc-img-box__body' },
            el(RichText, { tagName: 'h3', value: a.title || '', placeholder: 'Card title…', onChange: function (v) { set({ title: v }); } }),
            el(RichText, { tagName: 'p', value: a.description || '', placeholder: 'Supporting copy…', onChange: function (v) { set({ description: v }); } }),
            (a.ctaLabel || isSelected) && el('span', { className: 'bc-gk-link' },
              el(RichText, { tagName: 'span', allowedFormats: [], value: a.ctaLabel || '', placeholder: 'Link text…', onChange: function (v) { set({ ctaLabel: v }); } }),
              a.ctaLabel ? ' →' : ''
            )
          )
        )
      );
    }

    if (s === 'image-gallery' || s === 'advanced-masonry') {
      var isMasonry = s === 'advanced-masonry';
      var galRows = bcParseRows(a.itemsText, '', 2);
      var colsNum = a.columns || 3;
      var bpGal = useBlockProps({
        className: bcWrapClass(isMasonry ? 'bc-masonry' : 'bc-gallery', a),
        style: { '--bc-cols': colsNum },
      });
      var appendMediaSelection = function (selected) {
        var arr = Array.isArray(selected) ? selected : [selected];
        var next = galRows.slice();
        arr.forEach(function (m) {
          if (m && m.url) next.push([m.url, m.caption || m.alt || '']);
        });
        set({ itemsText: bcSerializeRows(next) });
      };
      if (galRows.length === 0) {
        return el('div', bpGal,
          el(BcNativeMediaPlaceholder, {
            icon: 'format-gallery',
            title: isMasonry ? 'Masonry Gallery' : 'Image Gallery',
            instructions: 'Select multiple images from the Media Library to build your gallery.',
            multiple: true,
            onSelect: appendMediaSelection,
            onSelectURL: function (u) { set({ itemsText: u + '|' }); },
          })
        );
      }
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              icon: 'plus-alt2',
              label: 'Add Images',
              multiple: true,
              onSelect: appendMediaSelection,
            })
          )
        ),
        el('div', bpGal,
          galRows.map(function (row, idx) {
            return el('figure', { key: idx, className: isMasonry ? 'bc-masonry__item' : 'bc-gallery__item', style: { position: 'relative' } },
              el('img', { src: row[0] || '', alt: row[1] || '', style: { width: '100%', display: 'block' } }),
              isSelected && el('div', { className: 'bc-ed-media-float' },
                MediaUpload && el(MediaUpload, {
                  onSelect: function (m) {
                    if (m && m.url) set({ itemsText: bcUpdateRowCell(a.itemsText, '', 2, idx, 0, m.url) });
                  },
                  allowedTypes: ['image'],
                  render: function (obj) {
                    return el('button', { type: 'button', className: 'bc-ed-inline-add', onClick: obj.open }, 'Replace');
                  },
                }),
                bcInlineRemoveBtn(function () {
                  var cp = galRows.slice();
                  cp.splice(idx, 1);
                  set({ itemsText: bcSerializeRows(cp) });
                }, 'Remove photo')
              ),
              (row[1] || isSelected) && el(RichText, {
                tagName: 'figcaption',
                allowedFormats: [],
                value: row[1] || '',
                placeholder: 'Caption…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, '', 2, idx, 1, v) }); },
              })
            );
          })
        )
      );
    }

    if (s === 'image-comparison') {
      var bpCmp = useBlockProps({ className: bcWrapClass('bc-compare', a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: 'Before Image',
              onSelect: function (m) { if (m && m.url) set({ beforeUrl: m.url }); },
            }),
            el(BcMediaToolbarButton, {
              label: 'After Image',
              onSelect: function (m) { if (m && m.url) set({ afterUrl: m.url }); },
            })
          )
        ),
        el('div', bpCmp,
          el('div', { className: 'bc-compare__stage', style: { '--bc-cmp': cmpPos + '%' } },
            el('img', { className: 'bc-compare__after', src: a.afterUrl || 'https://placehold.co/800x450/2563eb/ffffff?text=After', alt: a.afterLabel || 'After' }),
            el('div', { className: 'bc-compare__before-wrap' },
              el('img', { className: 'bc-compare__before', src: a.beforeUrl || 'https://placehold.co/800x450/e2e8f0/0f172a?text=Before', alt: a.beforeLabel || 'Before' })
            ),
            el(RichText, {
              tagName: 'span',
              className: 'bc-compare__badge bc-compare__badge--l',
              allowedFormats: [],
              value: a.beforeLabel || 'Before',
              onChange: function (v) { set({ beforeLabel: v }); },
            }),
            el(RichText, {
              tagName: 'span',
              className: 'bc-compare__badge bc-compare__badge--r',
              allowedFormats: [],
              value: a.afterLabel || 'After',
              onChange: function (v) { set({ afterLabel: v }); },
            }),
            el('div', { className: 'bc-compare__handle', 'aria-hidden': 'true' }),
            el('input', {
              type: 'range',
              className: 'bc-compare__range',
              min: 0,
              max: 100,
              value: cmpPos,
              'aria-label': 'Preview before and after split',
              onChange: function (e) { setCmpPos(parseInt(e.target.value, 10) || 50); },
            })
          )
        )
      );
    }

    if (s === 'video-embed') {
      var bpVid = useBlockProps({ className: bcWrapClass('bc-video', a) });
      var rawVid = String(a.url || '').trim();
      if (!rawVid) {
        return el('div', bpVid,
          el(Placeholder || 'div', {
            icon: 'format-video',
            label: 'Video Embed',
            instructions: 'Paste a YouTube, Vimeo, or MP4 video URL to embed with a lightweight click-to-play facade.',
          },
            el('div', { style: { display: 'flex', gap: '8px', width: '100%', maxWidth: '460px' } },
              el(TextControl, {
                value: a.url || '',
                placeholder: 'https://www.youtube.com/watch?v=...',
                onChange: function (v) { set({ url: v }); },
                __nextHasNoMarginBottom: true,
              })
            )
          )
        );
      }
      var isMp4 = rawVid.toLowerCase().indexOf('.mp4') !== -1 || rawVid.toLowerCase().indexOf('.webm') !== -1;
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcLinkToolbarButton, {
              label: 'Video URL',
              placeholder: 'https://www.youtube.com/watch?v=...',
              url: a.url,
              onChange: function (v) { set({ url: v }); },
            }),
            el(BcMediaToolbarButton, {
              label: 'Poster Image',
              onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
            })
          )
        ),
        isMp4
          ? el('video', Object.assign({}, bpVid, { src: rawVid, poster: a.imageUrl || undefined, controls: true, preload: 'metadata', style: { width: '100%', borderRadius: '10px', display: 'block' } }))
          : el('div', Object.assign({}, bpVid, {
              style: Object.assign({}, bpVid.style || {}, a.imageUrl ? { backgroundImage: 'url(' + a.imageUrl + ')', backgroundSize: 'cover', backgroundPosition: 'center' } : {}),
            }),
              el('div', { className: 'bc-video__play', 'aria-hidden': 'true' }, '▶'),
              el('div', { className: 'bc-ed-video-meta' }, a.title || rawVid)
            )
      );
    }

    if (s === 'client-logo') {
      var clFallback = 'Acme|https://placehold.co/160x56/f8fafc/334155?text=ACME|#\\nNorthstar|https://placehold.co/160x56/f8fafc/334155?text=NORTHSTAR|#\\nHorizon|https://placehold.co/160x56/f8fafc/334155?text=HORIZON|#';
      var clRows = bcParseRows(a.itemsText, clFallback, 3);
      var bpCl = useBlockProps({ className: bcWrapClass('bc-logos', a) });
      return el('div', bpCl,
        clRows.map(function (row, idx) {
          return el('div', { key: idx, className: 'bc-logos__item', style: { position: 'relative' } },
            row[1]
              ? el('img', { src: row[1], alt: row[0] || 'Logo' })
              : el('span', { style: { fontSize: '13px', fontWeight: 600 } }, row[0] || 'Logo'),
            isSelected && el('div', { className: 'bc-ed-media-float' },
              MediaUpload && el(MediaUpload, {
                onSelect: function (m) {
                  if (m && m.url) set({ itemsText: bcUpdateRowCell(a.itemsText, clFallback, 3, idx, 1, m.url) });
                },
                allowedTypes: ['image'],
                render: function (obj) {
                  return el('button', { type: 'button', className: 'bc-ed-inline-add', onClick: obj.open }, 'Swap');
                },
              }),
              clRows.length > 1 && bcInlineRemoveBtn(function () {
                set({ itemsText: bcRemoveRow(a.itemsText, clFallback, 3, idx) });
              }, 'Remove logo')
            )
          );
        }),
        isSelected && bcInlineAddBtn('Add Logo', function () {
          set({ itemsText: bcAddRow(a.itemsText, clFallback, 3, ['Brand', 'https://placehold.co/160x56/f8fafc/334155?text=BRAND', '#']) });
        })
      );
    }

    if (s === 'shape') {
      var stype = a.shapeType || 'wave';
      var col = a.accentColor || '#cbd5e1';
      var bpSh = useBlockProps({ className: bcWrapClass('bc-shape', a) });
      var svgEl;
      if (stype === 'divider') {
        svgEl = el('svg', { viewBox: '0 0 1200 12', preserveAspectRatio: 'none', width: '100%', height: 12, fill: 'none', style: { display: 'block', color: col } },
          el('line', { x1: 0, y1: 6, x2: 1200, y2: 6, stroke: 'currentColor', strokeWidth: 3 })
        );
      } else if (stype === 'slant') {
        svgEl = el('svg', { viewBox: '0 0 1200 60', preserveAspectRatio: 'none', width: '100%', height: 36, fill: 'currentColor', style: { display: 'block', color: col } },
          el('polygon', { points: '0,60 1200,0 1200,60' })
        );
      } else if (stype === 'dots') {
        svgEl = el('svg', { viewBox: '0 0 240 24', width: 240, height: 24, fill: 'currentColor', style: { display: 'block', margin: '0 auto', color: col } },
          [24, 72, 120, 168, 216].map(function (cx) { return el('circle', { key: cx, cx: cx, cy: 12, r: 5 }); })
        );
      } else {
        svgEl = el('svg', { viewBox: '0 0 1200 60', preserveAspectRatio: 'none', width: '100%', height: 36, fill: 'currentColor', style: { display: 'block', color: col } },
          el('path', { d: 'M0,32 C300,64 900,0 1200,32 L1200,60 L0,60 Z' })
        );
      }
      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            ['wave', 'slant', 'divider', 'dots'].map(function (sh) {
              return el(ToolbarButton, {
                key: sh,
                isPressed: stype === sh,
                onClick: function () { set({ shapeType: sh }); },
              }, sh.charAt(0).toUpperCase() + sh.slice(1));
            })
          )
        ),
        el('div', bpSh, svgEl)
      );
    }

    if (s === 'google-map') {
      var addr = String(a.content || '').trim();
      var zoom = a.zoom || 13;
      var height = a.height || 360;
      var bpMap = useBlockProps({ className: bcWrapClass('bc-map', a), style: { height: addr ? height + 'px' : 'auto' } });
      if (!addr) {
        return el('div', bpMap,
          el(Placeholder || 'div', {
            icon: 'location-alt',
            label: 'Google Map',
            instructions: 'Enter a street address, landmark, or city to display an embedded map.',
          },
            el(TextControl, {
              value: a.content || '',
              placeholder: 'San Francisco, CA',
              onChange: function (v) { set({ content: v }); },
              __nextHasNoMarginBottom: true,
            })
          )
        );
      }
      var mapSrc = 'https://maps.google.com/maps?q=' + encodeURIComponent(addr) + '&t=&z=' + zoom + '&ie=UTF8&iwloc=&output=embed';
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcLinkToolbarButton, {
              label: 'Map Address',
              placeholder: 'San Francisco, CA',
              url: addr,
              onChange: function (v) { set({ content: v }); },
            })
          )
        ),
        el('div', bpMap,
          el('iframe', {
            src: mapSrc,
            title: 'Map of ' + addr,
            loading: 'lazy',
            style: { width: '100%', height: '100%', border: 0, pointerEvents: isSelected ? 'none' : 'auto' },
          })
        )
      );
    }

    // =========================================================================
    // E. 18 MARKETING, CARDS, METRICS, TABLES & COMMERCE VISUAL BLOCKS
    // =========================================================================
    if (s === 'icon-box') {
      var bpIb = useBlockProps({ className: bcWrapClass('bc-icon-box', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } }),
          ToolbarGroup && el(ToolbarGroup, null,
            el(BcLinkToolbarButton, { label: 'Card Link URL', url: a.url, onChange: function (v) { set({ url: v }); } })
          )
        ),
        el('div', bpIb,
          el('div', { className: 'bc-icon-box__ico' },
            el('svg', { viewBox: '0 0 24 24', width: 24, height: 24, fill: 'none', stroke: 'currentColor', strokeWidth: '1.8' },
              el('path', { d: 'M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z' })
            )
          ),
          el(RichText, { tagName: 'h3', value: a.title || '', placeholder: 'Feature title…', onChange: function (v) { set({ title: v }); } }),
          el(RichText, { tagName: 'p', value: a.description || '', placeholder: 'Feature description…', onChange: function (v) { set({ description: v }); } })
        )
      );
    }

    if (s === 'pricing-table') {
      var ptFallback = 'All 59 Gutenberg blocks\\nGlobal styles & tokens\\nPriority updates';
      var ptRows = bcParseRows(a.itemsText, ptFallback, 1);
      var bpPt = useBlockProps({
        className: bcWrapClass('bc-price' + (a.featured ? ' is-featured' : ''), a),
        style: accentStyle(a),
      });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          ToolbarGroup && ToolbarButton && el(ToolbarGroup, null,
            el(ToolbarButton, {
              icon: 'star-filled',
              isPressed: Boolean(a.featured),
              onClick: function () { set({ featured: !a.featured }); },
            }, 'Featured'),
            el(BcLinkToolbarButton, { label: 'CTA Button URL', url: a.url, onChange: function (v) { set({ url: v }); } })
          )
        ),
        el('div', bpPt,
          (a.badgeLabel || isSelected) && el(RichText, {
            tagName: 'span',
            className: 'bc-price__badge',
            allowedFormats: [],
            value: a.badgeLabel || '',
            placeholder: 'Badge…',
            onChange: function (v) { set({ badgeLabel: v }); },
          }),
          el(RichText, { tagName: 'h3', className: 'bc-price__name', value: a.title || '', placeholder: 'Plan name…', onChange: function (v) { set({ title: v }); } }),
          el('div', { className: 'bc-price__row' },
            el(RichText, { tagName: 'span', className: 'bc-price__val', allowedFormats: [], value: a.price || '$29', onChange: function (v) { set({ price: v }); } }),
            el(RichText, { tagName: 'span', className: 'bc-price__per', allowedFormats: [], value: a.period || '/month', onChange: function (v) { set({ period: v }); } })
          ),
          el('ul', { className: 'bc-price__list' },
            ptRows.map(function (row, idx) {
              return el('li', { key: idx },
                el('span', { 'aria-hidden': 'true' }, '✓ '),
                el(RichText, {
                  tagName: 'span',
                  allowedFormats: [],
                  value: row[0] || '',
                  placeholder: 'Feature…',
                  onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, ptFallback, 1, idx, 0, v) }); },
                }),
                isSelected && ptRows.length > 1 && bcInlineRemoveBtn(function () {
                  set({ itemsText: bcRemoveRow(a.itemsText, ptFallback, 1, idx) });
                }, 'Remove feature')
              );
            }),
            isSelected && el('li', { style: { listStyle: 'none' } },
              bcInlineAddBtn('Add Feature', function () {
                set({ itemsText: bcAddRow(a.itemsText, ptFallback, 1, ['Included feature']) });
              })
            )
          ),
          el('span', { className: 'bc-gk-btn bc-gk-btn--primary' },
            el(RichText, { tagName: 'span', allowedFormats: [], value: a.ctaLabel || 'Choose Plan', onChange: function (v) { set({ ctaLabel: v }); } })
          )
        )
      );
    }

    if (s === 'team-member') {
      var bpTm = useBlockProps({ className: bcWrapClass('bc-team', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          ToolbarGroup && el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: 'Replace Photo',
              onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
            })
          ),
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('article', bpTm,
          MediaUpload
            ? el(MediaUpload, {
                onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
                allowedTypes: ['image'],
                render: function (obj) {
                  return el('img', {
                    className: 'bc-team__img',
                    src: a.imageUrl || 'https://placehold.co/400x400/e2e8f0/0f172a?text=Team',
                    alt: a.title || '',
                    title: 'Click to change portrait photo',
                    style: { cursor: 'pointer' },
                    onClick: obj.open,
                  });
                },
              })
            : el('img', { className: 'bc-team__img', src: a.imageUrl || 'https://placehold.co/400x400/e2e8f0/0f172a?text=Team', alt: a.title || '' }),
          el(RichText, { tagName: 'h3', value: a.title || '', placeholder: 'Full name…', onChange: function (v) { set({ title: v }); } }),
          el(RichText, { tagName: 'p', className: 'bc-team__role', allowedFormats: [], value: a.role || '', placeholder: 'Job title…', onChange: function (v) { set({ role: v }); } }),
          el(RichText, { tagName: 'p', className: 'bc-team__bio', value: a.description || '', placeholder: 'Short bio…', onChange: function (v) { set({ description: v }); } })
        )
      );
    }

    if (s === 'testimonial') {
      var bpTesti = useBlockProps({ className: bcWrapClass('bc-testi', a) });
      var stars = Math.max(1, Math.min(5, Number(a.rating || 5)));
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          ToolbarGroup && el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: a.imageUrl ? 'Replace Avatar' : 'Add Avatar',
              onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
            })
          ),
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('figure', bpTesti,
          el('div', { className: 'bc-testi__stars', 'aria-label': stars + ' out of 5 stars' },
            [1, 2, 3, 4, 5].map(function (n) {
              return el('button', {
                key: n,
                type: 'button',
                className: 'bc-ed-star-btn',
                title: 'Set ' + n + ' star rating',
                onClick: function () { set({ rating: n }); },
              }, n <= stars ? '★' : '☆');
            })
          ),
          el(RichText, { tagName: 'blockquote', value: a.content || '', placeholder: 'Customer quote…', onChange: function (v) { set({ content: v }); } }),
          el('figcaption', null,
            a.imageUrl ? el('img', { className: 'bc-testi__av', src: a.imageUrl, alt: a.title || '' }) : null,
            el('div', null,
              el(RichText, { tagName: 'strong', allowedFormats: [], value: a.title || '', placeholder: 'Author name…', onChange: function (v) { set({ title: v }); } }),
              el(RichText, { tagName: 'span', allowedFormats: [], value: a.role || '', placeholder: 'Role / Company…', onChange: function (v) { set({ role: v }); } })
            )
          )
        )
      );
    }

    if (s === 'fun-fact') {
      var bpFf = useBlockProps({ className: bcWrapClass('bc-ff', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('div', bpFf,
          el('div', { className: 'bc-ff__num', style: { fontVariantNumeric: 'tabular-nums' } },
            el(RichText, { tagName: 'span', allowedFormats: [], value: a.prefix || '', placeholder: '', onChange: function (v) { set({ prefix: v }); } }),
            el(RichText, {
              tagName: 'span',
              allowedFormats: [],
              value: String(a.value !== undefined ? a.value : 1250),
              onChange: function (v) {
                var parsed = parseFloat(String(v).replace(new RegExp('[^0-9.-]', 'g'), ''));
                if (!isNaN(parsed)) set({ value: parsed });
              },
            }),
            el(RichText, { tagName: 'span', allowedFormats: [], value: a.suffix || '', placeholder: '+', onChange: function (v) { set({ suffix: v }); } })
          ),
          el(RichText, { tagName: 'div', className: 'bc-ff__lbl', allowedFormats: [], value: a.title || '', placeholder: 'Metric label…', onChange: function (v) { set({ title: v }); } })
        )
      );
    }

    if (s === 'progress-bar') {
      var pct = Math.max(0, Math.min(100, Number(a.value !== undefined ? a.value : 88)));
      var bpProg = useBlockProps({ className: bcWrapClass('bc-prog', a), style: accentStyle(a) });
      return el('div', bpProg,
        el('div', { className: 'bc-prog__head' },
          el(RichText, { tagName: 'span', allowedFormats: [], value: a.title || '', placeholder: 'Progress label…', onChange: function (v) { set({ title: v }); } }),
          el('span', { className: 'bc-prog__val', style: { fontVariantNumeric: 'tabular-nums' } }, pct + '%')
        ),
        el('div', { className: 'bc-prog__track', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
          el('div', { className: 'bc-prog__fill', style: { width: pct + '%' } })
        )
      );
    }

    if (s === 'donut-progress') {
      var dpct = Math.max(0, Math.min(100, Number(a.value !== undefined ? a.value : 96)));
      var circ = 2 * Math.PI * 42;
      var offset = circ * (1 - dpct / 100);
      var bpDon = useBlockProps({ className: bcWrapClass('bc-donut', a), style: accentStyle(a) });
      return el('div', bpDon,
        el('svg', { viewBox: '0 0 100 100', width: 120, height: 120, 'aria-hidden': 'true' },
          el('circle', { cx: 50, cy: 50, r: 42, className: 'bc-donut__bg' }),
          el('circle', { cx: 50, cy: 50, r: 42, className: 'bc-donut__fg', strokeDasharray: circ.toFixed(2), strokeDashoffset: offset.toFixed(2), transform: 'rotate(-90 50 50)' })
        ),
        el('div', { className: 'bc-donut__val', style: { fontVariantNumeric: 'tabular-nums' } }, dpct + '%'),
        el(RichText, { tagName: 'div', className: 'bc-donut__lbl', allowedFormats: [], value: a.title || '', placeholder: 'Gauge label…', onChange: function (v) { set({ title: v }); } })
      );
    }

    if (s === 'countdown-timer') {
      var cd = bcComputeCountdown(a.targetDate);
      var bpCd = useBlockProps({ className: bcWrapClass('bc-countdown', a), style: accentStyle(a) });
      return el('div', bpCd,
        cd.expired
          ? el('div', { style: { gridColumn: '1 / -1', textAlign: 'center', fontWeight: 600 } }, a.expiryText || 'This event has started.')
          : [
              { k: 'd', lbl: 'Days', v: cd.d },
              { k: 'h', lbl: 'Hours', v: cd.h },
              { k: 'm', lbl: 'Mins', v: cd.m },
              { k: 's', lbl: 'Secs', v: cd.s },
            ].map(function (u) {
              return el('div', { key: u.k, className: 'bc-cd__cell' },
                el('span', { className: 'bc-cd__num', style: { fontVariantNumeric: 'tabular-nums' } }, u.v),
                el('span', { className: 'bc-cd__lbl' }, u.lbl)
              );
            })
      );
    }

    if (s === 'content-ticker') {
      var tkFallback = 'Release 2.2.0 is live|#\\nFast, accessible Gutenberg blocks|#\\nZero external script bloat|#';
      var tkRows = bcParseRows(a.itemsText, tkFallback, 2);
      var bpTk = useBlockProps({ className: bcWrapClass('bc-ticker', a), style: accentStyle(a) });
      return el('div', bpTk,
        el(RichText, {
          tagName: 'span',
          className: 'bc-ticker__badge',
          allowedFormats: [],
          value: a.badgeLabel || 'Latest',
          onChange: function (v) { set({ badgeLabel: v }); },
        }),
        el('div', { className: 'bc-ticker__viewport', style: { display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' } },
          tkRows.map(function (row, idx) {
            return el('span', { key: idx, className: 'bc-ticker__item', style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
              el(RichText, {
                tagName: 'span',
                allowedFormats: [],
                value: row[0] || '',
                placeholder: 'Headline…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, tkFallback, 2, idx, 0, v) }); },
              }),
              isSelected && tkRows.length > 1 && bcInlineRemoveBtn(function () {
                set({ itemsText: bcRemoveRow(a.itemsText, tkFallback, 2, idx) });
              }, 'Remove headline')
            );
          }),
          isSelected && bcInlineAddBtn('Add Headline', function () {
            set({ itemsText: bcAddRow(a.itemsText, tkFallback, 2, ['New announcement', '#']) });
          })
        )
      );
    }

    if (s === 'advanced-search') {
      var bpSr = useBlockProps({ className: bcWrapClass('bc-adv-search', a), style: accentStyle(a) });
      return el('div', bpSr,
        el('div', { className: 'bc-search__row' },
          el('input', {
            type: 'text',
            className: 'bc-search__input',
            value: a.placeholder || '',
            placeholder: 'Type search placeholder text…',
            onChange: function (e) { set({ placeholder: e.target.value }); },
          }),
          el('span', { className: 'bc-gk-btn bc-gk-btn--primary' },
            el(RichText, {
              tagName: 'span',
              allowedFormats: [],
              value: a.buttonLabel || 'Search',
              onChange: function (v) { set({ buttonLabel: v }); },
            })
          )
        )
      );
    }

    if (s === 'header-info') {
      var hiFallback = 'hello@example.com|mailto:hello@example.com\\n+1 (555) 123-4567|tel:+15551234567';
      var hiRows = bcParseRows(a.itemsText, hiFallback, 2);
      var bpHi = useBlockProps({ className: bcWrapClass('bc-header-info', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('div', bpHi,
          hiRows.map(function (row, idx) {
            return el('span', { key: idx, style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
              el(RichText, {
                tagName: 'span',
                allowedFormats: [],
                value: row[0] || '',
                placeholder: 'Contact info…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, hiFallback, 2, idx, 0, v) }); },
              }),
              isSelected && hiRows.length > 1 && bcInlineRemoveBtn(function () {
                set({ itemsText: bcRemoveRow(a.itemsText, hiFallback, 2, idx) });
              }, 'Remove item')
            );
          }),
          isSelected && bcInlineAddBtn('Add Item', function () {
            set({ itemsText: bcAddRow(a.itemsText, hiFallback, 2, ['New Location', '']) });
          })
        )
      );
    }

    if (s === 'social-icons') {
      var siFallback = 'X|https://x.com\\nLinkedIn|https://linkedin.com\\nGitHub|https://github.com';
      var siRows = bcParseRows(a.itemsText, siFallback, 2);
      var bpSi = useBlockProps({ className: bcWrapClass('bc-social-icons', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('div', bpSi,
          siRows.map(function (row, idx) {
            return el('span', { key: idx, className: 'bc-social-icons__a', style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
              el(RichText, {
                tagName: 'span',
                allowedFormats: [],
                value: row[0] || '',
                placeholder: 'Network…',
                onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, siFallback, 2, idx, 0, v) }); },
              }),
              isSelected && siRows.length > 1 && bcInlineRemoveBtn(function () {
                set({ itemsText: bcRemoveRow(a.itemsText, siFallback, 2, idx) });
              }, 'Remove network')
            );
          }),
          isSelected && bcInlineAddBtn('Add Profile', function () {
            set({ itemsText: bcAddRow(a.itemsText, siFallback, 2, ['YouTube', 'https://youtube.com']) });
          })
        )
      );
    }

    if (s === 'social-share') {
      var bpSs = useBlockProps({ className: bcWrapClass('bc-share', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && el(BlockControls, null,
          el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } })
        ),
        el('div', bpSs,
          ['X', 'LinkedIn', 'Facebook', 'Email', 'Copy Link'].map(function (lbl) {
            return el('span', { key: lbl, className: 'bc-share__btn' }, lbl);
          })
        )
      );
    }

    if (s === 'table-builder') {
      var tbFallback = 'Feature|Free|Pro\\nBlocks|10|59\\nPerformance|Core|Full';
      var tbRows = bcParseRows(a.itemsText, tbFallback, 1);
      var colCount = tbRows.reduce(function (mx, r) { return Math.max(mx, r.length); }, 2);
      var normRows = tbRows.map(function (r) {
        var cp = r.slice();
        while (cp.length < colCount) cp.push('');
        return cp;
      });
      var headRow = normRows[0] || ['Column 1', 'Column 2'];
      var bodyRows = normRows.slice(1);
      var bpTb = useBlockProps({ className: bcWrapClass('bc-table-wrap', a) });
      var commitTable = function (nextRows) {
        set({ itemsText: bcSerializeRows(nextRows) });
      };
      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(ToolbarButton, {
              onClick: function () {
                var empty = [];
                for (var c = 0; c < colCount; c++) empty.push('Cell');
                commitTable(normRows.concat([empty]));
              },
            }, '+ Row'),
            el(ToolbarButton, {
              onClick: function () {
                commitTable(normRows.map(function (r, ri) { return r.concat([ri === 0 ? 'Column ' + (colCount + 1) : 'Value']); }));
              },
            }, '+ Column'),
            el(ToolbarButton, {
              isPressed: Boolean(a.sortable),
              onClick: function () { set({ sortable: !a.sortable }); },
            }, 'Sortable')
          )
        ),
        el('div', bpTb,
          el('table', null,
            el('thead', null,
              el('tr', null,
                headRow.map(function (cell, ci) {
                  return el('th', { key: ci },
                    el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' } },
                      el(RichText, {
                        tagName: 'span',
                        allowedFormats: [],
                        value: cell,
                        placeholder: 'Header…',
                        onChange: function (v) {
                          var cp = normRows.map(function (r) { return r.slice(); });
                          cp[0][ci] = v;
                          commitTable(cp);
                        },
                      }),
                      a.sortable && el('span', { 'aria-hidden': 'true', style: { opacity: 0.5 } }, '⇅'),
                      isSelected && colCount > 1 && bcInlineRemoveBtn(function () {
                        commitTable(normRows.map(function (r) { var x = r.slice(); x.splice(ci, 1); return x; }));
                      }, 'Remove column')
                    )
                  );
                })
              )
            ),
            el('tbody', null,
              bodyRows.map(function (r, ri) {
                return el('tr', { key: ri },
                  r.map(function (cell, ci) {
                    return el('td', { key: ci },
                      el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' } },
                        el(RichText, {
                          tagName: 'span',
                          allowedFormats: ['core/bold', 'core/italic'],
                          value: cell,
                          placeholder: 'Value…',
                          onChange: function (v) {
                            var cp = normRows.map(function (row) { return row.slice(); });
                            cp[ri + 1][ci] = v;
                            commitTable(cp);
                          },
                        }),
                        isSelected && ci === r.length - 1 && bodyRows.length > 1 && bcInlineRemoveBtn(function () {
                          var cp = normRows.slice();
                          cp.splice(ri + 1, 1);
                          commitTable(cp);
                        }, 'Remove row')
                      )
                    );
                  })
                );
              })
            )
          )
        )
      );
    }

    if (s === 'chart') {
      var cType = a.chartType || 'bar';
      var chFallback = 'Q1|42\\nQ2|68\\nQ3|84\\nQ4|96';
      var chRows = bcParseRows(a.itemsText, chFallback, 2);
      var chData = chRows.map(function (r) {
        return { label: r[0] || '', value: Math.max(0, parseFloat(r[1]) || 0) };
      });
      var maxVal = chData.reduce(function (m, d) { return Math.max(m, d.value); }, 1);
      var palette = [a.accentColor || '#2563eb', '#0d9488', '#7c3aed', '#ea580c', '#16a34a', '#0284c7'];
      var svgChildren = [];
      if (cType === 'bar') {
        var step = 320 / Math.max(1, chData.length);
        var bw = Math.max(14, step * 0.6);
        chData.forEach(function (d, i) {
          var bh = (d.value / maxVal) * 120;
          var x = 40 + (i * step) + (step - bw) / 2;
          var y = 145 - bh;
          svgChildren.push(el('rect', { key: 'r' + i, x: x, y: y, width: bw, height: bh, rx: 4, fill: palette[i % palette.length] }));
          svgChildren.push(el('text', { key: 't' + i, x: x + bw / 2, y: 162, textAnchor: 'middle', fontSize: 11, fill: '#475569' }, d.label));
        });
      } else if (cType === 'line') {
        var pts = [];
        var cnt = chData.length;
        chData.forEach(function (d, i) {
          var x = cnt > 1 ? 45 + (i * (300 / (cnt - 1))) : 195;
          var y = 140 - ((d.value / maxVal) * 115);
          pts.push(x.toFixed(1) + ',' + y.toFixed(1));
          svgChildren.push(el('circle', { key: 'c' + i, cx: x, cy: y, r: 4, fill: palette[0] }));
          svgChildren.push(el('text', { key: 't' + i, x: x, y: 162, textAnchor: 'middle', fontSize: 11, fill: '#475569' }, d.label));
        });
        svgChildren.unshift(el('polyline', { key: 'pl', fill: 'none', stroke: palette[0], strokeWidth: 2.5, points: pts.join(' ') }));
      } else {
        var sum = Math.max(1, chData.reduce(function (acc, d) { return acc + d.value; }, 0));
        var accLen = 0;
        var pCirc = 2 * Math.PI * 52;
        chData.forEach(function (d, i) {
          var len = (d.value / sum) * pCirc;
          var c = palette[i % palette.length];
          svgChildren.push(el('circle', {
            key: 'p' + i,
            cx: 110,
            cy: 88,
            r: 52,
            fill: 'none',
            stroke: c,
            strokeWidth: 24,
            strokeDasharray: len.toFixed(2) + ' ' + pCirc.toFixed(2),
            strokeDashoffset: (-accLen).toFixed(2),
            transform: 'rotate(-90 110 88)',
          }));
          accLen += len;
          svgChildren.push(el('text', { key: 'l' + i, x: 210, y: 38 + (i * 22), fontSize: 12, fill: '#334155' }, '■ ' + d.label + ' (' + d.value + ')'));
        });
      }
      var bpCh = useBlockProps({ className: bcWrapClass('bc-chart', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            ['bar', 'line', 'pie'].map(function (ct) {
              return el(ToolbarButton, {
                key: ct,
                isPressed: cType === ct,
                onClick: function () { set({ chartType: ct }); },
              }, ct.charAt(0).toUpperCase() + ct.slice(1));
            })
          )
        ),
        el('figure', bpCh,
          el(RichText, { tagName: 'figcaption', allowedFormats: [], value: a.title || '', placeholder: 'Chart title…', onChange: function (v) { set({ title: v }); } }),
          el('svg', { viewBox: '0 0 380 180', role: 'img', 'aria-label': a.title || 'Chart' }, svgChildren)
        )
      );
    }

    if (s === 'product-review') {
      var prCritFb = 'Build Quality|9.2\\nPerformance|9.5\\nEase of Use|9.0\\nValue|8.8';
      var prProsFb = 'Fast, clean semantic output\\nZero external runtime bloat';
      var prConsFb = 'Requires WordPress 6.6 or newer';
      var crits = bcParseRows(a.itemsText, prCritFb, 2);
      var pros = bcParseRows(a.prosText, prProsFb, 1);
      var cons = bcParseRows(a.consText, prConsFb, 1);
      var avgScore = crits.length > 0
        ? (crits.reduce(function (sum, r) { return sum + Math.max(0, Math.min(10, parseFloat(r[1]) || 0)); }, 0) / crits.length).toFixed(1)
        : '9.0';
      var bpPr = useBlockProps({ className: bcWrapClass('bc-pr', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: a.imageUrl ? 'Replace Image' : 'Add Product Image',
              onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
            }),
            el(BcLinkToolbarButton, { label: 'Buy / Affiliate URL', url: a.url, onChange: function (v) { set({ url: v }); } })
          )
        ),
        el('article', bpPr,
          el('div', { className: 'bc-pr__head' },
            a.imageUrl && el('img', { className: 'bc-pr__img', src: a.imageUrl, alt: a.title || '' }),
            el('div', { className: 'bc-pr__meta' },
              el(RichText, { tagName: 'h3', value: a.title || '', placeholder: 'Product name…', onChange: function (v) { set({ title: v }); } }),
              el(RichText, { tagName: 'div', className: 'bc-pr__price', allowedFormats: [], value: a.price || '', placeholder: '$49', onChange: function (v) { set({ price: v }); } }),
              el(RichText, { tagName: 'p', value: a.description || '', placeholder: 'Summary verdict…', onChange: function (v) { set({ description: v }); } })
            ),
            el('div', { className: 'bc-pr__score' },
              el('span', { className: 'bc-pr__score-num' }, avgScore),
              el('span', { className: 'bc-pr__score-sub' }, '/ 10')
            )
          ),
          el('div', { className: 'bc-pr__crits' },
            crits.map(function (r, idx) {
              var sc = Math.max(0, Math.min(10, parseFloat(r[1]) || 0));
              return el('div', { key: idx },
                el('div', { className: 'bc-pr__crit-row' },
                  el(RichText, {
                    tagName: 'span',
                    allowedFormats: [],
                    value: r[0] || '',
                    placeholder: 'Criterion…',
                    onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, prCritFb, 2, idx, 0, v) }); },
                  }),
                  el('span', { className: 'bc-pr__crit-val', style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
                    el(RichText, {
                      tagName: 'span',
                      allowedFormats: [],
                      value: r[1] || '9.0',
                      onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, prCritFb, 2, idx, 1, v) }); },
                    }),
                    '/10',
                    isSelected && crits.length > 1 && bcInlineRemoveBtn(function () {
                      set({ itemsText: bcRemoveRow(a.itemsText, prCritFb, 2, idx) });
                    }, 'Remove criterion')
                  )
                ),
                el('div', { className: 'bc-pr__bar' },
                  el('div', { className: 'bc-pr__fill', style: { width: (sc * 10) + '%' } })
                )
              );
            }),
            isSelected && bcInlineAddBtn('Add Criterion', function () {
              set({ itemsText: bcAddRow(a.itemsText, prCritFb, 2, ['Design', '9.0']) });
            })
          ),
          el('div', { className: 'bc-pr__pc' },
            el('div', { className: 'bc-pr__pros' },
              el('h4', null, 'Pros'),
              el('ul', null,
                pros.map(function (r, idx) {
                  return el('li', { key: idx },
                    el('span', null, '+ '),
                    el(RichText, {
                      tagName: 'span',
                      allowedFormats: [],
                      value: r[0] || '',
                      onChange: function (v) { set({ prosText: bcUpdateRowCell(a.prosText, prProsFb, 1, idx, 0, v) }); },
                    }),
                    isSelected && pros.length > 1 && bcInlineRemoveBtn(function () {
                      set({ prosText: bcRemoveRow(a.prosText, prProsFb, 1, idx) });
                    }, 'Remove pro')
                  );
                }),
                isSelected && el('li', null, bcInlineAddBtn('Add Pro', function () {
                  set({ prosText: bcAddRow(a.prosText, prProsFb, 1, ['Key strength']) });
                }))
              )
            ),
            el('div', { className: 'bc-pr__cons' },
              el('h4', null, 'Cons'),
              el('ul', null,
                cons.map(function (r, idx) {
                  return el('li', { key: idx },
                    el('span', null, '− '),
                    el(RichText, {
                      tagName: 'span',
                      allowedFormats: [],
                      value: r[0] || '',
                      onChange: function (v) { set({ consText: bcUpdateRowCell(a.consText, prConsFb, 1, idx, 0, v) }); },
                    }),
                    isSelected && cons.length > 1 && bcInlineRemoveBtn(function () {
                      set({ consText: bcRemoveRow(a.consText, prConsFb, 1, idx) });
                    }, 'Remove con')
                  );
                }),
                isSelected && el('li', null, bcInlineAddBtn('Add Con', function () {
                  set({ consText: bcAddRow(a.consText, prConsFb, 1, ['Trade-off']) });
                }))
              )
            )
          ),
          el('div', { className: 'bc-pr__foot' },
            el('span', { className: 'bc-gk-btn bc-gk-btn--primary' },
              el(RichText, { tagName: 'span', allowedFormats: [], value: a.ctaLabel || 'Check Price', onChange: function (v) { set({ ctaLabel: v }); } })
            )
          )
        )
      );
    }

    if (s === 'review-comparison') {
      var rcFb = 'BlockCraft Pro|Best Overall|4.9|$49/yr|59 native blocks, zero bloat|Get Started|#\\nStandard Suite|Budget Pick|4.4|$29/yr|Core blocks and global styles|View Plan|#';
      var rcRows = bcParseRows(a.itemsText, rcFb, 7);
      var bpRc = useBlockProps({ className: bcWrapClass('bc-rc', a), style: accentStyle(a) });
      return el('div', bpRc,
        el(RichText, { tagName: 'h3', className: 'bc-rc__title', value: a.title || '', placeholder: 'Comparison heading…', onChange: function (v) { set({ title: v }); } }),
        el('div', { className: 'bc-table-wrap' },
          el('table', { className: 'bc-rc__table' },
            el('thead', null,
              el('tr', null,
                ['Product', 'Rating', 'Price', 'Highlights', 'Action'].map(function (h) { return el('th', { key: h }, h); })
              )
            ),
            el('tbody', null,
              rcRows.map(function (r, idx) {
                return el('tr', { key: idx },
                  el('td', null,
                    el(RichText, { tagName: 'strong', allowedFormats: [], value: r[0] || '', onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, rcFb, 7, idx, 0, v) }); } }),
                    el(RichText, { tagName: 'div', className: 'bc-rc__tag', allowedFormats: [], value: r[1] || '', placeholder: 'Badge…', onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, rcFb, 7, idx, 1, v) }); } })
                  ),
                  el('td', { style: { fontVariantNumeric: 'tabular-nums' } },
                    '★ ',
                    el(RichText, { tagName: 'span', allowedFormats: [], value: r[2] || '4.8', onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, rcFb, 7, idx, 2, v) }); } })
                  ),
                  el('td', { className: 'bc-rc__price' },
                    el(RichText, { tagName: 'span', allowedFormats: [], value: r[3] || '', onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, rcFb, 7, idx, 3, v) }); } })
                  ),
                  el('td', null,
                    el(RichText, { tagName: 'span', allowedFormats: [], value: r[4] || '', onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, rcFb, 7, idx, 4, v) }); } })
                  ),
                  el('td', null,
                    el('div', { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
                      el('span', { className: 'bc-gk-btn bc-gk-btn--primary', style: { minHeight: '32px', padding: '4px 10px', fontSize: '12px' } },
                        el(RichText, { tagName: 'span', allowedFormats: [], value: r[5] || 'View', onChange: function (v) { set({ itemsText: bcUpdateRowCell(a.itemsText, rcFb, 7, idx, 5, v) }); } })
                      ),
                      isSelected && rcRows.length > 1 && bcInlineRemoveBtn(function () {
                        set({ itemsText: bcRemoveRow(a.itemsText, rcFb, 7, idx) });
                      }, 'Remove product')
                    )
                  )
                );
              })
            )
          )
        ),
        isSelected && el('div', { className: 'bc-ed-inline-foot' },
          bcInlineAddBtn('Add Product', function () {
            set({ itemsText: bcAddRow(a.itemsText, rcFb, 7, ['Option', 'Pick', '4.7', '$39/yr', 'Fast & clean', 'View', '#']) });
          })
        )
      );
    }

    if (s === 'stripe-checkout') {
      var bpSt = useBlockProps({ className: bcWrapClass('bc-stripe', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcLinkToolbarButton, {
              label: 'Stripe Payment Link',
              placeholder: 'https://buy.stripe.com/...',
              url: a.url,
              onChange: function (v) { set({ url: v }); },
            })
          )
        ),
        el('div', bpSt,
          el('div', { className: 'bc-stripe__info' },
            el(RichText, { tagName: 'h3', value: a.title || '', placeholder: 'Product / Offer title…', onChange: function (v) { set({ title: v }); } }),
            el(RichText, { tagName: 'p', value: a.description || '', placeholder: 'Offer description…', onChange: function (v) { set({ description: v }); } })
          ),
          el('div', { className: 'bc-stripe__act' },
            el('div', { className: 'bc-stripe__price' },
              el(RichText, { tagName: 'strong', allowedFormats: [], value: a.price || '$49', onChange: function (v) { set({ price: v }); } }),
              ' ',
              el(RichText, { tagName: 'span', allowedFormats: [], value: a.period || 'one-time', onChange: function (v) { set({ period: v }); } })
            ),
            el('span', { className: 'bc-gk-btn bc-gk-btn--primary' },
              el(RichText, { tagName: 'span', allowedFormats: [], value: a.ctaLabel || 'Buy Now with Stripe', onChange: function (v) { set({ ctaLabel: v }); } })
            )
          )
        )
      );
    }

    // =========================================================================
    // 10 NEW ESSENTIAL BLOCKS NATIVE / INNERBLOCKS CANVAS RENDERERS
    // =========================================================================
    if (s === 'row') {
      var rLayout = a.columnLayout || '50-50';
      var rGap = Number(a.gap !== undefined ? a.gap : 24);
      var rPad = Number(a.padding !== undefined ? a.padding : 20);
      var rMaxW = Number(a.maxWidth || 1200);
      var rAlign = a.verticalAlign || 'stretch';
      var rStyle = {
        '--bc-row-gap': rGap + 'px',
        maxWidth: rMaxW + 'px',
        padding: rPad + 'px',
        alignItems: rAlign,
      };
      var rCls = bcWrapClass('bc-eb-row bc-eb-row--' + rLayout + (a.stackOnMobile !== false ? ' is-stack-mobile' : ''), a);
      var rToolbar = BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
        el(ToolbarGroup, null,
          [
            ['100', '1 Col'],
            ['50-50', '50/50'],
            ['33-33-33', '3 Col'],
            ['25-75', '25/75'],
            ['25-25-25-25', '4 Col'],
          ].map(function (opt) {
            return el(ToolbarButton, {
              key: opt[0],
              isPressed: rLayout === opt[0],
              onClick: function () { set({ columnLayout: opt[0] }); },
            }, opt[1]);
          })
        )
      );
      if (useInnerBlocksProps) {
        var rBp = useBlockProps({ className: rCls + ' is-empty-el', style: rStyle });
        var rInner = useInnerBlocksProps(rBp, {
          templateLock: false,
          renderAppender: InnerBlocks && InnerBlocks.ButtonBlockAppender ? InnerBlocks.ButtonBlockAppender : undefined,
        });
        return el(Fragment, null, rToolbar, el('div', rInner));
      }
      var rBp2 = useBlockProps({ className: rCls + ' is-empty-el', style: rStyle });
      return el(Fragment, null, rToolbar, el('div', rBp2, InnerBlocks && el(InnerBlocks)));
    }

    if (s === 'flex-container') {
      var fStyle = {
        flexDirection: a.direction || 'row',
        flexWrap: a.wrap || 'wrap',
        justifyContent: a.justifyContent || 'flex-start',
        alignItems: a.alignItems || 'center',
        gap: Number(a.gap !== undefined ? a.gap : 16) + 'px',
        padding: Number(a.padding !== undefined ? a.padding : 20) + 'px',
        minHeight: Number(a.minHeight || 0) > 0 ? Number(a.minHeight) + 'px' : undefined,
      };
      var fCls = bcWrapClass('bc-eb-flex', a);
      var fToolbar = BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
        el(ToolbarGroup, null,
          el(ToolbarButton, { isPressed: (a.direction || 'row') === 'row', onClick: function () { set({ direction: 'row' }); } }, 'Row'),
          el(ToolbarButton, { isPressed: a.direction === 'column', onClick: function () { set({ direction: 'column' }); } }, 'Column')
        ),
        el(ToolbarGroup, null,
          el(ToolbarButton, { isPressed: a.justifyContent === 'flex-start', onClick: function () { set({ justifyContent: 'flex-start' }); } }, 'Start'),
          el(ToolbarButton, { isPressed: a.justifyContent === 'center', onClick: function () { set({ justifyContent: 'center' }); } }, 'Center'),
          el(ToolbarButton, { isPressed: a.justifyContent === 'space-between', onClick: function () { set({ justifyContent: 'space-between' }); } }, 'Between')
        )
      );
      if (useInnerBlocksProps) {
        var fBp = useBlockProps({ className: fCls + ' is-empty-el', style: fStyle });
        var fInner = useInnerBlocksProps(fBp, {
          templateLock: false,
          renderAppender: InnerBlocks && InnerBlocks.ButtonBlockAppender ? InnerBlocks.ButtonBlockAppender : undefined,
        });
        return el(Fragment, null, fToolbar, el('div', fInner));
      }
      var fBp2 = useBlockProps({ className: fCls + ' is-empty-el', style: fStyle });
      return el(Fragment, null, fToolbar, el('div', fBp2, InnerBlocks && el(InnerBlocks)));
    }

    if (s === 'call-to-action') {
      var bpCta = useBlockProps({ className: bcWrapClass('bc-eb-cta', a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcAlignToolbar, { value: a.textAlign, onChange: function (v) { set({ textAlign: v }); } }),
            el(BcLinkToolbarButton, { label: 'Primary Button URL', url: a.btnUrl, onChange: function (v) { set({ btnUrl: v }); } })
          )
        ),
        el('section', bpCta,
          el('div', { className: 'bc-eb-cta__body' },
            el(RichText, { tagName: 'span', className: 'bc-eb-cta__badge', allowedFormats: [], value: a.badge || '', placeholder: 'Eyebrow badge…', onChange: function (v) { set({ badge: v }); } }),
            el(RichText, { tagName: 'h3', className: 'bc-eb-cta__title', value: a.title || '', placeholder: 'Call to Action headline…', onChange: function (v) { set({ title: v }); } }),
            el(RichText, { tagName: 'p', className: 'bc-eb-cta__desc', value: a.description || '', placeholder: 'Supporting conversion copy…', onChange: function (v) { set({ description: v }); } })
          ),
          el('div', { className: 'bc-eb-cta__acts' },
            el('span', { className: 'bc-eb-cta__btn' },
              el(RichText, { tagName: 'span', allowedFormats: [], value: a.btnText || 'Get Started', placeholder: 'Button label…', onChange: function (v) { set({ btnText: v }); } })
            ),
            (a.secondaryBtnText || isSelected) && el('span', { className: 'bc-eb-cta__btn bc-eb-cta__btn--sec' },
              el(RichText, { tagName: 'span', allowedFormats: [], value: a.secondaryBtnText || '', placeholder: 'Secondary CTA…', onChange: function (v) { set({ secondaryBtnText: v }); } })
            )
          )
        )
      );
    }

    if (s === 'notice') {
      var nType = a.noticeType || 'info';
      var nIcons = { info: 'ℹ', success: '✓', warning: '⚠', danger: '!' };
      var bpNot = useBlockProps({ className: bcWrapClass('bc-eb-notice bc-eb-notice--' + nType, a), style: accentStyle(a) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && ToolbarButton && el(BlockControls, null,
          el(ToolbarGroup, null,
            ['info', 'success', 'warning', 'danger'].map(function (vt) {
              return el(ToolbarButton, {
                key: vt,
                isPressed: nType === vt,
                onClick: function () { set({ noticeType: vt }); },
              }, vt.charAt(0).toUpperCase() + vt.slice(1));
            })
          )
        ),
        el('div', bpNot,
          a.showIcon !== false && el('span', { className: 'bc-eb-notice__ico', 'aria-hidden': 'true' }, nIcons[nType] || 'ℹ'),
          el('div', { className: 'bc-eb-notice__body' },
            el(RichText, { tagName: 'p', className: 'bc-eb-notice__title', value: a.title || '', placeholder: 'Notice title…', onChange: function (v) { set({ title: v }); } }),
            el(RichText, { tagName: 'p', className: 'bc-eb-notice__msg', value: a.message || '', placeholder: 'Write announcement details…', onChange: function (v) { set({ message: v }); } })
          ),
          a.dismissible !== false && el('span', { className: 'bc-eb-notice__close', 'aria-hidden': 'true' }, '×')
        )
      );
    }

    if (s === 'interactive-promo') {
      var pEff = a.effect || 'apollo';
      var pH = Number(a.height || 320);
      var bpPr = useBlockProps({ className: bcWrapClass('bc-eb-promo bc-eb-promo--' + pEff, a), style: accentStyle(a, { height: pH + 'px' }) });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: a.imageUrl ? 'Replace Promo Image' : 'Select Promo Image',
              onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
            }),
            el(BcLinkToolbarButton, { label: 'Promo Link URL', url: a.url, onChange: function (v) { set({ url: v }); } })
          )
        ),
        !a.imageUrl && MediaPlaceholder
          ? el('div', bpPr,
              el(MediaPlaceholder, {
                icon: 'format-image',
                labels: { title: 'Interactive Promo Image', instructions: 'Upload or pick an image for this hover-reveal promo card.' },
                allowedTypes: ['image'],
                accept: 'image/*',
                onSelect: function (m) { if (m && m.url) set({ imageUrl: m.url }); },
              })
            )
          : el('div', bpPr,
              a.imageUrl && el('img', { className: 'bc-eb-promo__img', src: a.imageUrl, alt: '' }),
              el('div', { className: 'bc-eb-promo__overlay' },
                el(RichText, { tagName: 'h3', className: 'bc-eb-promo__title', value: a.title || '', placeholder: 'Promo title…', onChange: function (v) { set({ title: v }); } }),
                el(RichText, { tagName: 'p', className: 'bc-eb-promo__desc', value: a.description || '', placeholder: 'Hover reveal caption…', onChange: function (v) { set({ description: v }); } })
              )
            )
      );
    }

    if (s === 'interactive-cards') {
      var icFb = '01|Lightning Performance|Modular assets load strictly on demand.|Explore|#\\n02|Responsive Design|Fine-tune Desktop, Tablet, and Mobile layouts.|Customize|#\\n03|Visual Presets|Switch Essential Blocks layouts effortlessly.|Preview|#';
      var icRows = bcParseRows(a.items, icFb, 5);
      var bpIc = useBlockProps({
        className: bcWrapClass('bc-eb-icards bc-eb-icards--' + (a.hoverEffect || 'lift'), a),
        style: accentStyle(a, { '--bc-cols': String(a.columns || 3) }),
      });
      return el(Fragment, null,
        el('div', bpIc,
          icRows.map(function (r, idx) {
            return el('article', { key: idx, className: 'bc-eb-icard' },
              el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
                el(RichText, { tagName: 'span', className: 'bc-eb-icard__badge', allowedFormats: [], value: r[0] || '', placeholder: '01', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, icFb, 5, idx, 0, v) }); } }),
                isSelected && icRows.length > 1 && bcInlineRemoveBtn(function () { set({ items: bcRemoveRow(a.items, icFb, 5, idx) }); }, 'Remove card')
              ),
              el(RichText, { tagName: 'h3', className: 'bc-eb-icard__title', value: r[1] || '', placeholder: 'Card title…', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, icFb, 5, idx, 1, v) }); } }),
              el(RichText, { tagName: 'p', className: 'bc-eb-icard__desc', value: r[2] || '', placeholder: 'Card summary…', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, icFb, 5, idx, 2, v) }); } }),
              el('span', { className: 'bc-eb-icard__cta' },
                el(RichText, { tagName: 'span', allowedFormats: [], value: r[3] || 'Learn More', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, icFb, 5, idx, 3, v) }); } }),
                ' →'
              )
            );
          })
        ),
        isSelected && el('div', { className: 'bc-ed-inline-foot' },
          bcInlineAddBtn('Add Card', function () {
            set({ items: bcAddRow(a.items, icFb, 5, ['0' + (icRows.length + 1), 'New Feature', 'Highlight a core benefit.', 'Learn More', '#']) });
          })
        )
      );
    }

    if (s === 'parallax-slider') {
      var psFb = 'Craft Extraordinary Layouts|Layered parallax slides with crisp typography.|Start Building|#|\\nBuilt for WordPress 7.2|Native Block API v3 editing with zero bloat.|Explore|#|';
      var psRows = bcParseRows(a.slides, psFb, 5);
      var curPs = Math.min(activeIdx, Math.max(0, psRows.length - 1));
      var curSlide = psRows[curPs] || ['Slide Headline', 'Subtitle', 'Explore', '#', ''];
      var psBg = curSlide[4] ? { backgroundImage: 'url(' + curSlide[4] + ')' } : { background: 'linear-gradient(135deg,#0f172a,#1e3a8a)' };
      var bpPs = useBlockProps({
        className: bcWrapClass('bc-eb-pslider', a),
        style: accentStyle(a, { height: Number(a.height || 420) + 'px' }),
      });
      return el(Fragment, null,
        BlockControls && ToolbarGroup && el(BlockControls, null,
          el(ToolbarGroup, null,
            el(BcMediaToolbarButton, {
              label: 'Slide Background Image',
              onSelect: function (m) { if (m && m.url) set({ slides: bcUpdateRowCell(a.slides, psFb, 5, curPs, 4, m.url) }); },
            }),
            el(BcLinkToolbarButton, {
              label: 'Slide Button URL',
              url: curSlide[3] || '#',
              onChange: function (v) { set({ slides: bcUpdateRowCell(a.slides, psFb, 5, curPs, 3, v) }); },
            })
          )
        ),
        el('div', bpPs,
          el('div', { className: 'bc-eb-pslider__slide', style: Object.assign({ height: '100%' }, psBg) },
            el('div', { className: 'bc-eb-pslider__inner' },
              el(RichText, { tagName: 'h3', className: 'bc-eb-pslider__title', value: curSlide[0] || '', placeholder: 'Slide headline…', onChange: function (v) { set({ slides: bcUpdateRowCell(a.slides, psFb, 5, curPs, 0, v) }); } }),
              el(RichText, { tagName: 'p', className: 'bc-eb-pslider__sub', value: curSlide[1] || '', placeholder: 'Slide subtitle…', onChange: function (v) { set({ slides: bcUpdateRowCell(a.slides, psFb, 5, curPs, 1, v) }); } }),
              el('span', { className: 'bc-eb-cta__btn' },
                el(RichText, { tagName: 'span', allowedFormats: [], value: curSlide[2] || 'Explore', onChange: function (v) { set({ slides: bcUpdateRowCell(a.slides, psFb, 5, curPs, 2, v) }); } })
              )
            )
          ),
          a.showArrows !== false && psRows.length > 1 && el('button', { type: 'button', className: 'bc-eb-pslider__nav bc-eb-pslider__nav--prev', onClick: function () { setActiveIdx((curPs - 1 + psRows.length) % psRows.length); } }, '‹'),
          a.showArrows !== false && psRows.length > 1 && el('button', { type: 'button', className: 'bc-eb-pslider__nav bc-eb-pslider__nav--next', onClick: function () { setActiveIdx((curPs + 1) % psRows.length); } }, '›'),
          a.showDots !== false && psRows.length > 1 && el('div', { className: 'bc-eb-pslider__dots' },
            psRows.map(function (_r, di) {
              return el('button', { key: di, type: 'button', className: 'bc-eb-pslider__dot' + (di === curPs ? ' is-active' : ''), onClick: function () { setActiveIdx(di); } });
            })
          )
        ),
        isSelected && el('div', { className: 'bc-ed-inline-foot' },
          bcInlineAddBtn('Add Slide', function () {
            set({ slides: bcAddRow(a.slides, psFb, 5, ['Slide ' + (psRows.length + 1), 'Supporting subtitle copy.', 'Explore', '#', '']) });
            setActiveIdx(psRows.length);
          }),
          psRows.length > 1 && el(Button, {
            variant: 'tertiary',
            size: 'small',
            isDestructive: true,
            onClick: function () {
              set({ slides: bcRemoveRow(a.slides, psFb, 5, curPs) });
              setActiveIdx(Math.max(0, curPs - 1));
            },
          }, 'Remove Slide ' + (curPs + 1))
        )
      );
    }

    if (s === 'table-of-contents') {
      var tocLevels = String(a.headingLevels || 'h2,h3').toLowerCase().split(',');
      var tocItems = [];
      try {
        if (wp.data && wp.data.select) {
          var be = wp.data.select('core/block-editor');
          var walkBlocks = function (list) {
            (list || []).forEach(function (blk) {
              if (blk.name === 'core/heading') {
                var lvl = 'h' + (blk.attributes && blk.attributes.level ? blk.attributes.level : 2);
                var txt = String((blk.attributes && blk.attributes.content) || '').replace(new RegExp('<[^>]+>', 'g'), '').trim();
                if (txt && tocLevels.indexOf(lvl) !== -1) tocItems.push({ level: lvl, text: txt });
              } else if (blk.name && blk.name.indexOf('/text') !== -1) {
                var tag = String((blk.attributes && blk.attributes.tagName) || '').toLowerCase();
                var txt2 = String((blk.attributes && blk.attributes.content) || '').replace(new RegExp('<[^>]+>', 'g'), '').trim();
                if (txt2 && tocLevels.indexOf(tag) !== -1) tocItems.push({ level: tag, text: txt2 });
              }
              if (blk.innerBlocks && blk.innerBlocks.length) walkBlocks(blk.innerBlocks);
            });
          };
          if (be && typeof be.getBlocks === 'function') walkBlocks(be.getBlocks());
        }
      } catch (_e) {}
      if (tocItems.length === 0) {
        tocItems = [
          { level: 'h2', text: 'Introduction & Overview' },
          { level: 'h3', text: 'Key Features' },
          { level: 'h2', text: 'Getting Started' },
        ];
      }
      var listTag = (a.listStyle || 'numbered') === 'numbered' ? 'ol' : 'ul';
      var bpToc = useBlockProps({ className: bcWrapClass('bc-eb-toc', a), style: accentStyle(a) });
      return el('nav', bpToc,
        el('div', { className: 'bc-eb-toc__head' },
          el(RichText, { tagName: 'h3', className: 'bc-eb-toc__title', allowedFormats: [], value: a.title || 'Table of Contents', onChange: function (v) { set({ title: v }); } }),
          a.collapsible !== false && el('button', { type: 'button', className: 'bc-eb-toc__toggle', onClick: function () { setToggleFlag(!toggleFlag); } }, toggleFlag ? 'Show' : 'Hide')
        ),
        !toggleFlag && el(listTag, { className: 'bc-eb-toc__list bc-eb-toc__list--' + (a.listStyle || 'numbered') },
          tocItems.map(function (it, idx) {
            var indent = Math.max(0, (parseInt(it.level.replace('h', ''), 10) || 2) - 2) * 14;
            return el('li', { key: idx, style: indent ? { marginLeft: indent + 'px' } : undefined },
              el('a', { href: '#toc-' + idx, onClick: function (e) { e.preventDefault(); } }, it.text)
            );
          })
        )
      );
    }

    if (s === 'testimonial-slider') {
      var tsFb = 'Elena Rostova|VP of Design|Switching to BlockCraft Essential Blocks cut our page-building time in half.|5|\\nMarcus Vance|Founder|The 3-tab Inspector and style presets make our team unstoppable.|5|';
      var tsRows = bcParseRows(a.items, tsFb, 5);
      var bpTs = useBlockProps({
        className: bcWrapClass('bc-eb-slider', a),
        style: accentStyle(a, { '--bc-slides': String(a.slidesToShow || 2) }),
      });
      return el(Fragment, null,
        el('div', bpTs,
          el('div', { className: 'bc-eb-slider__track' },
            tsRows.map(function (r, idx) {
              var stars = Math.max(1, Math.min(5, parseInt(r[3] || '5', 10) || 5));
              return el('article', { key: idx, className: 'bc-eb-slider__item bc-eb-ts-card' },
                el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                  a.showRating !== false && el('div', { className: 'bc-eb-ts-stars' },
                    [1, 2, 3, 4, 5].map(function (n) {
                      return el('button', {
                        key: n,
                        type: 'button',
                        className: 'bc-ed-star-btn',
                        onClick: function () { set({ items: bcUpdateRowCell(a.items, tsFb, 5, idx, 3, String(n)) }); },
                      }, n <= stars ? '★' : '☆');
                    })
                  ),
                  isSelected && tsRows.length > 1 && bcInlineRemoveBtn(function () { set({ items: bcRemoveRow(a.items, tsFb, 5, idx) }); }, 'Remove testimonial')
                ),
                el(RichText, { tagName: 'p', className: 'bc-eb-ts-quote', value: r[2] || '', placeholder: 'Customer quote…', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, tsFb, 5, idx, 2, v) }); } }),
                el('div', { className: 'bc-eb-ts-meta' },
                  r[4]
                    ? el('img', { className: 'bc-eb-ts-avatar', src: r[4], alt: '' })
                    : el('span', { className: 'bc-eb-ts-avatar' }, String(r[0] || 'C').charAt(0).toUpperCase()),
                  el('div', null,
                    el(RichText, { tagName: 'strong', allowedFormats: [], value: r[0] || '', placeholder: 'Author name…', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, tsFb, 5, idx, 0, v) }); } }),
                    el(RichText, { tagName: 'div', allowedFormats: [], style: { fontSize: '0.82rem', color: '#64748b' }, value: r[1] || '', placeholder: 'Role / Company…', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, tsFb, 5, idx, 1, v) }); } })
                  )
                )
              );
            })
          )
        ),
        isSelected && el('div', { className: 'bc-ed-inline-foot' },
          bcInlineAddBtn('Add Testimonial', function () {
            set({ items: bcAddRow(a.items, tsFb, 5, ['Alex Rivera', 'Product Lead', 'Fast, clean, and effortless to style in Gutenberg.', '5', '']) });
          })
        )
      );
    }

    if (s === 'stack-cards') {
      var scFb = 'Step 01|Design Visually in Gutenberg|Edit text, presets, responsive spacing, and hover states live on canvas.|Explore|#\\nStep 02|Publish Clean Semantic Markup|Only the CSS and JS needed for blocks on the current page are loaded.|View Speed|#';
      var scRows = bcParseRows(a.items, scFb, 5);
      var bpSc = useBlockProps({
        className: bcWrapClass('bc-eb-stack', a),
        style: accentStyle(a, { '--bc-stack-gap': Number(a.cardGap || 28) + 'px' }),
      });
      return el(Fragment, null,
        el('div', bpSc,
          scRows.map(function (r, idx) {
            return el('article', { key: idx, className: 'bc-eb-stack__card', style: { position: 'relative', top: 'auto' } },
              el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
                el(RichText, { tagName: 'span', className: 'bc-eb-stack__badge', allowedFormats: [], value: r[0] || '', placeholder: 'Step 01', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, scFb, 5, idx, 0, v) }); } }),
                isSelected && scRows.length > 1 && bcInlineRemoveBtn(function () { set({ items: bcRemoveRow(a.items, scFb, 5, idx) }); }, 'Remove card')
              ),
              el(RichText, { tagName: 'h3', className: 'bc-eb-stack__title', value: r[1] || '', placeholder: 'Stack card title…', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, scFb, 5, idx, 1, v) }); } }),
              el(RichText, { tagName: 'p', className: 'bc-eb-stack__desc', value: r[2] || '', placeholder: 'Card details…', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, scFb, 5, idx, 2, v) }); } }),
              el('span', { className: 'bc-eb-icard__cta' },
                el(RichText, { tagName: 'span', allowedFormats: [], value: r[3] || 'Learn More', onChange: function (v) { set({ items: bcUpdateRowCell(a.items, scFb, 5, idx, 3, v) }); } }),
                ' →'
              )
            );
          })
        ),
        isSelected && el('div', { className: 'bc-ed-inline-foot' },
          bcInlineAddBtn('Add Stack Card', function () {
            set({ items: bcAddRow(a.items, scFb, 5, ['Step 0' + (scRows.length + 1), 'Next Milestone', 'Describe this stacked card clearly.', 'Learn More', '#']) });
          })
        )
      );
    }

    // Fallback to clean live ServerSideRender for any unmatched slug
    var bpFallback = useBlockProps({ className: bcWrapClass('bc-block', a), style: accentStyle(a) });
    return el('div', bpFallback,
      el(BcLiveServerPreview, { block: def.slug, title: def.title, attributes: a, interactive: def.interactive })
    );
  }
`;
}
