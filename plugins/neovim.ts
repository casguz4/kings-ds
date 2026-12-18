// Terrazzo plugin for Neovim: writes colors/kings.lua and lua/kings/ from the theme roles.
// The highlight groups below name roles, never hex, so every group resolves to a token. Colours take the same
// OKLCH-to-sRGB step as the library, translucent roles are flattened onto bg (Neovim has no alpha), and the build
// stops if a group's text misses its contrast minimum.
import type { Plugin } from '@terrazzo/parser';
import { composite, contrast, oklch, toHex, type Hex } from '../src/color.ts';
import { TEXT_MINIMUM, UI_MINIMUM } from '../src/contrast.ts';
import { ALPHA_EXTENSION, THEMES, isPaletteStep, type ThemeName } from '../src/source.ts';
import type { TokenName } from '../src/tokens.ts';

/** How a group's colours are held to contrast: text 4.5:1, ui 3:1, none for decorative marks such as indent guides. */
export type Minimum = 'text' | 'ui' | 'none';

/** Attributes Neovim's nvim_set_hl takes as flags. */
export const NEOVIM_FLAGS = [
    'bold',
    'italic',
    'underline',
    'undercurl',
    'strikethrough',
    'reverse',
    'nocombine',
] as const;
export type NeovimFlag = (typeof NEOVIM_FLAGS)[number];

/** A highlight group: a link to another group, or theme roles for fg, bg and sp plus flags. */
export type NeovimGroup =
    | { readonly link: string }
    | ({ readonly fg?: TokenName; readonly bg?: TokenName; readonly sp?: TokenName; readonly minimum?: Minimum } & {
          readonly [flag in NeovimFlag]?: true;
      });

/** Grounds a group's text can land on when the group sets no bg of its own: buffers, sidebars, floats and menus. */
export const NEOVIM_GROUNDS = ['bg', 'bg-sunken', 'surface', 'surface-raised'] as const satisfies readonly TokenName[];

const DIAGNOSTICS = { Error: 'danger', Warn: 'warning', Info: 'info', Hint: 'primary-text', Ok: 'success' } as const;
const TINTS = { Error: 'danger-tint', Warn: 'warning-tint', Info: 'info-tint', Ok: 'success-tint' } as const;
type Severity = keyof typeof DIAGNOSTICS;
const SEVERITIES = Object.keys(DIAGNOSTICS) as Severity[];

const diagnostics = (): Record<string, NeovimGroup> =>
    Object.fromEntries(
        SEVERITIES.flatMap((severity): [string, NeovimGroup][] => {
            const fg = DIAGNOSTICS[severity];
            const tint = severity === 'Hint' ? undefined : TINTS[severity];
            return [
                [`Diagnostic${severity}`, { fg }],
                [`DiagnosticVirtualText${severity}`, tint === undefined ? { fg } : { fg, bg: tint }],
                [`DiagnosticUnderline${severity}`, { sp: fg, undercurl: true }],
                [`DiagnosticSign${severity}`, { link: `Diagnostic${severity}` }],
                [`DiagnosticFloating${severity}`, { link: `Diagnostic${severity}` }],
            ];
        }),
    );

/** Every highlight group the colorscheme sets, in the order groups.lua lists them. */
export const NEOVIM_GROUPS: Readonly<Record<string, NeovimGroup>> = {
    // Editor
    Normal: { fg: 'text', bg: 'bg' },
    NormalNC: { fg: 'text', bg: 'bg' },
    NormalFloat: { fg: 'text', bg: 'surface' },
    FloatBorder: { fg: 'border-strong', bg: 'surface', minimum: 'ui' },
    FloatTitle: { fg: 'primary-text', bg: 'surface', bold: true },
    FloatFooter: { fg: 'text-muted', bg: 'surface' },
    Cursor: { fg: 'terminal.cursor-text', bg: 'terminal.cursor' },
    lCursor: { link: 'Cursor' },
    CursorIM: { link: 'Cursor' },
    TermCursor: { link: 'Cursor' },
    CursorLine: { bg: 'surface' },
    CursorColumn: { bg: 'surface' },
    ColorColumn: { bg: 'surface' },
    LineNr: { fg: 'text-subtle' },
    LineNrAbove: { link: 'LineNr' },
    LineNrBelow: { link: 'LineNr' },
    CursorLineNr: { fg: 'text', bold: true },
    SignColumn: { fg: 'text-subtle', bg: 'bg' },
    FoldColumn: { fg: 'text-subtle', bg: 'bg' },
    Folded: { fg: 'text-muted', bg: 'surface' },
    NonText: { fg: 'text-disabled', minimum: 'none' },
    EndOfBuffer: { fg: 'text-disabled', minimum: 'none' },
    Whitespace: { fg: 'text-disabled', minimum: 'none' },
    SpecialKey: { fg: 'text-disabled', minimum: 'none' },
    Conceal: { fg: 'text-subtle' },
    WinSeparator: { fg: 'border', minimum: 'none' },
    VertSplit: { link: 'WinSeparator' },
    StatusLine: { fg: 'text-muted', bg: 'surface' },
    StatusLineNC: { fg: 'text-subtle', bg: 'bg-sunken' },
    WinBar: { fg: 'text-muted', bold: true },
    WinBarNC: { fg: 'text-subtle' },
    TabLine: { fg: 'text-muted', bg: 'surface' },
    TabLineSel: { fg: 'text', bg: 'bg', bold: true },
    TabLineFill: { bg: 'bg-sunken', minimum: 'none' },
    Title: { fg: 'primary-text', bold: true },
    Directory: { fg: 'primary-text' },
    Visual: { bg: 'selection' },
    VisualNOS: { link: 'Visual' },
    Search: { fg: 'text', bg: 'warning-tint' },
    // Primary, not accent: the terminal cursor is accent orange and would vanish on the match under it.
    CurSearch: { fg: 'on-primary', bg: 'primary', bold: true },
    IncSearch: { link: 'CurSearch' },
    Substitute: { fg: 'on-primary', bg: 'primary' },
    MatchParen: { fg: 'accent-text', bold: true, underline: true },
    QuickFixLine: { bg: 'selection', bold: true },
    Pmenu: { fg: 'text', bg: 'surface-raised' },
    PmenuSel: { fg: 'text', bg: 'selection' },
    PmenuKind: { fg: 'info', bg: 'surface-raised' },
    PmenuKindSel: { fg: 'info', bg: 'selection' },
    PmenuExtra: { fg: 'text-muted', bg: 'surface-raised' },
    PmenuExtraSel: { fg: 'text-muted', bg: 'selection' },
    PmenuMatch: { fg: 'primary-text', bg: 'surface-raised', bold: true },
    PmenuMatchSel: { fg: 'primary-text', bg: 'selection', bold: true },
    PmenuSbar: { bg: 'surface-raised', minimum: 'none' },
    PmenuThumb: { bg: 'border-strong', minimum: 'none' },
    WildMenu: { link: 'PmenuSel' },
    ErrorMsg: { fg: 'danger' },
    WarningMsg: { fg: 'warning' },
    ModeMsg: { fg: 'text', bold: true },
    MoreMsg: { fg: 'success' },
    Question: { fg: 'info' },
    SpellBad: { sp: 'danger', undercurl: true },
    SpellCap: { sp: 'warning', undercurl: true },
    SpellRare: { sp: 'info', undercurl: true },
    SpellLocal: { sp: 'info', undercurl: true },

    // Diffs
    DiffAdd: { bg: 'success-tint' },
    DiffChange: { bg: 'info-tint' },
    DiffDelete: { fg: 'danger', bg: 'danger-tint' },
    DiffText: { bg: 'info-tint', bold: true, underline: true },
    Added: { fg: 'success' },
    Changed: { fg: 'info' },
    Removed: { fg: 'danger' },
    diffAdded: { link: 'Added' },
    diffChanged: { link: 'Changed' },
    diffRemoved: { link: 'Removed' },

    // Syntax: the legacy groups, which Treesitter and LSP groups fall back to
    Comment: { fg: 'syntax.comment', italic: true },
    Constant: { fg: 'syntax.constant' },
    String: { fg: 'syntax.string' },
    Character: { link: 'String' },
    Number: { fg: 'syntax.number' },
    Boolean: { fg: 'syntax.constant' },
    Float: { link: 'Number' },
    Identifier: { fg: 'syntax.variable' },
    Function: { fg: 'syntax.function' },
    Statement: { fg: 'syntax.keyword' },
    Conditional: { link: 'Statement' },
    Repeat: { link: 'Statement' },
    Label: { link: 'Statement' },
    Keyword: { link: 'Statement' },
    Exception: { link: 'Statement' },
    Operator: { fg: 'syntax.operator' },
    PreProc: { fg: 'syntax.keyword' },
    Include: { link: 'PreProc' },
    Define: { link: 'PreProc' },
    Macro: { link: 'PreProc' },
    PreCondit: { link: 'PreProc' },
    Type: { fg: 'syntax.type' },
    StorageClass: { link: 'Keyword' },
    Structure: { link: 'Type' },
    Typedef: { link: 'Type' },
    Special: { fg: 'syntax.builtin' },
    SpecialChar: { fg: 'syntax.constant' },
    Tag: { fg: 'syntax.tag' },
    Delimiter: { fg: 'syntax.punctuation' },
    SpecialComment: { fg: 'syntax.comment', bold: true },
    Debug: { fg: 'warning' },
    Underlined: { underline: true },
    Error: { fg: 'danger' },
    Todo: { fg: 'warning', bold: true },

    // Treesitter captures
    '@variable': { fg: 'syntax.variable' },
    '@variable.builtin': { fg: 'syntax.builtin' },
    '@variable.parameter': { fg: 'syntax.parameter' },
    '@variable.member': { fg: 'syntax.property' },
    '@property': { fg: 'syntax.property' },
    '@constant': { link: 'Constant' },
    '@constant.builtin': { fg: 'syntax.builtin' },
    '@constant.macro': { link: 'Constant' },
    '@module': { fg: 'syntax.type' },
    '@label': { link: 'Label' },
    '@string': { link: 'String' },
    '@string.escape': { fg: 'syntax.constant' },
    '@string.regexp': { fg: 'syntax.constant' },
    '@string.special': { fg: 'syntax.constant' },
    '@string.special.url': { fg: 'link', underline: true },
    '@character': { link: 'Character' },
    '@number': { link: 'Number' },
    '@boolean': { link: 'Boolean' },
    '@type': { link: 'Type' },
    '@type.builtin': { fg: 'syntax.builtin' },
    '@attribute': { fg: 'syntax.attribute' },
    '@function': { link: 'Function' },
    '@function.builtin': { fg: 'syntax.builtin' },
    '@function.call': { link: 'Function' },
    '@function.method': { link: 'Function' },
    '@constructor': { fg: 'syntax.type' },
    '@operator': { link: 'Operator' },
    '@keyword': { link: 'Keyword' },
    '@keyword.operator': { fg: 'syntax.keyword' },
    '@punctuation.delimiter': { fg: 'syntax.punctuation' },
    '@punctuation.bracket': { fg: 'syntax.punctuation' },
    '@punctuation.special': { fg: 'syntax.operator' },
    '@comment': { link: 'Comment' },
    '@comment.error': { fg: 'danger', bold: true },
    '@comment.warning': { fg: 'warning', bold: true },
    '@comment.todo': { link: 'Todo' },
    '@comment.note': { fg: 'info', bold: true },
    '@tag': { fg: 'syntax.tag' },
    '@tag.attribute': { fg: 'syntax.attribute' },
    '@tag.delimiter': { fg: 'syntax.punctuation' },
    '@markup.heading': { fg: 'primary-text', bold: true },
    '@markup.strong': { bold: true },
    '@markup.italic': { italic: true },
    '@markup.strikethrough': { strikethrough: true },
    '@markup.underline': { underline: true },
    '@markup.quote': { fg: 'text-muted', italic: true },
    '@markup.raw': { fg: 'syntax.string' },
    '@markup.list': { fg: 'syntax.punctuation' },
    '@markup.link': { fg: 'link' },
    '@markup.link.label': { fg: 'primary-text' },
    '@markup.link.url': { fg: 'link', underline: true },
    '@diff.plus': { link: 'Added' },
    '@diff.minus': { link: 'Removed' },
    '@diff.delta': { link: 'Changed' },

    // LSP semantic tokens, linked to the Treesitter capture they mean
    '@lsp.type.class': { link: '@type' },
    '@lsp.type.comment': { link: '@comment' },
    '@lsp.type.decorator': { link: '@attribute' },
    '@lsp.type.enum': { link: '@type' },
    '@lsp.type.enumMember': { link: '@constant' },
    '@lsp.type.function': { link: '@function' },
    '@lsp.type.interface': { link: '@type' },
    '@lsp.type.keyword': { link: '@keyword' },
    '@lsp.type.macro': { link: '@constant.macro' },
    '@lsp.type.method': { link: '@function.method' },
    '@lsp.type.namespace': { link: '@module' },
    '@lsp.type.number': { link: '@number' },
    '@lsp.type.operator': { link: '@operator' },
    '@lsp.type.parameter': { link: '@variable.parameter' },
    '@lsp.type.property': { link: '@property' },
    '@lsp.type.string': { link: '@string' },
    '@lsp.type.struct': { link: '@type' },
    '@lsp.type.type': { link: '@type' },
    '@lsp.type.typeParameter': { link: '@type' },
    '@lsp.type.variable': { link: '@variable' },
    '@lsp.mod.deprecated': { strikethrough: true },

    // LSP and diagnostics
    // Not surface: that is CursorLine, so the reference under the cursor would not show.
    LspReferenceText: { bg: 'info-tint' },
    LspReferenceRead: { bg: 'info-tint' },
    LspReferenceWrite: { bg: 'info-tint', underline: true },
    LspInlayHint: { fg: 'text-subtle', bg: 'surface' },
    LspCodeLens: { fg: 'text-subtle' },
    LspSignatureActiveParameter: { fg: 'accent-text', bold: true, underline: true },
    ...diagnostics(),
    DiagnosticDeprecated: { sp: 'text-subtle', strikethrough: true },
    DiagnosticUnnecessary: { fg: 'text-subtle' },

    // gitsigns.nvim
    GitSignsAdd: { fg: 'success' },
    GitSignsChange: { fg: 'info' },
    GitSignsDelete: { fg: 'danger' },
    GitSignsCurrentLineBlame: { fg: 'text-subtle' },

    // which-key.nvim
    WhichKey: { fg: 'primary-text' },
    WhichKeyGroup: { fg: 'info' },
    WhichKeyDesc: { fg: 'text' },
    WhichKeySeparator: { fg: 'text-subtle' },
    WhichKeyValue: { fg: 'text-muted' },
    WhichKeyNormal: { link: 'NormalFloat' },
    WhichKeyBorder: { link: 'FloatBorder' },
    WhichKeyTitle: { link: 'FloatTitle' },

    // fzf-lua
    FzfLuaNormal: { link: 'NormalFloat' },
    FzfLuaBorder: { link: 'FloatBorder' },
    FzfLuaTitle: { link: 'FloatTitle' },
    FzfLuaPreviewTitle: { link: 'FloatTitle' },
    FzfLuaCursorLine: { link: 'Visual' },
    FzfLuaSearch: { link: 'CurSearch' },
    FzfLuaFzfMatch: { fg: 'primary-text', bold: true },
    FzfLuaFzfPrompt: { fg: 'primary-text' },
    FzfLuaFzfPointer: { fg: 'accent-text' },
    FzfLuaHeaderBind: { fg: 'accent-text' },
    FzfLuaHeaderText: { fg: 'text-muted' },
    FzfLuaPathColNr: { fg: 'text-subtle' },
    FzfLuaPathLineNr: { fg: 'text-subtle' },
    FzfLuaBufName: { fg: 'primary-text' },
    FzfLuaBufNr: { fg: 'text-subtle' },
    FzfLuaLiveSym: { fg: 'accent-text' },

    // blink.cmp
    BlinkCmpMenu: { link: 'Pmenu' },
    BlinkCmpMenuBorder: { link: 'FloatBorder' },
    BlinkCmpMenuSelection: { link: 'PmenuSel' },
    BlinkCmpScrollBarThumb: { link: 'PmenuThumb' },
    BlinkCmpScrollBarGutter: { link: 'PmenuSbar' },
    BlinkCmpLabel: { fg: 'text' },
    BlinkCmpLabelMatch: { fg: 'primary-text', bold: true },
    BlinkCmpLabelDeprecated: { fg: 'text-subtle', strikethrough: true },
    BlinkCmpLabelDetail: { fg: 'text-muted' },
    BlinkCmpLabelDescription: { fg: 'text-muted' },
    BlinkCmpKind: { fg: 'info' },
    BlinkCmpSource: { fg: 'text-subtle' },
    BlinkCmpGhostText: { fg: 'text-subtle' },
    BlinkCmpDoc: { link: 'NormalFloat' },
    BlinkCmpDocBorder: { link: 'FloatBorder' },
    BlinkCmpSignatureHelp: { link: 'NormalFloat' },
    BlinkCmpSignatureHelpBorder: { link: 'FloatBorder' },
    BlinkCmpSignatureHelpActiveParameter: { link: 'LspSignatureActiveParameter' },

    // mini.nvim (statusline, surround)
    MiniStatuslineModeNormal: { fg: 'on-primary', bg: 'primary', bold: true },
    MiniStatuslineModeInsert: { fg: 'on-accent', bg: 'accent', bold: true },
    MiniStatuslineModeVisual: { fg: 'text', bg: 'selection', bold: true },
    MiniStatuslineModeReplace: { fg: 'danger', bg: 'danger-tint', bold: true },
    MiniStatuslineModeCommand: { fg: 'warning', bg: 'warning-tint', bold: true },
    MiniStatuslineModeOther: { fg: 'info', bg: 'info-tint', bold: true },
    MiniStatuslineDevinfo: { fg: 'text-muted', bg: 'surface-raised' },
    MiniStatuslineFilename: { fg: 'text-muted', bg: 'surface' },
    MiniStatuslineFileinfo: { fg: 'text-muted', bg: 'surface-raised' },
    MiniStatuslineInactive: { fg: 'text-subtle', bg: 'bg-sunken' },
    MiniSurround: { link: 'IncSearch' },

    // neo-tree.nvim: the sidebar sits in the bg-sunken well
    NeoTreeNormal: { fg: 'text', bg: 'bg-sunken' },
    NeoTreeNormalNC: { fg: 'text', bg: 'bg-sunken' },
    NeoTreeEndOfBuffer: { fg: 'bg-sunken', bg: 'bg-sunken', minimum: 'none' },
    NeoTreeWinSeparator: { fg: 'border', bg: 'bg-sunken', minimum: 'none' },
    NeoTreeRootName: { fg: 'primary-text', bold: true },
    NeoTreeDirectoryName: { fg: 'text' },
    NeoTreeDirectoryIcon: { fg: 'primary-text' },
    NeoTreeFileName: { fg: 'text' },
    NeoTreeExpander: { fg: 'text-subtle' },
    NeoTreeIndentMarker: { fg: 'border', minimum: 'none' },
    NeoTreeDimText: { fg: 'text-subtle' },
    NeoTreeGitAdded: { fg: 'success' },
    NeoTreeGitModified: { fg: 'info' },
    NeoTreeGitDeleted: { fg: 'danger' },
    NeoTreeGitConflict: { fg: 'warning', bold: true },
    NeoTreeGitUntracked: { fg: 'highlight' },
    NeoTreeGitIgnored: { fg: 'text-subtle' },
    NeoTreeFloatBorder: { link: 'FloatBorder' },
    NeoTreeTitleBar: { fg: 'on-primary', bg: 'primary', bold: true },

    // indent-blankline.nvim
    IblIndent: { fg: 'border', nocombine: true, minimum: 'none' },
    IblWhitespace: { link: 'Whitespace' },
    IblScope: { fg: 'border-strong', nocombine: true, minimum: 'ui' },

    // dashboard-nvim
    DashboardHeader: { fg: 'primary-text' },
    DashboardFooter: { fg: 'text-subtle' },
    DashboardDesc: { fg: 'text' },
    DashboardIcon: { fg: 'primary-text' },
    DashboardKey: { fg: 'accent-text' },
    DashboardShortCut: { fg: 'info' },

    // nvim-dap and nvim-dap-ui
    DapBreakpoint: { fg: 'danger' },
    DapBreakpointCondition: { fg: 'warning' },
    DapLogPoint: { fg: 'info' },
    DapStopped: { fg: 'success' },
    DapStoppedLine: { bg: 'success-tint' },
    DapUIScope: { fg: 'primary-text' },
    DapUIType: { fg: 'syntax.type' },
    DapUIValue: { fg: 'text' },
    DapUIVariable: { fg: 'text' },
    DapUIModifiedValue: { fg: 'accent-text', bold: true },
    DapUIDecoration: { fg: 'border-strong', minimum: 'ui' },
    DapUIThread: { fg: 'success' },
    DapUIStoppedThread: { fg: 'primary-text' },
    DapUISource: { fg: 'highlight' },
    DapUILineNumber: { fg: 'text-subtle' },
    DapUIFloatBorder: { link: 'FloatBorder' },
    DapUIWatchesEmpty: { fg: 'danger' },
    DapUIWatchesValue: { fg: 'success' },
    DapUIWatchesError: { fg: 'danger' },
    DapUIBreakpointsPath: { fg: 'primary-text' },
    DapUIBreakpointsInfo: { fg: 'success' },
    DapUIBreakpointsCurrentLine: { fg: 'success', bold: true },
    DapUIBreakpointsDisabledLine: { fg: 'text-disabled', minimum: 'none' },

    // lazy.nvim and mason.nvim
    LazyH1: { fg: 'on-primary', bg: 'primary', bold: true },
    LazyButton: { fg: 'text', bg: 'surface-raised' },
    LazyButtonActive: { link: 'LazyH1' },
    LazySpecial: { fg: 'primary-text' },
    MasonHeader: { fg: 'on-accent', bg: 'accent', bold: true },
    MasonHighlight: { fg: 'primary-text' },
    MasonHighlightBlock: { fg: 'on-primary', bg: 'primary' },
    MasonHighlightBlockBold: { fg: 'on-primary', bg: 'primary', bold: true },
    MasonMuted: { fg: 'text-subtle' },
    MasonMutedBlock: { fg: 'text-muted', bg: 'surface-raised' },

    // Git conflict markers (conflict-marker.vim names)
    ConflictMarkerBegin: { fg: 'success', bg: 'success-tint', bold: true },
    ConflictMarkerOurs: { bg: 'success-tint' },
    ConflictMarkerSeparator: { fg: 'text-muted', bold: true },
    ConflictMarkerTheirs: { bg: 'info-tint' },
    ConflictMarkerEnd: { fg: 'info', bg: 'info-tint', bold: true },
    ConflictMarkerCommonAncestors: { fg: 'text-muted', bg: 'surface' },
    ConflictMarkerCommonAncestorsHunk: { bg: 'surface' },
};

/** The roles one group paints with, link groups excepted. */
export function groupRoles(group: NeovimGroup): TokenName[] {
    if ('link' in group) return [];
    return [group.fg, group.bg, group.sp].filter((role): role is TokenName => role !== undefined);
}

/** ANSI 0-15, which set Neovim's terminal colours (g:terminal_color_0 to 15). */
export const NEOVIM_TERMINAL: readonly TokenName[] = Array.from(
    { length: 16 },
    (_, slot) => `ansi.${slot}` as TokenName,
);

/** Every role any group paints with, plus the terminal colours, in first-use order. */
export const NEOVIM_ROLES: readonly TokenName[] = [
    ...new Set<TokenName>([...Object.values(NEOVIM_GROUPS).flatMap(groupRoles), ...NEOVIM_GROUNDS, ...NEOVIM_TERMINAL]),
];

/** One theme's colours as Neovim paints them: opaque #rrggbb for every role, translucent ones flattened onto bg. */
export type NeovimPalette = Readonly<Record<TokenName, Hex>>;

/** Flatten a theme's resolved hex values into what Neovim paints. */
export function neovimPalette(color: (role: TokenName) => Hex): NeovimPalette {
    const ground = color('bg');
    const entries = NEOVIM_ROLES.map((role): [TokenName, Hex] => {
        if (isPaletteStep(role)) throw new Error(`${role}: Neovim groups take theme roles, not palette steps`);
        return [role, composite(color(role), ground)];
    });
    return Object.fromEntries(entries) as NeovimPalette;
}

const MINIMUMS = { text: TEXT_MINIMUM, ui: UI_MINIMUM, none: 0 } as const satisfies Record<Minimum, number>;

/** Where a group that sets no background can land: any ground, or inside the selection (Visual, PmenuSel). */
const FOREGROUND_GROUNDS: readonly TokenName[] = [...NEOVIM_GROUNDS, 'selection'];

/** What a buffer draws: text and every syntax role. A group that sets only a background must keep all of it readable. */
const BUFFER_TEXT: readonly TokenName[] = [
    'text',
    ...new Set(
        Object.values(NEOVIM_GROUPS).flatMap((group) =>
            'link' in group || group.fg === undefined || !group.fg.startsWith('syntax.') ? [] : [group.fg],
        ),
    ),
];

/**
 * Every group whose colours miss their contrast minimum, as a sentence each. Empty when the theme passes. A group with
 * only a background (a diff line, a tint) must keep the buffer's text readable unless its minimum is 'none'.
 */
export function neovimContrastFailures(palette: NeovimPalette): string[] {
    return Object.entries(NEOVIM_GROUPS).flatMap(([name, group]) => {
        if ('link' in group || group.reverse) return [];
        const grounds = group.bg === undefined ? FOREGROUND_GROUNDS : [group.bg];
        const checks: [TokenName, number][] = [];
        if (group.fg !== undefined) checks.push([group.fg, MINIMUMS[group.minimum ?? 'text']]);
        if (group.sp !== undefined) checks.push([group.sp, MINIMUMS[group.minimum ?? 'ui']]);
        if (group.fg === undefined && group.bg !== undefined && group.minimum !== 'none') {
            checks.push(...BUFFER_TEXT.map((role): [TokenName, number] => [role, TEXT_MINIMUM]));
        }
        return checks.flatMap(([role, minimum]) =>
            grounds.flatMap((ground) => {
                const ratio = contrast(palette[role], palette[ground]);
                return ratio >= minimum
                    ? []
                    : [`${name}: ${role} on ${ground} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`];
            }),
        );
    });
}

const HEADER = 'Generated from the kings-ds tokens by plugins/neovim.ts: edit those, not this file.';
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const LUA_KEYWORDS = new Set(
    'and break do else elseif end false for function goto if in local nil not or repeat return then true until while'.split(
        ' ',
    ),
);
/** A Lua string literal in single quotes, with backslashes, quotes and line breaks escaped. */
export const luaString = (text: string): string =>
    `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n').replaceAll('\r', '\\r')}'`;
/** A table key: bare when it is a plain name, bracketed when it is a keyword or anything else. */
export const luaKey = (key: string): string =>
    IDENTIFIER.test(key) && !LUA_KEYWORDS.has(key) ? key : `[${luaString(key)}]`;

/** One group as a Lua table, with fg, bg and sp naming palette roles. */
function luaGroup(group: NeovimGroup): string {
    if ('link' in group) return `{ link = ${luaString(group.link)} }`;
    const fields = [
        ...(['fg', 'bg', 'sp'] as const).flatMap((key) => {
            const role = group[key];
            return role === undefined ? [] : [`${key} = ${luaString(role)}`];
        }),
        ...NEOVIM_FLAGS.filter((flag) => group[flag]).map((flag) => `${flag} = true`),
    ];
    return `{ ${fields.join(', ')} }`;
}

/** lua/kings/palette.lua: each theme's role colours, keyed by 'background'. */
export function neovimPaletteFile(palettes: Readonly<Record<ThemeName, NeovimPalette>>): string {
    const lines = [`-- Kings DS colours for Neovim, one table per 'background'. ${HEADER}`, 'return {'];
    for (const theme of THEMES) {
        lines.push(`  ${theme} = {`);
        for (const role of NEOVIM_ROLES) lines.push(`    ${luaKey(role)} = ${luaString(palettes[theme][role])},`);
        lines.push('  },');
    }
    lines.push('}');
    return `${lines.join('\n')}\n`;
}

/** lua/kings/groups.lua: every highlight group, naming palette roles rather than colours. */
export function neovimGroupsFile(): string {
    const lines = [
        `-- Kings DS highlight groups. fg, bg and sp name roles in kings.palette. ${HEADER}`,
        'return {',
        ...Object.entries(NEOVIM_GROUPS).map(([name, group]) => `  ${luaKey(name)} = ${luaGroup(group)},`),
        '}',
    ];
    return `${lines.join('\n')}\n`;
}

/** lua/kings/init.lua: setup() and load(). load() paints the palette that matches 'background'. */
export const NEOVIM_INIT = `-- Kings DS for Neovim. ${HEADER}
local M = {}

---@class kings.Options
---@field transparent? boolean Leave the editor background unset, so the terminal's background shows through.

---@type kings.Options
M.options = { transparent = false }

---@param opts? kings.Options
function M.setup(opts)
  M.options = vim.tbl_extend('force', M.options, opts or {})
end

--- Paint every group from the palette that matches 'background'. \`:colorscheme kings\` calls this, and Neovim calls
--- it again when 'background' changes.
function M.load()
  if vim.g.colors_name then
    vim.cmd.highlight 'clear'
  end
  vim.g.colors_name = 'kings'

  local colors = require('kings.palette')[vim.o.background == 'light' and 'light' or 'dark']
  for name, group in pairs(require 'kings.groups') do
    local hl = {}
    for key, value in pairs(group) do
      if key == 'fg' or key == 'bg' or key == 'sp' then
        if not (M.options.transparent and key == 'bg' and value == 'bg') then
          hl[key] = colors[value]
        end
      else
        hl[key] = value
      end
    end
    vim.api.nvim_set_hl(0, name, hl)
  end
  for slot = 0, 15 do
    vim.g['terminal_color_' .. slot] = colors['ansi.' .. slot]
  end
end

return M
`;

/** colors/kings.lua: what \`:colorscheme kings\` sources. */
export const NEOVIM_COLORS = `-- Kings DS for Neovim. Follows 'background': \`:set background=light\` repaints it light. ${HEADER}
require('kings').load()
`;

/** Every file the plugin writes, by path from the repository root. */
export function neovimFiles(palettes: Readonly<Record<ThemeName, NeovimPalette>>): Record<string, string> {
    return {
        'colors/kings.lua': NEOVIM_COLORS,
        'lua/kings/init.lua': NEOVIM_INIT,
        'lua/kings/palette.lua': neovimPaletteFile(palettes),
        'lua/kings/groups.lua': neovimGroupsFile(),
    };
}

export default function neovim(): Plugin {
    return {
        name: 'kings-neovim',
        build({ resolver, outputFile }) {
            const palettes = Object.fromEntries(
                THEMES.map((theme): [ThemeName, NeovimPalette] => {
                    const tokens = resolver.apply({ theme });
                    const palette = neovimPalette((id: TokenName): Hex => {
                        const token = tokens[id];
                        if (token?.$type !== 'color') throw new Error(`${id}: missing, or not a colour`);
                        if (token.$value.colorSpace !== 'oklch')
                            throw new Error(`${id}: palette colours must be OKLCH`);
                        const override: unknown = token.$extensions?.[ALPHA_EXTENSION];
                        const alpha = typeof override === 'number' ? override : token.$value.alpha;
                        return toHex(oklch(token.$value.components, alpha));
                    });
                    const failures = neovimContrastFailures(palette);
                    if (failures.length > 0) throw new Error(`kings ${theme} for Neovim: ${failures.join('; ')}`);
                    return [theme, palette];
                }),
            ) as Record<ThemeName, NeovimPalette>;
            // outDir is dist/, and Neovim looks for colors/ and lua/ at the repository root.
            for (const [path, contents] of Object.entries(neovimFiles(palettes))) outputFile(`../${path}`, contents);
        },
    };
}
