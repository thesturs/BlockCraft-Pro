export type StudioSection =
  | 'overview'
  | 'blocks-design'
  | 'mega-menu'
  | 'block-manager'
  | 'custom-blocks'
  | 'code-snippets'
  | 'performance'
  | 'drive-releases'
  | 'settings'
  | 'package-inspector';

export interface BlockCategory {
  slug: string;
  title: string;
  isCore?: boolean;
  description: string;
}

export interface SvgAsset {
  id: string;
  name: string;
  category: 'icon' | 'shape' | 'divider';
  svg: string;
}

export type CoreBlockGroup =
  | 'core-layout'
  | 'pro-interactive'
  | 'content-marketing'
  | 'dynamic-media';

export interface CoreBlockConfig {
  id: string;
  slug: string;
  name: string;
  group: CoreBlockGroup;
  source?: 'essential-blocks' | 'blockcraft-unique';
  description: string;
  enabled: boolean;
  supportsDynamicTags: boolean;
  supportsGlobalStyles: boolean;
  supportsConditions: boolean;
  apiVersion: 3;
}

export interface DesignToken {
  id: string;
  name: string;
  variable: string;
  value: string;
  category: 'color' | 'spacing' | 'radius' | 'typography';
}

export interface StyleDeclarations {
  backgroundColor?: string;
  color?: string;
  padding?: string;
  borderRadius?: string;
  border?: string;
  fontSize?: string;
  fontWeight?: string;
  gap?: string;
  display?: string;
  boxShadow?: string;
  transform?: string;
  transition?: string;
}

export interface GlobalStyle {
  id: string;
  name: string;
  selector: string;
  description: string;
  base: StyleDeclarations;
  hover: StyleDeclarations;
  tablet: StyleDeclarations;
  mobile: StyleDeclarations;
  customCss: string;
}

export interface BlockTheme {
  id: string;
  slug: string;
  name: string;
  description: string;
  isBuiltIn?: boolean;
  mode: 'light' | 'dark';
  surfaceBg: string;
  cardBg: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  buttonTextColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  shadow: 'none' | 'soft' | 'elevated' | 'strong' | 'crisp';
  padding: number;
  layoutVariant: 'default' | 'centered' | 'horizontal' | 'editorial';
  fontStyle: 'inherit' | 'sans' | 'serif' | 'mono';
  gradientEnabled: boolean;
  gradientEnd: string;
  hoverEffect: 'none' | 'lift' | 'glow' | 'scale';
}

export type ConditionRuleType =
  | 'user_auth'
  | 'user_role'
  | 'device'
  | 'url_param'
  | 'url_path'
  | 'post_type'
  | 'schedule'
  | 'day_of_week'
  | 'meta_compare'
  | 'wc_cart_status'
  | 'wc_has_product';

export interface ConditionRule {
  id: string;
  type: ConditionRuleType;
  operator: 'is' | 'is_not' | 'contains' | 'gt' | 'lt';
  field: string;
  value: string;
}

export interface DisplayCondition {
  id: string;
  name: string;
  description: string;
  match: 'all' | 'any';
  rules: ConditionRule[];
}

export type OverlayType = 'modal' | 'drawer' | 'megamenu' | 'popover';
export type OverlayTrigger = 'click' | 'hover' | 'scroll' | 'delay' | 'exit_intent';

export interface OverlayPanel {
  id: string;
  name: string;
  slug: string;
  type: OverlayType;
  trigger: OverlayTrigger;
  triggerValue: string;
  conditionId: string;
  width: string;
  closeOnBackdrop: boolean;
  enabled: boolean;
  title: string;
  bodyText: string;
  ctaLabel: string;
  ctaUrl: string;
}

export interface LocalPattern {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  enabled: boolean;
  blockMarkup: string;
}

export interface ManagedBlockItem {
  name: string;
  title: string;
  source: 'WordPress Core' | 'BlockCraft Pro' | 'Third-Party';
  originalCategory: string;
  assignedCategory: string;
  enabled: boolean;
}

export interface EmbedVariationItem {
  slug: string;
  title: string;
  enabled: boolean;
}

export interface ManagedPatternItem {
  slug: string;
  title: string;
  source: 'WordPress Core' | 'Theme';
  enabled: boolean;
}

export type ControlType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'range'
  | 'url'
  | 'email'
  | 'password'
  | 'image'
  | 'gallery'
  | 'file'
  | 'rich_text'
  | 'classic_editor'
  | 'code_editor'
  | 'inner_blocks'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'toggle'
  | 'color'
  | 'date_time'
  | 'repeater'
  // Lazy Blocks Pro Pickers & Layout Controls
  | 'posts'
  | 'taxonomy'
  | 'users'
  | 'link'
  | 'units'
  | 'token'
  | 'panel'
  | 'divider'
  | 'message';

export type FieldConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'has_value'
  | 'gt'
  | 'lt';

export interface FieldConditionalRule {
  id: string;
  targetControl: string; // Sibling control name or '$block_style'
  operator: FieldConditionOperator;
  value: string;
}

export interface FieldConditionalLogic {
  enabled: boolean;
  match: 'all' | 'any';
  rules: FieldConditionalRule[];
}

export interface BlockControlSubField {
  id: string;
  label: string;
  name: string;
  type: Exclude<ControlType, 'repeater' | 'inner_blocks' | 'panel' | 'divider' | 'message'>;
  defaultValue: string;
}

export interface BlockControl {
  id: string;
  label: string;
  name: string;
  type: ControlType;
  placement: 'content' | 'inspector' | 'both';
  defaultValue: string;
  help: string;
  required: boolean;
  choices?: string;
  pickerSource?: string; // e.g., post type, taxonomy slug, user role, or CSS units
  editInPlace?: boolean; // Lazy Blocks Pro on-canvas rich text editing
  conditionalLogic?: FieldConditionalLogic; // Lazy Blocks Pro conditional logic
  subFields?: BlockControlSubField[];
}

export interface CustomBlockDefinition {
  id: string;
  title: string;
  slug: string;
  namespace: string; // Defaults to 'blockcraft', Pro custom namespace support
  description: string;
  category: string;
  iconId: string;
  keywords: string[];
  supportsAlign: boolean;
  supportsAnchor: boolean;
  supportsCustomClassName: boolean;
  // Lazy Blocks Pro capabilities
  preloadPreview: boolean;
  seoIndexing: boolean; // Yoast SEO & Rank Math content analysis bridge
  allowedParentBlocks: string[];
  providesContext: string; // comma-separated "contextKey:attrName"
  usesContext: string[];
  scopedFrontendCss: string;
  scopedEditorCss: string;
  scopedFrontendJs: string;
  // Dual template output
  outputMethod: 'handlebars' | 'php-theme';
  handlebarsTemplate: string;
  phpTemplatePath: string;
  phpTemplateStarter: string;
  controls: BlockControl[];
  previewValues: Record<string, unknown>;
}

export type MetaFieldType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'url'
  | 'date'
  | 'color'
  | 'textarea'
  | 'posts'
  | 'taxonomy'
  | 'users'
  | 'link'
  | 'units';

export interface MetaFieldItem {
  id: string;
  label: string;
  metaKey: string;
  type: MetaFieldType;
  defaultValue: string;
  description: string;
  conditionalLogic?: FieldConditionalLogic;
}

export interface MetaFieldGroup {
  id: string;
  title: string;
  slug: string;
  postTypes: string[];
  showInRest: boolean;
  exposeToDynamicTags: boolean;
  fields: MetaFieldItem[];
}

// FluentSnippets Capabilities (File-based, Zero-DB, Shared Conditions)
export type SnippetLanguage = 'php' | 'html' | 'css' | 'js';
export type SnippetStatus = 'published' | 'draft' | 'quarantined';
export type SnippetRunLocation =
  | 'everywhere'
  | 'frontend'
  | 'admin'
  | 'wp_head'
  | 'wp_body_open'
  | 'wp_footer'
  | 'the_content'
  | 'shortcode';

export interface CodeSnippet {
  id: string;
  title: string;
  slug: string;
  description: string;
  type: SnippetLanguage;
  status: SnippetStatus;
  runLocation: SnippetRunLocation;
  priority: number;
  group: string;
  tags: string[];
  conditionId: string; // Uses the SINGLE shared Conditions engine!
  shortcodeName: string;
  code: string;
  lastError?: string;
}

export interface SnippetSettings {
  storageDir: string;
  enableStandaloneMuPlugin: boolean;
  enableFatalErrorQuarantine: boolean;
  enableRestApi: boolean;
  safeModeToken: string;
}

export type AnimationEffect =
  | 'fade'
  | 'fade-up'
  | 'fade-down'
  | 'fade-left'
  | 'fade-right'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'zoom-out'
  | 'bounce-in'
  | 'flip-x'
  | 'flip-y'
  | 'rotate-in';

export type AnimationEasing =
  | 'ease'
  | 'ease-out'
  | 'cubic-bezier(0.16, 1, 0.3, 1)'
  | 'cubic-bezier(0.34, 1.56, 0.64, 1)';

export interface AnimationPreset {
  id: string;
  name: string;
  effect: AnimationEffect;
  durationMs: number;
  delayMs: number;
  easing: AnimationEasing;
  trigger: 'viewport' | 'hover';
}

export interface AnimationConfig {
  enabled: boolean;
  applyToAllBlocks: boolean;
  enableCountUp: boolean;
  enableTyping: boolean;
  respectReducedMotion: boolean;
  animateOnce: boolean;
  viewportOffsetPercent: number;
  defaultDurationMs: number;
  defaultDelayMs: number;
  presets: AnimationPreset[];
}

export type MegaMenuVisibility = 'all' | 'desktop' | 'mobile';
export type MegaMenuLayout = 'multi-column' | 'sidebar-tabs' | 'featured-split' | 'compact-flyout';
export type MegaMenuDisplayMode =
  | 'horizontal'
  | 'vertical-sidebar'
  | 'icon-rail'
  | 'fullscreen'
  | 'push-drawer'
  | 'one-page';
export type MegaMenuWidgetType =
  | 'link'
  | 'heading'
  | 'card'
  | 'image'
  | 'cta'
  | 'icon'
  | 'divider'
  | 'search'
  | 'shortcode'
  | 'dynamic-posts'
  | 'wc-cart';

export interface MegaMenuBadge {
  text: string;
  color: string;
}

export interface MegaMenuPanelBackground {
  imageUrl: string;
  scrimColor: string;
  scrimOpacity: number; // 0-90
}

export interface MegaMenuHeaderBehavior {
  sticky: boolean;
  stickyScrollOffsetPx: number;
  stickySolidBg: string;
  transparentOverHero: boolean;
  drawerPushContent: boolean;
  sidebarPosition: 'left' | 'right';
  iconRailWidthPx: number;
  smoothScroll: boolean;
  scrollSpy: boolean;
}

export interface MegaMenuLogos {
  defaultUrl: string;
  altLogoUrl: string;
  altText: string;
  maxHeightPx: number;
}

export interface MegaMenuWidget {
  id: string;
  type: MegaMenuWidgetType;
  label: string;
  url: string;
  target: '_self' | '_blank';
  description: string;
  imageUrl: string;
  altText: string;
  ctaLabel: string;
  ctaVariant: 'primary' | 'secondary' | 'ghost';
  iconId: string;
  align: 'left' | 'center' | 'right';
  spacing: 'compact' | 'normal' | 'relaxed';
  visibility: MegaMenuVisibility;
  // Pro widget fields (search / shortcode / dynamic-posts / wc-cart)
  placeholder?: string;
  showLiveResults?: boolean;
  shortcode?: string;
  dynamicSource?: 'posts' | 'categories' | 'cpt';
  postType?: string;
  categorySlug?: string;
  itemCount?: number;
  showThumb?: boolean;
  showExcerpt?: boolean;
  gridColumns?: number;
  showSubtotal?: boolean;
  emptyLabel?: string;
}

export interface MegaMenuColumn {
  id: string;
  title: string;
  span: number; // 1-12 CSS grid tracks
  visibility: MegaMenuVisibility;
  widgets: MegaMenuWidget[];
}

export interface MegaMenuTab {
  id: string;
  label: string;
  description: string;
  iconId: string;
  url: string;
  columns: MegaMenuColumn[];
}

export interface MegaMenuFeaturedCard {
  enabled: boolean;
  eyebrow: string;
  title: string;
  description: string;
  imageUrl: string;
  altText: string;
  ctaLabel: string;
  ctaUrl: string;
  target: '_self' | '_blank';
}

export interface MegaMenuItem {
  id: string;
  label: string;
  subtitle?: string;
  badge?: MegaMenuBadge;
  url: string;
  target: '_self' | '_blank';
  iconId: string;
  conditionId: string; // Uses shared Conditions engine
  visibility: MegaMenuVisibility;
  hasMegaPanel: boolean;
  layout: MegaMenuLayout;
  columnPreset: string; // e.g. '3-equal', '1-2-1', '2-1', '1-3', '4-equal', '2-equal', '1-full'
  panelWidth: string; // e.g. '1080px', '100%', '340px'
  panelBackground?: MegaMenuPanelBackground;
  columns: MegaMenuColumn[];
  tabs: MegaMenuTab[];
  featuredCard: MegaMenuFeaturedCard;
}

export interface MegaMenuConnection {
  replaceLocations: string[]; // Specific WP theme menu location slugs
  autoReplacePrimary: boolean; // Auto-detect primary/main/header/menu-1
  enableBlock: boolean; // blockcraft/mega-menu Gutenberg block
  enableShortcode: boolean; // [blockcraft_mega_menu id="slug"]
  overlayTriggerSelector: string; // Optional selector binding on existing theme links
}

export interface MegaMenuTheme {
  alignment: 'full' | 'container' | 'anchored';
  maxWidth: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  borderColor: string;
  borderRadius: string;
  shadow: 'none' | 'subtle' | 'elevated';
  animation: 'fade' | 'slide-down' | 'none';
  trigger: 'hover' | 'click';
  itemGap: string;
}

export interface MegaMenuMobileSettings {
  drawerSide: 'left' | 'right';
  toggleLabel: string;
  showBrandHeader: boolean;
  brandTitle: string;
  swipeToClose: boolean;
  closeOnLinkClick: boolean;
  stickyDrawerHeader: boolean;
  footerCtaLabel: string;
  footerCtaUrl: string;
}

export interface MegaMenuDefinition {
  id: string;
  name: string;
  slug: string;
  displayMode?: MegaMenuDisplayMode;
  headerBehavior?: MegaMenuHeaderBehavior;
  logos?: MegaMenuLogos;
  connection: MegaMenuConnection;
  theme: MegaMenuTheme;
  mobile: MegaMenuMobileSettings;
  items: MegaMenuItem[];
}

export interface MegaMenuStylePreset {
  id: string;
  name: string;
  displayMode: MegaMenuDisplayMode;
  inspiration: string;
  description: string;
  previewBg: string;
  previewText: string;
  previewAccent: string;
}

export interface MegaMenuConfig {
  enabled: boolean; // Disabled by default so active WP theme nav is untouched
  mobileBreakpoint: number;
  defaultTrigger: 'hover' | 'click';
  closeOnOutsideClick: boolean;
  menus: MegaMenuDefinition[];
}

export type SpeculationMode = 'prefetch' | 'prerender';
export type SpeculationEagerness = 'conservative' | 'moderate' | 'eager';
export type HeartbeatFrontendMode = 'default' | 'throttle' | 'disable';
export type HeartbeatEditorMode = 'default' | 'throttle';

export interface PerformanceConfig {
  // CSS & JS Delivery (safe wins ON by default)
  minifyAssets: boolean;
  smartInlineCss: boolean;
  inlineCssThresholdKb: number;
  conditionalFrontendCss: boolean;
  // WordPress Bloat Cleanup (safe ON, aggressive OFF)
  disableEmojis: boolean;
  cleanHeadTags: boolean;
  disableEmbeds: boolean;
  dequeueDashiconsGuests: boolean;
  disableXmlRpc: boolean;
  removeClassicThemeStyles: boolean;
  // Instant Navigation (WordPress Speculation Rules)
  speculationRulesEnabled: boolean;
  speculationMode: SpeculationMode;
  speculationEagerness: SpeculationEagerness;
  speculationExcludePaths: string[];
  // Media & LCP Hints
  asyncImageDecoding: boolean;
  smartLazyAndLcp: boolean;
  lcpSkipCount: number;
  preconnectOrigins: string[];
  dnsPrefetchOrigins: string[];
  preloadImages: string[];
  // Scripts & Heartbeat
  dequeueJqueryMigrate: boolean;
  heartbeatFrontendMode: HeartbeatFrontendMode;
  heartbeatEditorMode: HeartbeatEditorMode;
  heartbeatIntervalSec: number;
}

export type UpdateSource = 'drive' | 'github';

export interface DriveUpdaterConfig {
  enabled: boolean;
  primarySource: UpdateSource;
  autoFallback: boolean;
  driveFolderId: string;
  driveFolderName: string;
  manifestFileId: string;
  manifestUrl: string;
  latestZipFileId: string;
  keepVersionedArchives: boolean;
  releaseNotes: string;
  lastPublishedVersion: string;
  lastPublishedAt: string;
  lastPublishedSha256: string;
  githubRepo: string;
  githubTagPrefix: string;
  githubIncludePrereleases: boolean;
  githubAssetPattern: string;
  githubUploadVersionedArchive: boolean;
  requireSha256: boolean;
  lastGithubReleaseTag: string;
  lastGithubReleaseUrl: string;
  lastGithubPublishedAt: string;
  lastGithubSha256: string;
}

export interface CompanionModuleConfig {
  id: string;
  slug: string;
  pluginBasename: string;
  name: string;
  tagline: string;
  description: string;
  adminPageSlug: string;
  blockSlug: string;
  shortcodeExample: string;
  repoUrl: string;
  defaultRepoUrl: string;
  manifestUrl: string;
  defaultManifestUrl: string;
  primarySource: UpdateSource;
  autoFallback: boolean;
  githubIncludePrereleases: boolean;
  enabled: boolean;
  autoCheckUpdates: boolean;
  knownVersion: string;
  highlights: string[];
}

export interface ConflictGuardConfig {
  enabled: boolean;
  autoCheckOnManifestRefresh: boolean;
  blockCriticalOnUpdate: boolean;
  warnMediumWithOverride: boolean;
  checkGutenbergSchema: boolean;
  checkEnvAndZip: boolean;
  checkManagerAndPerformance: boolean;
  checkAssetsAndSnippets: boolean;
}

export interface ThemeCompatibilityConfig {
  isolationMode: 'balanced' | 'strict';
  inheritThemeJsonTokens: boolean;
  enableBodyPortals: boolean;
  wpautopGuard: boolean;
  dynamicRehydration: boolean;
  themeAwareAlignment: boolean;
  stickyOffsetMode: 'auto' | 'custom';
  stickyOffsetPx: number;
}

export interface StudioConfig {
  schemaVersion: number;
  studioVersion: string;
  pluginVersion: string;
  pluginName: string;
  pluginSlug: string;
  phpNamespace: string;
  cssPrefix: string;
  wpRequiresAtLeast: string;
  wpTestedUpTo: string;
  phpRequires: string;
  categories: BlockCategory[];
  assets: SvgAsset[];
  coreBlocks: CoreBlockConfig[];
  designTokens: DesignToken[];
  globalStyles: GlobalStyle[];
  blockThemes: BlockTheme[];
  conditions: DisplayCondition[];
  overlays: OverlayPanel[];
  patterns: LocalPattern[];
  blockManager: {
    blocks: ManagedBlockItem[];
    embedVariations: EmbedVariationItem[];
    corePatterns: ManagedPatternItem[];
  };
  customBlocks: CustomBlockDefinition[];
  fieldGroups: MetaFieldGroup[];
  snippets: CodeSnippet[];
  snippetSettings: SnippetSettings;
  animations: AnimationConfig;
  megaMenu: MegaMenuConfig;
  performance: PerformanceConfig;
  updater: DriveUpdaterConfig;
  companionModules: CompanionModuleConfig[];
  conflictGuard: ConflictGuardConfig;
  themeCompat: ThemeCompatibilityConfig;
}
