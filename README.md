# bitcraft

CV and portfolio of Manuel Kugelmann, Bitcraft IT Consulting.

| | Link | Branch |
|---|---|---|
| **Release** | https://manuelkugelmann.github.io/bitcraft/ | `main` |
| **Dev** | https://manuelkugelmann.github.io/bitcraft/dev/ | `dev` |

Any other branch is published under `/bitcraft/<branch>/` and removed again when the branch is deleted.

## How it works

- `content/cv.js` holds all text. The page, the 3D scene and the printed CV are built from it.
- The page is plain HTML and CSS. It works without scripts and without WebGL, and it prints as a CV.
- On top of it runs a three.js scene. Scrolling flies through the projects: distant bubbles show a picture and a title,
  the details fill in up close.
- Each project has a sculpture, modelled in code (`tools/sculptures.mjs`) and baked into a signed distance volume. The
  shader (`src/scene/sculpture.js`) marches through two volumes at once and blends them, so one object melts into the next.

## Commands

```bash
npm install
npm run dev                          # http://localhost:8090
npm test
npm run build
npm run sculpt -- puffer             # bake one sculpture (all without a name)
npm run shots -- thumbs puffer       # its thumbnail, rendered in the installed Chrome
npm run shots -- page 0 1 1.5 --tall # pictures of the flight in shots/
npm run shots -- fallback --soft     # a device without a graphics card must land on the flat page
npm run shots -- page 0 --size=1200x630 --out=public/og.jpg   # the link preview image
```

Fonts: Bodoni Moda, IBM Plex Sans and IBM Plex Mono (SIL Open Font License), served from this site.

## Picture credits

- `public/img/autostadt.webp`: car tower at the Autostadt, Wolfsburg. Photo by Triple-green, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ausliefert%C3%BCrme_(37289468880).jpg); cropped and scaled, and offered here under the same licence.
- `public/img/setalight.webp`: set.a.light 3D, version 2.5, from the [press material](https://www.elixxier.com/en/press/) of elixxier Software GmbH; cropped and scaled.

