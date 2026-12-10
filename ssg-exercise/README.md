# SSG Exercise: Eleventy

Builds two pages from the Time Blocks portfolio, Home (`index.html`) and
About (`about.html`). Both use one shared layout (`src/_includes/base.njk`) and
one shared footer (`src/_includes/footer.njk`).

## Install dependencies

```bash
cd ssg-exercise
npm install
```

## Build

```bash
npm run build
```

The generated site is written to `_site/`.

## Preview locally

```bash
npm start
```

Open the address Eleventy prints (usually http://localhost:8080/) and visit:

- `index.html` (Home)
- `about.html` (About)

Press Ctrl+C to stop the server.

## Check the shared section

Edit `src/_includes/footer.njk`, rebuild with `npm run build` (or let
`npm start` rebuild automatically), and refresh both pages. Both show the change.