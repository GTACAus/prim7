# Prim7

Interactive lessons for primary students (a pretask, Lessons 1–8 and a plant experiment), built with Vue 3 and Vite.

## Getting started

**Windows (quick setup):** double-click `setup.cmd`. It installs Node.js (22.18 or later), the npm packages and the recommended VS Code extensions. `uninstall_all.cmd` removes them.

**Manual setup:** install [Node.js](https://nodejs.org) 22 or later, then run:

```sh
npm install
npm run dev
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server with hot reload |
| `npm run build` | Builds the production site into `dist/` |
| `npm run preview` | Serves the built `dist/` locally, at `/prim7/` |
| `npm run storybook` | Opens Storybook on port 6006 |

## Styling

See [docs/STYLE_GUIDE.md](docs/STYLE_GUIDE.md) for the cascade layers, design tokens,
themes and shared components.

## Project structure

```
src/
  views/        one page per lesson (routes are registered in src/main.js)
  components/   shared UI components
  composables/  shared logic
  stores/       Pinia stores
  styles/       global styles
  utils/        helpers, including asset()
public/         images, videos, PDFs and worksheets, copied into the build as they are
```

### Referencing files in `public/`

The site is served from a subfolder, so always build URLs to files in `public/` with `asset()`:

```js
import { asset } from "@/utils/asset";
asset("images/lesson5/tree.png"); // "/prim7/images/lesson5/tree.png" once deployed
```

Paths such as `/images/...` or `../images/...` work in development but break once the site is deployed. In CSS, `url(/images/...)` is fine, because Vite adds the base path there itself.

## Deployment

### GitHub Pages (automatic)

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it. You can also run it by hand from the **Actions** tab. First-time setup: in the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.

### Your own web server

1. **Build.** The site expects to be served from `/prim7/`:

   ```sh
   npm ci
   npm run build
   ```

   To serve it from the domain root instead, set `BASE_PATH` when you build:

   ```powershell
   $env:BASE_PATH = "/"; npm run build
   ```

   Run `npm run preview` to check the build before you upload it.

2. **Upload.** Copy the *contents* of `dist/` into the server's `prim7/` folder, or into the web root if you built with `BASE_PATH=/`. `dist/` is not committed, so always build it fresh.

3. **Set up fallback routing.** The app uses HTML5 history routing, so the server must answer unknown paths with `index.html`. Without this, refreshing a page such as `/prim7/lesson3` returns a 404. Use the snippet for your server.

   **Apache** (`prim7/.htaccess`):

   ```apache
   FallbackResource /prim7/index.html
   ```

   **Nginx:**

   ```nginx
   location /prim7/ {
       try_files $uri $uri/ /prim7/index.html;
   }
   ```

   **IIS** (`prim7/web.config`; needs the [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite) module):

   ```xml
   <?xml version="1.0" encoding="UTF-8"?>
   <configuration>
     <system.webServer>
       <rewrite>
         <rules>
           <rule name="SPA fallback" stopProcessing="true">
             <match url=".*" />
             <conditions>
               <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
               <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
             </conditions>
             <action type="Rewrite" url="/prim7/index.html" />
           </rule>
         </rules>
       </rewrite>
     </system.webServer>
   </configuration>
   ```

   If the server can't rewrite URLs, copy `index.html` to `404.html`. This is the same workaround the GitHub Pages workflow uses.

> **Note:** The site loads its fonts from `fonts.googleapis.com`. On a filtered school network, that domain must be allowed.

## Attributions

Image credits are listed in `public/images/lesson*/attributions.txt`.
