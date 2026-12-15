# Cloud Data Centre Twin: website

The site for Cloud Data Centre Twin, a live 3D twin of an OpenStack cloud. GitHub Pages serves this repo as it is:
https://sheridanzzz.github.io/cloud-data-centre-twin/

- `index.html`, `css/site.css`, `js/landing.js`: the landing page: the rack hero, the VM migration, and a rack you can drag VMs around and plan a consolidation on.
- `app.html`, `css/connect.css`, `js/app.js`: the twin in the browser. The page asks for the cloud and shows each loading step while the
  Unity build in `unity/` loads behind it.
- `img/screenshots/`: real captures of the app. `BRIEF.md` there is the brief for retouching them.
- `img/brand/`: the Mirrored Rack logo. `assets/`: the two registered layers of the Rack A render (case and sliding tray).
- `fonts/`: Archivo and IBM Plex Mono, self-hosted, with their OFL licences.
- `REDESIGN.md`: the design direction, motion vocabulary and storyboard.
- `tests/rack.html`: open this page on the local server to check the hero presets, reset and sandbox isolation.

The site ships with compiled Tailwind utilities. Only when changing utility classes in the HTML, regenerate from this directory:

```sh
echo '@tailwind utilities;' | npx --yes tailwindcss@3.4.17 -i - --content './*.html' -o css/utilities.css --minify
```

Try it locally with `python3 -m http.server 8000`. The 3D view needs a cloud: the demo cloud
(`python3 tools/fake_openstack.py` in the app's repo), or a real one through `tools/cloud_proxy.py --origin
https://sheridanzzz.github.io`, because OpenStack doesn't allow requests from web pages by default.

The Unity build comes from the app's repo: `Unity -batchmode -quit -projectPath . -buildTarget WebGL -executeMethod
Build.WebGL` writes into `site/`, which is a clone of this repo.
