# AGENTS.md — Theme & design tokens

Scope: everything under `src/theme/`. Read this before touching colors, spacing, radius, or typography. The user-facing reference is [`DESIGN.md`](../../DESIGN.md).

## Two layers

1. **Design tokens** (`src/theme/tokens/`) — native snapshots of `design/sara-meridian-design-system.figcraft`, foundations node 27. No token build step.
2. **Theme config** (`src/theme/_config.ts`) — wires tokens into the template's `ThemeConfiguration`, which `ThemeProvider` flattens into the object returned by `useTheme()`.

## Token files

| File                   | Exports                                     | Notes                                                                                          |
| ---------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `tokens/primitives.ts` | `primitiveColors`                           | Meridian palette (paper, pine, sage, mint, ink, clay, etc.). Never use directly in components. |
| `tokens/semantic.ts`   | `semanticColorsLight`, `semanticColorsDark` | Semantic aliases of primitives. **Dark must mirror every light key.**                          |
| `tokens/scales.ts`     | `spacing`, `radius`, `sizes`, legacy scales | Meridian px values; legacy scales retain old screen helpers. Radius is integer.                |
| `tokens/typography.ts` | `textStyles`, `TypographyVariant`           | Saira headings/actions and Source Sans 3 body/labels. Consume via `Text`.                      |
| `tokens/index.ts`      | —                                           | Barrel; import from `@/theme/tokens`.                                                          |

Source JSON: `tokens/tokens.tokens.json` (resolved native colors/scales, not DTCG) and `tokens/textStyles.json` (logical FigCraft typography). Native adapters consume them directly.

## Config wiring (`_config.ts`)

- Both color modes expose semantic tokens only, including `skeleton` and old screen aliases.
- `gutters = [...spacing, ...legacySpacing]`; new UI uses Meridian's 4/8pt rhythm.
- `borders.radius = [...radius, ...legacyRadius]`; `borders.widths = [1, 2]`.
- Variants: `default` (light) and `dark` only. `Variant` is a `const enum`.

`generateConfig()` (`ThemeProvider/generateConfig.ts`) deep-merges the selected variant on top of the default config.

## Consuming the theme

```tsx
const {
  colors,
  gutters,
  borders,
  fonts,
  backgrounds,
  components,
  variant,
  navigationTheme,
} = useTheme();
```

`useTheme()` throws outside `ThemeProvider`. Components use **semantic** color keys (`colors.textPrimary`, `colors.surfaceCard`, …) — not primitive names.

## How to add / change a token

1. Update the FigCraft design first, then its native snapshot in `tokens/tokens.tokens.json`.
2. Add semantic roles to both JSON modes; `semantic.ts` retains compatibility aliases for existing screens.
3. Spacing/radius → add to the relevant array in `tokens/scales.ts` (radius must stay integer).
4. Typography → edit `tokens/typography.ts`, then use the `Text` atom (`@/components/atoms/Text`) with the new `variant`.
5. Verify with `yarn lint` and `yarn test`.

Notes:

- `skeleton` aliases `bgSubtle` in both modes.
- Enum-like keys (e.g. a new `TypographyVariant`) come from the `const` objects; don't hand-write unions elsewhere.

## The `Text` atom

`src/components/atoms/Text/Text.tsx` renders themed text: `variant` (default `bodyPrimary`, an alias of `body`) sets the text style, `color` (default `textPrimary`) accepts a semantic key or raw color. New UI uses `display`, `heading1`–`heading4`, `body`, `bodySmall`, `label`, `button`, `caption`, `codeInput`, or `completedItem`.

## Fonts

- Files live in `src/theme/assets/fonts/` and are declared in `react-native.config.js`.
- Variable originals live in `design/fonts/`. `scripts/prepare-fonts.py` (FontTools) generates eight static faces in `src/theme/assets/fonts/`, with native-safe names and italic asset suffixes. Inter is removed.
- Runtime families: `SairaMedium`, `SairaSemiBold`, `SourceSans3Regular`, `SourceSans3SemiBold`. Use the token adapter instead of logical design font names or weight overrides.
- After adding/renaming fonts, run `npx react-native-asset` and do a **full native rebuild** (Metro reload is not enough).

## Conventions & guardrails

- Use `type`, never `interface` (`@typescript-eslint/consistent-type-definitions`).
- Object keys are alphabetical (perfectionist auto-fix): run `./node_modules/.bin/eslint . --fix`.
- `no-magic-numbers` is **disabled** for `**/theme/*.ts` and `**/theme/tokens/*.ts`.
- Token files may carry short doc comments; components should stay self-documenting.

## Gotchas

- The theme variant is persisted in MMKV under the `'theme'` key (`storage.getString('theme')`).
- Forgetting a dark counterpart in `semantic.ts` yields an untested/undefined color in dark mode.
- Radius values must be whole pixels — `borders` only supports integers.
