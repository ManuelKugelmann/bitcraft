# bitcraft

CV and portfolio of Manuel Kugelmann, Bitcraft IT Consulting.

| | Link | Branch |
|---|---|---|
| **Release** | https://manuelkugelmann.github.io/bitcraft/ | `main` |
| **Dev** | https://manuelkugelmann.github.io/bitcraft/dev/ | `dev` |

Any other branch is published under `/bitcraft/<branch>/` and removed again when the branch is deleted.

## How it works

- `content/cv.js` holds all text. The page, the 3D reel and the printed CV are built from it.
- The page is plain HTML and CSS. It works without scripts and without WebGL, and it prints as a CV.
- On top of it runs a three.js scene: a reel of figures drawn in light lines, one per project. Every figure is the same
  2000 short pieces that follow each other along its lines (`src/scene/lines-format.js`), so one figure flows into the next. The reel
  plays by itself and stops at the first wheel, touch or key; the Play button starts it again.
- Most figures are rebuilt from a picture. `tools/trace.py` estimates depth (Depth Anything V2 Small), traces the depth
  discontinuities and creases, rebuilds the chains as straight runs, arcs, ellipses and smooth curves, and gives each
  point its depth: `traces/<id>.json`. The depth is rebuilt too: an ellipse lies in one plane, a straight line stays
  straight in space, so the figure holds its shape when it turns.
- Pointing at a figure (or tapping it) brings up the picture it comes from: first as points in space, each at the depth
  of its pixel (`public/img/<id>-depth.png`), then the figure turns to where the picture was taken from and the points
  grow until they close into it. The lines are moved onto the rays towards the camera for that, so every line lies
  exactly on its place in the picture, wherever the figure stands in the window.
  Three figures are drawn in code (`tools/drawn.mjs`). `tools/figures.mjs` cuts all of them into pieces: `public/lines/<id>.lin`.
- `refs/` (not in the repository) keeps the reference pictures, with `refs/SOURCES.md` listing where each one comes from
  and `refs/_trace.sh` recording which picture and options each figure is rebuilt from.

## Commands

```bash
npm install
npm run dev                          # http://localhost:8090
npm test
npm run build
python -I tools/trace.py <picture> <id> [--crop=l,t,r,b] [--photo=n] [--rounds=n] [--preview=out.jpg]   # needs opencv, scipy, torch, transformers
node tools/figures.mjs [id ...]      # traces and drawings -> public/lines
npm run shots -- thumbs [id ...]     # thumbnails, rendered in the installed Chrome
npm run shots -- page 0 1 1.5 --tall # pictures of the reel in shots/ (--photo: with the picture shown)
npm run shots -- fallback --soft     # without a graphics card: the flat page, or the reel at 18 frames a second or more
node tools/fit.mjs                   # every stop on ten window sizes: text and figure fit, pointing and tapping show the picture, lines lie on it
npm run shots -- page 0 --size=1200x630 --out=public/og.jpg   # the link preview image
```

Fonts: IBM Plex Sans and IBM Plex Mono (SIL Open Font License), served from this site.

## Picture credits

Pictures from client sites are used with the clients' consent; each is shown with its credit and a link to its source.

- `public/img/vending.webp`: iovent GmbH, from [iovent.net](https://www.iovent.net/whitepaper-tankstelle); cropped.
- `public/img/wheel.webp`: Usaneers GmbH, 2017 (the fluX traffic simulation), from the [archived samples page](https://web.archive.org/web/20170811132608/http://www.usaneers.de:80/index.php/samples); cropped.
- `public/img/vr.webp`: Usaneers GmbH, 2017, from the [archived samples page](https://web.archive.org/web/20170811132608/http://www.usaneers.de:80/index.php/samples); cropped.
- `public/img/softbox.webp`: set.a.light 3D, version 2.5, from the [press material](https://www.elixxier.com/en/press/) of elixxier Software GmbH; cropped.
- `public/img/ship.webp`: key art of Warstory – Europe in Flames, Chimera Entertainment GmbH, from [chimera-entertainment.com](https://chimera-entertainment.com/warstory/); cropped.
- `public/img/parking.webp`: from [palis.de](https://www.palis.de/automatic-parking-products/round-palis/); cropped.
- `public/img/joyce.webp`: Schneider Joyce PCW 8256. Photo by Bobo11, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Schneider-Joyce-PCW-8256--Museum-Enter-6094720_(cropped).jpg); cropped and scaled, and offered here under the same licence.
