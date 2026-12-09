# SARA Meridian — Design System

## Source of truth

The design source is [`design/sara-meridian-design-system.figcraft`](design/sara-meridian-design-system.figcraft).
Foundations are on `figcraft://node/27`; reusable masters are on page **02 · Components**;
artwork is on **04 · Icons & Illustrations**. Screen compositions remain in that file
for the subsequent screen migration. Do not use the former Figma palette or type ramp.

Planning Agent status-surface tokens also capture the existing conflict banner
(`figcraft://node/15253`) and error bubble (`figcraft://node/15364`) colors.

The FigCraft MCP is project-local, headless, and confined to `design/`. Open the
file before using its node links: a node link does not identify a document.
Never save over the design source just to export assets.

## Tokens and theme

- `src/theme/tokens/tokens.tokens.json`: resolved native snapshot of the primitive
  palette, both Theme modes, branding, spacing, and radii. This is JSON, **not DTCG**.
- `src/theme/tokens/textStyles.json`: logical FigCraft text styles.
- `primitives.ts`, `semantic.ts`, `typography.ts`, and `scales.ts`: typed native
  adapters, available from `@/theme/tokens`.
- `src/theme/_config.ts`: generated gutters/borders/fonts and React Navigation colors.
- `useTheme()`: runtime light/dark colors, layout helpers, and component presets.

The JSON snapshots are consumed directly; there is no token compiler or extra
build dependency. Keep both modes' keys identical. Application components use
semantic colors, never primitive colors.

```tsx
const { colors, gutters } = useTheme();

<View style={[gutters.padding_16, { backgroundColor: colors.bgCanvas }]} />;
```

### Color roles

| Role                               | Light                | Dark                |
| ---------------------------------- | -------------------- | ------------------- |
| `bgCanvas`                         | `#F8FAF7` paper      | `#0B1311` night     |
| `bgSurface`                        | `#FFFFFF` white      | `#111C19` midnight  |
| `bgSubtle`                         | `#E6F0E8` sage       | `#111C19` midnight  |
| `textPrimary` / `textHeading`      | `#132E29` ink        | `#F8FAF7` paper     |
| `textSecondary` / `textSupporting` | `#52665E` stone      | `#B4C0BA` mist      |
| `actionPrimary`                    | `#125E4D` pine       | `#52D6B2` mint      |
| `actionOnPrimary`                  | white                | night               |
| `actionPrimaryPressed`             | `#0D4A3C` deep pine  | `#3DBE9C` deep mint |
| `borderControl`                    | `#C5D7CD`            | fog                 |
| `statusDanger`                     | `#B74332` clay       | clay                |
| `statusWarning`                    | `#E8A72F` amber      | amber               |
| `statusWarningText`                | `#8A5A0A` deep amber | amber               |

Use dedicated text, label, placeholder, disabled, control-border, focus-ring,
and on-primary roles. A warning fill is not a warning text color. The source's
dark danger/info colors are retained, not silently replaced; check their contrast
against the final screen background before using them for small text.

### Space, shape, elevation

- 8pt grid with a 4pt base; spacing: `2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Radii: `4, 8, 12, 16, 24, 1000` (pill).
- `sizes`: touch target 44; controls 40/48/52/56; icons 16/20/24;
  avatars 32/40/56/72.
- `components.elevation1`: 4px offset / 12px blur; `elevation2`: 10px / 28px;
  `elevation3`: flat, matching the current source style. Shadows are opt-in.
- `legacySpacing` / `legacyRadius` retain existing layout helpers **only** until
  the old screens migrate. They are not Meridian's design scales.

## Typography

Use the shared `Text` atom. Every style includes an explicit family, weight,
size, line height, and zero tracking unless it is the brand wordmark.

| Variant         | Logical family | Size / line height | Weight             |
| --------------- | -------------- | ------------------ | ------------------ |
| `display`       | Saira          | 36 / 44            | 600                |
| `heading1`      | Saira          | 32 / 40            | 600                |
| `heading2`      | Saira          | 24 / 32            | 600                |
| `heading3`      | Saira          | 20 / 28            | 600                |
| `heading4`      | Saira          | 18 / 24            | 500                |
| `body`          | Source Sans 3  | 16 / 24            | 400                |
| `bodySmall`     | Source Sans 3  | 14 / 20            | 400                |
| `label`         | Source Sans 3  | 14 / 20            | 600                |
| `button`        | Saira          | 16 / 24            | 600                |
| `caption`       | Source Sans 3  | 12 / 16            | 400                |
| `codeInput`     | Saira          | 28 / 36            | 500                |
| `completedItem` | Saira          | 18 / 24            | 500, strikethrough |

Old variants (`bodyPrimary`, `headingPrimary`, `labelButton`, etc.) alias these
styles so the current screens still compile. New screens use the semantic names
above. Do not restore 8–10px UI copy or override body line height to fit a fixed box.

### Native fonts

Inter is removed. The four supplied variable originals are retained in
`design/fonts/`. They default to Thin/ExtraLight; runtime fonts are static,
explicitly named faces generated by [`scripts/prepare-fonts.py`](scripts/prepare-fonts.py):

- `SairaMedium` (500), `SairaSemiBold` (600).
- `SourceSans3Regular` (400), `SourceSans3SemiBold` (600).
- Each includes an `_italic.ttf` counterpart for Android's native asset lookup.

Their internal family/PostScript names match the native adapter. Keep these
names instead of relying on variable-font weight resolution or synthetic bold.
Use `fontStyle: 'italic'` for italics; select another text variant to change weight.

Regenerate only when the source fonts change (FontTools is an optional **build
tool**, not an app dependency):

```sh
python -m pip install fonttools
python scripts/prepare-fonts.py
npx react-native-asset
```

Font generation asserts that each output is static and has the expected weight
and PostScript name. Native fonts are registered in both asset manifests, the
Xcode resource phase, and `Info.plist`. **A full native rebuild is required**;
Metro reload does not install fonts or launcher images.

## Shared components

Import via the atoms, molecules, and organisms barrels.

| FigCraft master          | React Native component                                  | Supported states / variants                                                         |
| ------------------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Brand/Symbol, Brand/Logo | `BrandSymbol`, `BrandLogo`, `BrandHeader`               | Primary/reversed/monochrome; logo S/M/L; brand header with trailing slot            |
| Avatar                   | `Avatar`                                                | S/M/L/XL, initials or image                                                         |
| Badge                    | `Badge`                                                 | Neutral/success/warning/danger/info                                                 |
| Button                   | `Button`                                                | Primary/secondary/tertiary/destructive; M/L; rounded/pill; pressed/disabled/loading |
| Icon Button              | `IconButton`                                            | Primary/secondary/tertiary/soft; rounded/circle; pressed/disabled/loading           |
| Text Field               | `Input`, `FormInput`                                    | Default/focus/error/disabled, password visibility; 56px field                       |
| Search Field             | `SearchInput`                                           | Resting/focused/disabled, 48px pill                                                 |
| Checkbox                 | `Checkbox`, `FormCheckbox`                              | Checked/unchecked/indeterminate; disabled                                           |
| Radio                    | `Radio`, `RadioGroup`                                   | Selected/unselected; disabled                                                       |
| Switch Row               | `Switch`                                                | On/off; controlled or local state; disabled                                         |
| Chip                     | `Chip`                                                  | Selected/unselected; disabled; optional icon                                        |
| Card                     | `Card`                                                  | Default/accent, composable content                                                  |
| List Item / Settings Row | `ListItem`, `SettingsRow`                               | Resting/pressed/completed; settings icon tile and chevron                           |
| Toast / Info Note        | `Toast`, `InfoNote`                                     | Feedback with action; inline privacy/info messaging                                 |
| Empty State              | `EmptyState`                                            | Icon or illustration, caller-owned copy and action                                  |
| Page headers             | `ScreenHeader`                                          | Meridian page title with optional circular action                                   |
| Upcoming carousel        | `UpcomingCarousel`, `UpcomingCard`, `CarouselIndicator` | Horizontal Featured/Default cards, reminder/status, page indicator                  |
| Dashboard cards          | `SaraSpotlightCard`, `WeeklyRhythmCard`                 | SARA CTA; week strip, progress and activity action                                  |
| Activity rows            | `ActivityCard`, `ActivityGroup`                         | Checkbox, reminder/time, grouped card with dividers                                 |
| Audit history            | `AuditLogRow`                                           | User/SARA actor badges, action, timestamp, connector                                |
| Planner                  | `PromptSuggestionPill`, `ChatComposer`                  | Suggestion shortcuts; multiline composer and send action                            |
| Preferences              | `InlineToggleRow`, `ProfileCard`                        | Theme/language segmented controls; profile summary and edit action                  |
| Auth/OTP Input           | `OtpInput`, `FormOtpInput`                              | Six cells, focus/filled/error/disabled; paste normalization and OS autofill         |
| Dialog / Sheet           | `Dialog`, `BottomSheet`                                 | Caller-owned confirm/cancel; safe-area-aware modal sheet                            |
| Bottom Tab Bar           | `BottomNavigation`                                      | Five routes, active/idle, native navigation events                                  |

`Button size="sm"` is a compatibility extension (40px with an expanded touch
area). `Input size="md"` and `"lg"` both resolve to the single 56px master.
Dialogs and sheets are controlled components; there is no global overlay or
toast service. They do not introduce navigation, authentication, or network logic.

The main flow (Dashboard, Activity, Planning Agent, History, Settings) is migrated
on this library using typed mock data in `src/mocks/mainFlow.ts`. Lists expose
prepared empty states and optional data props so they can switch to API-backed
data later without restructuring the screens. Creation, AI planning, profile
editing, and security flows remain unavailable until their own flows/APIs exist.

The auth flow (Splash, Welcome, Login, Register, OTP, Forgot Password) is migrated
on this library. New Password and result screens remain pending. See
[`docs/AUTH-API-GAPS.md`](docs/AUTH-API-GAPS.md) for backend contracts the auth
flow still needs.

## Branding and artwork

Use `BrandLogo`, not a manually typed `SARA.` lockup. It pairs the exact
folded-ribbon vectors with Saira SemiBold uppercase and 2% tracking. Use
`tone="reversed"` on the fixed pine brand background; `primary` follows the
theme action color. Native launcher/app-store icons and splash images are
exported from Brand/App Icon (11278) and the reversed symbol (11269).
The iOS app icons are flattened onto pine so they remain opaque.

Raster artwork is exported at 2x into `src/theme/assets/images/`, with dark
counterparts where the source defines them:

- `landing-illustration`, `email-verification`, `account-ready`.
- `planning-agent-hero`, `calm-timeline`, `activity-empty`, `activity-error`.
- `botanical-waves`, `planner-spot`, `botanical-accent` (+ `dark/` counterparts).
- `dialog-confirm`, `dialog-delete`, `dialog-warning`.
- `app-icon`, `symbol-reversed` (1024px native branding masters).

Use `AssetByVariant` for these assets and Lucide from
`@react-native-vector-icons/lucide/static` for icons. Do not render the design's
status bar or home indicator as content: native OS chrome and safe areas own them.

## Verification

Run `sh scripts/verify.sh` and `yarn lint:type-check`. Foundation tests verify
mode/key parity, source scales, typography adapters, action states, and the pill
radius type. Component tests exercise selection, disabled/loading, OTP paste,
search focus, theme switching and modal actions. Native font weight/italics,
dynamic type, screen layouts, and launcher/splash appearance still require
Android/iOS device or simulator verification.
