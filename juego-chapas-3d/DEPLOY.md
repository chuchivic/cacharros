# Publicar Chapas 3D

El proyecto es **100 % estático**: `index.html` + `styles.css`, sin build, sin dependencias npm.
Eso significa que cualquier hosting de ficheros sirve. Tres opciones, de más simple a más flexible.

> **Estado actual: ya está publicado** con la Opción 1 ✅
> * Juego: <https://chuchivic.github.io/juego-chapas-3d/>
> * Repo: <https://github.com/chuchivic/juego-chapas-3d> (público, rama `main`)
> * Pages: *Deploy from a branch* → `main` / `/` (build `legacy`, HTTPS forzado, `.nojekyll` incluido)
>
> Comprobado el día de la publicación: `/` → `200 text/html` (43 777 B), `/index.html` → `200`,
> `/styles.css` → `200 text/css` (4 214 B), título “Chapas 3D — tira y suelta”.
> Desde entonces basta `git push origin main` para republicar.

Ya viene preparado:

| Fichero | Para qué |
| --- | --- |
| `.nojekyll` | Evita que GitHub Pages pase el sitio por Jekyll (publica más rápido y sin sorpresas) |
| `vercel.json` | Solo si se usa Vercel: cabeceras de seguridad y HTML sin caché |
| `.gitignore` | `.vercel/`, `node_modules/`, logs, ficheros de sistema |

En este equipo la clave SSH de GitHub está en **WSL** (`~/.ssh/id_ed25519`, cuenta `chuchivic`),
así que los `git push` hay que hacerlos desde la terminal de WSL, no desde PowerShell.

---

## Opción 1 — GitHub Pages (recomendada) 🥇

Un solo sitio: el repo hace de código y de hosting, gratis, HTTPS y CDN de GitHub incluidos.
URL final: <https://chuchivic.github.io/juego-chapas-3d/>

### 1. Crear el repo vacío (una vez, 20 s) — ya hecho ✅

> Referencia por si algún día se recrea el repo; hoy ya existe y está enlazado como `origin`.

Abre <https://github.com/new> y rellena:

* *Repository name*: `juego-chapas-3d`
* *Public* (Pages gratis solo en repos públicos con cuenta free)
* **No** marques *Add a README*, **ni** `.gitignore`, **ni** licencia (el repo local ya los tiene)

O por URL directa: <https://github.com/new?name=juego-chapas-3d&owner=chuchivic>

### 2. Subir el código (desde WSL)

```bash
cd /mnt/c/Users/chuchivic/.cline/data/workspaces/chat/juego-chapas-3d
git remote add origin git@github.com:chuchivic/juego-chapas-3d.git
git branch -M main
git push -u origin main
```

### 3. Activar Pages (una vez, 3 clics)

Repo → **Settings** → **Pages** → *Build and deployment*:

* *Source*: **Deploy from a branch**
* *Branch*: **main** / **/ (root)**
* **Save**

En 30–60 s el sitio está en `https://chuchivic.github.io/juego-chapas-3d/`.
A partir de ahí, cada `git push` a `main` republica solo (tarda un poco por la CDN).

### Alternativa sin clics: todo con GitHub CLI (es lo que se usó)

`gh` está instalado en WSL (`~/.local/bin/gh`, v2.106.1). Secuencia completa, de cero a publicado:

```bash
gh auth login --hostname github.com --git-protocol ssh --web   # una vez: código de 8 caracteres
gh repo create juego-chapas-3d --public --source . --remote origin --push \
   --description "Chapas 3D - juego three.js con tiro por arrastre"
printf '{"source":{"branch":"main","path":"/"}}' \
  | gh api --method POST repos/chuchivic/juego-chapas-3d/pages --input -
gh api repos/chuchivic/juego-chapas-3d/pages      # hasta que status sea "built"
```

Ojo: el JSON del `POST` hay que pasarlo **literal** (fichero o `printf` sin comillas escapadas);
si se manda con `\"` dentro, la API responde `400 Problems parsing JSON`. Pasados ~30-60 s el
sitio queda vivo en `https://chuchivic.github.io/juego-chapas-3d/`.

Si algún día hay que repetirlo desde otro sitio con token personal (`repo` clásico, o *fine-grained*
con *Pages: Read and write* y *Administration: Read and write*):

```bash
curl -X POST -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Accept: application/vnd.github+json" \
     https://api.github.com/repos/chuchivic/juego-chapas-3d/pages \
     -d '{"source":{"branch":"main","path":"/"}}'
```

---

## Opción 2 — Vercel

Útil si quieres *Preview Deployments* por rama y dominios propios con un clic.
`vercel.json` ya está puesto.

**a) Arrastrar la carpeta (sin terminal):** <https://vercel.com/new> → *Deploy without Git* →
arrastra la carpeta → *Project name* `juego-chapas-3d` → **Deploy**.
Queda en `https://juego-chapas-3d.vercel.app`.

**b) CLI:**

```powershell
cd C:\Users\chuchivic\.cline\data\workspaces\chat\juego-chapas-3d
npx --yes vercel@latest login     # abre el navegador, una vez
npx --yes vercel@latest --prod    # publica
```

Sin login interactivo (CI): token de <https://vercel.com/account/tokens> y
`npx --yes vercel@latest --prod --yes --token $env:VERCEL_TOKEN`.

**c) Conectado al repo de GitHub (auto-deploy):** <https://vercel.com/new> →
*Import Git Repository* → `juego-chapas-3d`. Ajustes: *Framework* `Other`, *Build Command*
vacío, *Output Directory* `./`, *Install Command* vacío.

> Ojo: no mezcles Pages y Vercel sirviendo el mismo repo sin querer; si usas Vercel, borra el
> *custom domain* que no uses para no tener dos versiones vivas.

---

## Opción 3 — Otros hostings estáticos

| Servicio | Cómo | Nota |
| --- | --- | --- |
| **Netlify Drop** | <https://app.netlify.com/drop> y arrastras la carpeta | Sin CLI, te da URL `*.netlify.app` |
| **Cloudflare Pages** | *Upload assets* o conectas el repo | Muy rápido, plan free generoso |
| **surge.sh** | `npx surge` en la carpeta | Pide email/contraseña la primera vez |

En todos: *build command* vacío y *output/public directory* = raíz del proyecto.

---

## Comprobaciones después de publicar

* La URL responde `200` y el título es “Chapas 3D — tira y suelta”.
* `styles.css` carga con `Content-Type: text/css` (si sale `text/html`, es un 404 disfrazado:
  revisa que esté en la raíz de la rama publicada).
* DevTools → Network: `three.module.js` desde `unpkg.com` con `200`.
* En móvil: el `viewport` ya está puesto y el arrastre usa eventos *pointer*, así que funciona
  con dedo.

## Notas

* **Sin variables de entorno, sin backend, sin API keys.**
* **Dependencia externa:** three.js r160 se descarga del CDN de unpkg (ver el `importmap` de
  `index.html`). Si quieres que el juego funcione sin internet, guarda
  `three.module.js` en `vendor/three.module.js` y cambia el `importmap` a esa ruta relativa.
* **Rutas relativas:** `index.html` referencia `styles.css` sin `/` delante, así que funciona
  igual en la raíz (`vercel.app`) que en un subdirectorio (`github.io/juego-chapas-3d/`).
* **`localStorage`** (récord y preferencia de música) es por navegador y **por origen**: el
  récord de `file://` no se hereda al dominio publicado.
* **GitHub Pages y la caché:** tras un push, los ficheros pueden tardar ~1 min en refrescarse;
  fuerza recarga con Ctrl+F5 si ves la versión vieja.
