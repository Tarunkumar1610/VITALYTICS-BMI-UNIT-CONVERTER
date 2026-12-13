# VITALYTICS – Body Metrics & Unit Studio

A static, zero-build web application combining a precision **BMI Calculator** and a **Multi-Category Unit Converter**, styled with a futuristic dark glassmorphic UI and neon-lime accents.

## Features

- **BMI Studio**
  - Metric (`cm` / `kg`) and Imperial (`ft` + `in` / `lbs`) unit systems with automatic unit conversion on toggle.
  - Real-time BMI calculation with synced numeric & slider controls and input validation.
  - Animated SVG circular gauge with color-coded health category badge, healthy weight range, and BMI Prime.
  - Clinical WHO adult reference spectrum highlighting the active category.
  - Persistent `localStorage` calculation history with snapshot tags, one-click reload, and deletion.
  - Delta Analyzer comparing any saved baseline against live inputs or another saved record.

- **Unit Studio**
  - 6 categories: **Length**, **Weight**, **Temperature**, **Speed**, **Volume**, and **Time**.
  - Instant conversion with formula readout, quick presets, and an interactive **All-Unit Matrix**.
  - One-click **Swap Units** button with animation, **Copy Result** / **Copy Equation**, and `localStorage` conversion history.

## GitHub Pages Deployment

1. Push the contents of this folder to a GitHub repository (with `index.html` at the repository root or `/docs`).
2. In GitHub: **Settings → Pages → Build and deployment → Deploy from a branch**.
3. Select your branch and root folder (`/`), then save. No build step is required.
