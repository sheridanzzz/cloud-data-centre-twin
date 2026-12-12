# Brief: polish the website screenshots

You are editing the four screenshots the Cloud Data Centre Twin website shows, in this folder of the website's repo
(github.com/sheridanzzz/cloud-data-centre-twin). They are real captures of the app (a Unity 3D digital twin of an
OpenStack cloud), taken straight from its renderer with no window frame:

| File | Shows | Used for |
|---|---|---|
| `twin-consolidation-plan.jpg` | Three open racks with a consolidation plan panel (top centre) and an alerts list (top right) | "What-if, before Nova hears about it" |
| `twin-racks-alerts.jpg` | Three open racks with the alerts panel (top right) | "Problems have a place" |
| `twin-racks-open.jpg` | Three open racks from the other side, servers pulled out, VMs as coloured blocks | The wide image, "One room, however many racks" |
| `twin-servers-closeup.jpg` | Two servers pulled out of a rack: VMs on the board, front panels with power and temperature | The spec sheet figure |

## Goal

Make them look polished and consistent on a near-black page, without changing what the app shows. They must stay
honest screenshots of a real product.

Brand colours: page #0B0D10, graphite #171B22, titanium text #E8EDF3, electric teal #00D4C8.

## You may

- Sharpen, denoise and remove compression artefacts.
- Give all four one consistent colour grade: slightly deeper blacks, the light grey floor toned down towards graphite
  (#171B22 to #2A303A) so the racks stand out on the dark page. Keep the floor grid lines visible.
- Soften or crop out the one-line help text and the "Live" timeline bar along the bottom edge, if a crop keeps 16:10.

## You must not

- Change, retype, redraw or blur any text or number: panel text, alerts, rack labels, server names, watts, temperatures.
  Image models garble small text, so keep the original pixels of every text panel: edit the 3D scene and paste the
  untouched panels (top-left status box, top-centre consolidation panel, top-right alerts list) back on top.
- Add, remove or move racks, servers, VMs or panels. Don't recolour the VM blocks: their colours mean projects.
- Add window frames, title bars, traffic-light buttons, device or browser mockups, logos, watermarks or text.
- Add gradients, glows, lens flares, bloom, reflections, drop shadows, depth-of-field blur or glossy 3D effects.
- Add people, hands, desks, rooms or anything that isn't in the app.

## Output

- Overwrite each file in place: same name, 2400 x 1500 px, JPEG, quality about 82, under 600 KB.
- Before committing, compare each result with the original (`git diff` / `git show HEAD:<path>`). Zoom in on every
  text panel: if anything changed or got harder to read, restore that file with `git checkout -- <path>`.
- Commit only this folder, on a new branch `polish-screenshots`, push it and open a pull request titled
  "Polish website screenshots". Describe what you changed per image. Don't merge it.

## Fresh captures

If an image can't be fixed, recapture instead of repainting. In the app's code repo (DigitalTwin_cloudDataCenter),
build the Mac app, then:

    python3 tools/fake_openstack.py --hosts 30 &
    "CloudTwin.app/Contents/MacOS/Cloud Data Centre Twin" -shots /tmp/shots -screen-fullscreen 0 -screen-width 1600 -screen-height 1000

That writes 3200 x 2000 PNGs; scale them to 2400 x 1500 JPEGs.
