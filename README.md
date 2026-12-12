# Cloud Data Centre Twin: website

The site for Cloud Data Centre Twin, a live 3D twin of an OpenStack cloud. GitHub Pages serves this repo as it is:
https://sheridanzzz.github.io/cloud-data-centre-twin/

- `index.html`, `js/landing.js`: the landing page, with a rack you can drag VMs around and plan a consolidation on.
- `app.html`, `js/app.js`: the twin in the browser. The page asks for the cloud and shows each loading step while the
  Unity build in `unity/` loads behind it.
- `img/screenshots/`: real captures of the app. `BRIEF.md` there is the brief for retouching them.
- `img/brand/`: the Mirrored Rack logo.

Try it locally with `python3 -m http.server 8000`. The 3D view needs a cloud: the demo cloud
(`python3 tools/fake_openstack.py` in the app's repo), or a real one through `tools/cloud_proxy.py --origin
https://sheridanzzz.github.io`, because OpenStack doesn't allow requests from web pages by default.

The Unity build comes from the app's repo: `Unity -batchmode -quit -projectPath . -buildTarget WebGL -executeMethod
Build.WebGL` writes into `site/`, which is a clone of this repo.
