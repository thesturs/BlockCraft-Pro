export type StudioSection =
  | 'overview'
  | 'blocks-design'
  | 'block-manager'
  | 'custom-blocks'
  | 'code-snippets'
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

export interface CoreBlockConfig {
  id: string;
  slug: string;
  name: string;
  group: 'core-layout' | 'pro-interactive';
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

export type ConditionRuleType =
  | 'user_auth'
  | 'user_role'
  | 'device'
  | 'url_param'
  | 'url_path'
  | 'post_type'
  | 'schedule'
  | 'day_of_week'
  | 'meta_compare';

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
}
