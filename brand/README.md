# Devidian brand

## Logo files

| File | Use |
|---|---|
| `logo.svg` | Main mark with full detail, for 48px and up |
| `logo-small.svg` | Simplified mark for 32px and below (no hairlines) |
| `logo-mono-white.svg` / `logo-mono-black.svg` | Single colour, for watermarks, print and stamps |
| `app-icon.svg` | Mark on a dark rounded tile |
| `wordmark-on-dark.svg` / `wordmark-on-light.svg` | Mark + "Devidian". Convert the text to outlines in Figma before final use |
| `og-image.svg` | Source for `public/og-image.png` (1200×630 link preview) |
| `logo-1024.png` | Large transparent PNG |
| `email/logo-48@2x.png`, `@3x` | Mail header logo. Show it at 48×48: mail clients don't support SVG |

## Web assets (`/public`)

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#0f0f11">
<meta property="og:image" content="/og-image.png">
```

## Colours

| Token | Hex | Use |
|---|---|---|
| `obsidian-100` | `#e6ddff` | Highlights |
| `obsidian-300` | `#b9a2ff` | Light facet, hover |
| `obsidian-500` | `#7c5cff` | Primary accent, links, buttons |
| `obsidian-700` | `#4c27c4` | Pressed states, dark facet |
| `obsidian-900` | `#2a1270` | Deep shadow |
| `bg` | `#0f0f11` | App background |
| `panel` | `#16161a` | Panels, cards |
| `border` | `#26262b` | Hairlines |
| `text` | `#f4f2fa` | Primary text |
| `text-muted` | `#a7a3b8` | Secondary text |

## Typography

- **Inter** for UI and the wordmark
- **JetBrains Mono** for code
