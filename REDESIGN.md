# Redesign: your cloud, rack by rack

## Concept

The page follows one VM, `research-ml-19` (8 vCPU), through the product. The first screen pulls its server out of Rack A, the next section migrates it to another host, and the demo below lets you move it, or any other VM, yourself. Every picture is a piece of hardware drawn the way the twin draws it: racks, sleds, LEDs and VM blocks. There are no illustrations of people, clouds or dashboards. The two-line Mirrored Rack wordmark, Archivo, IBM Plex Mono and one Electric Teal accent carry the brand. Everything else is tinted graphite.

## Motion vocabulary

| Motion | Where | How |
|---|---|---|
| Sled on rails | Hero server tray, rack demo moves | The tray slides out along the rack's axis and settles: 0.74-0.8 s on `cubic-bezier(.22,1,.36,1)`, no overshoot. The Open/Close control runs the same rail. |
| Status LED | Hero lamps, server bezels in the demo | Blinks on a 3.2 s cycle with staggered offsets, like real activity lights. It runs only while on screen and with the tab visible. |
| Migration | Follow a VM | The route draws once as it enters view. Then the VM block leaves the source tray, crosses the route and docks in the destination tray in 0.8 s, rests 1.6 s, and comes back. It loops while the diagram is on screen, with no button. |
| Power falls | Rack demo meter | When a plan is applied, moves run one by one, then servers go dark in turn while the watt readout counts down to the model's figure. |
| Settle | Section arrival | Sections rise a few pixels and fade in once (0.52 s). The connection steps tick through in order as their panel arrives. |

Only `transform`, `opacity`, `clip-path` and SVG strokes animate. Nothing hijacks scrolling. With reduced motion every piece shows its end state: the tray open, the route drawn, the VM held between the hosts, the steps done and the readout final.

## Storyboard

1. **Header.** Wordmark, four section links and GitHub, an outlined "Open twin" action. A menu button under 960 px.
2. **Hero (Option A).** "Your cloud, rack by rack." with two actions: open the twin, or try the rack. Rack A on the right is a registered two-layer render. Server compute4 slides out on load, a callout names `research-ml-19`, and the LEDs blink. A rail below links down to the migration ("Follow this VM") and labels Rack A, compute4 and its 3 VMs.
3. **Follow a VM across hosts (Option B).** A centred schematic: two axonometric racks, the route between them and the teal VM block. The VM travels from compute4 to compute2 and back on a loop, updating the host labels and arrows. This explains a live migration and calls no API.
4. **Try the rack.** Six hosts and 21 VMs (84 vCPU) from the twin's demo. Drag a VM, or select it with the keyboard and choose a host. Capacity is checked, every move asks for confirmation, and Reset starts over. Plan consolidation packs the VMs, switches off the hosts it empties and prices it with the twin's fitted model: 93 W per active host plus 5.9 W per vCPU. The sample run makes 8 moves and switches off 3 hosts, taking 1,054 W to 775 W.
5. **How it connects.** The openrc or application credential path, and a replay of the real loading steps from Keystone to the 3D scene.
6. **Inside the twin.** Four real captures from the app, chosen from a list, plus the technical specifications.
7. **Research.** The 2021 paper and the source.
8. **Final call to action and footer.** Open the twin or use the demo settings, with the local setup commands.

The connect page uses the same render beside the production form. The form, the Unity bridge and the error handling are unchanged.
