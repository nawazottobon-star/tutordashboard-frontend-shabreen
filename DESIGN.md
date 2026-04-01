# Tutor Frontend Design System

This document outlines the design tokens and visual guidelines for the Tutor Frontend project (Ottolearn / TD).

## 🎨 Color Palette

### Core Theme Colors (Light/Global)
| Token | Variable | Preview (HSL/Hex) | Usage |
| :--- | :--- | :--- | :--- |
| **Primary** | `--primary` | `221 83% 53%` | Primary actions, branding, links |
| **Background** | `--background` | `154 21% 96%` | Page background |
| **Foreground** | `--foreground` | `222 30% 20%` | Body text, headings |
| **Card** | `--card` | `0 0% 100%` | Component containers |
| **Destructive**| `--destructive`| `0 84% 60%` | Error states, dangerous actions |

### Retro Premium Palette (Ottolearn)
These colors define the unique aesthetic of the "Tutor" experience.
- **Teal**: `#244855` (`--retro-teal`) — Main brand accent, deep and professional.
- **Salmon**: `#E64833` (`--retro-salmon`) — Highlight color, call-to-actions.
- **Sage**: `rgb(216, 234, 211)` (`--retro-sage`) — Subtle utility/success background.
- **Cream**: `#FBE9D0` (`--retro-bg`) — Warm, premium page background variant.
- **Cyan**: `#90AEAD` (`--retro-cyan`) — Secondary accents.

---

## 🔠 Typography

The project uses a hybrid typography system for professional readability and premium feel:

- **Sans (System/UI)**: `Inter, sans-serif`
  - Used for buttons, navigation, dashboard data, and general UI.
- **Serif (Editorial)**: `Georgia, serif`
  - Used for section headers and pull quotes to add a "classic" or "academic" feel.
- **Mono (Technical)**: `JetBrains Mono, monospace`
  - Used for code snippets, technical data, and small metadata labels.

---

## 💎 Design Elements & Interactions

### The Elevate System
The project implements a custom interaction system defined in `index.css`:
- **Hover/Active States**: Uses `--elevate-1` (3% black) and `--elevate-2` (6% black) as semi-transparent overlays to create depth without changing Hue/Sat/Lightness values directly.
- **Micro-animations**: Transition durations are standardized at `0.3s ease` for background, color, and border changes.

### Premium Components
- **Highlight Premium**: Uses a skewed background (`--retro-salmon`) behind text to create a hand-drawn / "highlighter" look.
- **Animated SVG Buttons**: Implements `outer-dashoffset` and `inner-dashoffset` animations for an extremely high-end, alive interaction.
- **Card Scaling**: Cards use `.card-scale` to scale by `1.02` on hover with a smooth ease-in-out.

---

## 🚀 Landing Page Strategy
For the landing page, ensure the following hierarchy is maintained:
1. **Hero**: High contrast using **Retro Teal** and **Salmon**. Use the `animate-float` badge effects.
2. **Sections**: Alternate between `var(--background)` and `var(--retro-bg)` to maintain interest.
3. **Typography**: Large Serif headings (`prose h1`) paired with clean Sans subtext.
