# Mints Global website

One-page site for Mints Global, a Dubai agency for marketing, software and cybersecurity. Plain HTML, CSS and JavaScript, with no build step.

## Run it locally

Opening `index.html` directly won't work, because browsers block JavaScript modules on `file://`. Start a small server in this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page content, styles, menu and scroll control for the opening flight |
| `scene.js` | The 3D opening: orbit, dawn fog, Burj Khalifa |
| `astronaut.js` | The astronaut model |
| `sections.js` | The live scene in every other section, plus services, portfolio, process and team content |
| `logo.js` | Mints logo outlines |
| `land.js` | Land dots for the globe |
| `img/` | Portfolio, team and client logo images |
| `vendor/` | Third-party libraries and font, with their licences |

## Common edits

- **Portfolio:** the `work` list in `sections.js` (image name, category, width divided by height, caption)
- **Team:** the list under "crew" in `sections.js`
- **Client logos:** `names` under "clients in orbit" in `sections.js`, with images named `img/o-<name>.png`
- **Email and phone:** search for `mintsglobal.ae` and `+971` in `index.html` and `sections.js`

## Publish

Works on any static host. For GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

## Third-party

three.js (MIT), Lenis (MIT), Host Grotesk (SIL Open Font License), Natural Earth land data (public domain).
