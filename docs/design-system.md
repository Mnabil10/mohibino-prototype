# Design system

Live reference: `#/design-system` (every component below is rendered and interactive there, in Arabic RTL and English LTR).

## Brand

- **Name:** MOHIBINO · موهبينو
- **Tagline:** Every Talent Deserves a Stage · كل موهبة تستحق فرصة للظهور
- **Launch descriptor:** Sports Talent Network · منصة اكتشاف وتطوير المواهب الرياضية
- **Logo (approved assets only):** `public/brand/mohibino-app-icon.svg` (the mark, rendered by `LogoMark`; also `public/favicon.svg`) and `public/brand/mohibino-primary-bilingual.svg` (full bilingual lockup with navy artwork, rendered by `LogoLockup` on light surfaces). On dark surfaces `Logo inverted` shows the app icon with the brand name beside it. No code-drawn marks remain.
- **Tone:** trustworthy, professional, energetic, modern — not a game.

## Colour tokens

Defined in `src/index.css` inside `@theme`, consumed as Tailwind utilities (`bg-navy`, `text-ink-2`, `border-line`, …).

| Token | Hex | Notes |
|---|---|---|
| `navy` | `#061A3A` | Midnight Navy — brand primary, sidebars, heroes |
| `navy-2`, `navy-3` | `#0C2A57`, `#163A70` | Hover/raised navy |
| `emerald` | `#00D46A` | Primary button fill, active nav, success fill (use navy text on it) |
| `emerald-ink` | `#007A3D` | Emerald for text on white (AA) |
| `emerald-soft` | `#E3FBEF` | Tinted backgrounds |
| `cyan` | `#00AEEF` | Electric Cyan — focus ring, info, AI |
| `cyan-ink` | `#00668C` | Cyan for text on white (AA) |
| `gold` | `#FFB800` | Gold Spark — featured, discovery, prototype label |
| `canvas` | `#F4F7F9` | Background |
| `surface` | `#FFFFFF` | Cards |
| `ink` | `#0B1220` | Main text |
| `ink-2` | `#566880` | Secondary text |
| `line` | `#DCE4EA` | Borders |
| `success` / `warning` / `error` | `#16A34A` / `#D97706` / `#DC2626` | Status (+ `-soft` backgrounds) |

## Typography

| Style | Size / weight | Usage |
|---|---|---|
| Display | 34–56 / 800 | Landing hero |
| H1 | 22–26 / 800 | `PageHeader` title (one per page) |
| H2 | 16–19 / 800 | Card and section titles |
| Body | 14 / 400–600 | Default |
| Caption | 11.5–12.5 / 600–700 | Meta, labels, badges |

Fonts: **Cairo** (Arabic, default `lang="ar"`) and **Inter** (`lang="en"`), self-hosted through `@fontsource-variable/*`. Numbers use Latin digits in both languages for legible statistics (`.num` = tabular numerals).

## Spacing, radius, elevation

- 4-px spacing scale (Tailwind defaults). Page padding 16/24/32 px by breakpoint.
- Radius: inputs/buttons 12 px, cards 16 px (`--radius-card`), dialogs 24 px.
- Shadows: `--shadow-card` (subtle) and `--shadow-pop` (menus, dialogs, toasts).
- Motion: short `rise` entrance and skeleton shimmer; everything is disabled under `prefers-reduced-motion`.

## RTL / LTR rules

- `<html dir>` and `lang` switch with the language; all layout uses logical utilities (`ms-*`, `pe-*`, `start-*`, `end-*`, `text-start`).
- Directional icons (arrows, chevrons) flip with `rtl:-scale-x-100` / `ltr:rotate-180`.
- Video timelines, OTP fields and URLs are forced `dir="ltr"` because time and codes read left-to-right.

## Components

| Group | Components (file) |
|---|---|
| Layout | `PrototypeToolbar`, `DeviceFrame`, `AppShell` (role sidebar + top bar + mobile bottom nav + drawer), `PublicLayout` (`PublicHeader`, `PublicFooter`), `AuthLayout`, `ReferenceLayout`, `PageHeader`, `Breadcrumbs` (`components/layout`) |
| Actions | `Button` (primary, secondary, ghost, danger, dark, gold, outline-light; sm/md/lg; loading), `LinkButton`, `IconButton` (with badge) (`ui/primitives`) |
| Inputs | `Field`, `Input`, `PasswordInput`, `SearchInput`, `Textarea`, `Select`, `MultiSelect`, `DateField`, `Checkbox`, `RadioGroup`, `Toggle`, `OtpInput` |
| Navigation | `Tabs`, `Stepper`, `Pagination` |
| Indicators | `Badge` (8 tones), `Chip`, `SimTag`, `Avatar`, `ProgressBar`, domain status badges (player, visibility, video, contact, consent) |
| Cards | `Card`, `CardHeader`, `StatCard`, `ProgressCard`, `PlayerCard`, `AcademyCard`, `VideoCard`, `ConsentCard`, `NotificationItem` |
| Data | `DataTable` (table → stacked cards under `md`), `RadarChart`, `AttributeBars`, `BarChart`, `Sparkline`, `Timeline`, `ComparisonTable`, `KeyValue` |
| Feedback | `ToastProvider/useToast`, `Modal` (bottom sheet on mobile), `Drawer`, `ConfirmDialog`, `Callout`, `EmptyState`, `ErrorState`, `PermissionDenied`, `Skeleton`, `LoadingSkeleton`, `ScreenState` |
| Video & AI | `FileUpload`, `AiProgress`, `VideoThumb`, `VideoTimeline`, `SimulatedYouTube` |

## Accessibility conventions

- Visible 3-px cyan focus ring on every focusable element; skip-to-content button.
- Dialogs and drawers: `role="dialog"`, `aria-modal`, labelled titles, Escape to close, focus trap and focus return, body scroll lock.
- Toggles use `role="switch"` + `aria-checked`; tabs use `role="tab"` + `aria-selected`; progress uses `role="progressbar"`.
- Icon-only buttons always have `aria-label`; charts expose an `aria-label` summary.
- Toasts announce through an `aria-live="polite"` region.
- Text colours meet WCAG AA on their backgrounds (emerald/cyan text uses the `-ink` variants).
