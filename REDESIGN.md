# Your cloud, inside out

## Concept

The opening screen follows `research-ml-19` (8 vCPU) from compute4 to compute2 in an exploded SVG rack. The separate consolidation preset shows what changes when the same workloads run on fewer hosts. Both use the initial inventory and leave the editable rack untouched. The Mirrored Rack logo, Archivo, IBM Plex Mono and electric teal on graphite carry through to the connection screen.

## Motion vocabulary

| Motion | Where | How |
|---|---|---|
| Sled on rails | Hero server tray | The tray slides out along the rack's axis. The selected VM travels separately. The Open/Close control runs the same rail. |
| Particles and layers | Hero | Three SVG paths scatter on entry. Browsers supporting view timelines separate the servers on scroll until a preset or the tray control is used. |
| Status LED | Server bezels in the demo | Staggered activity lights run only while on screen and with the tab visible. |
| Migration | Follow a VM | The route draws once as it enters view. Then the VM block leaves the source tray, crosses the route and docks in the destination tray in 0.8 s, rests 1.6 s, and comes back. It loops while the diagram is on screen, with no button. |
| Power falls | Rack demo meter | When a plan is applied, moves run one by one, then servers go dark in turn while the watt readout counts down to the model's figure. |
| Settle | Section arrival | Sections rise a few pixels and fade in once (0.52 s). The connection steps tick through in order as their panel arrives. |

Scrolling stays native. With reduced motion the rack, migration diagram, loading replay and power readout show their end states without animation.

## Storyboard

1. **Header.** Wordmark, four section links and GitHub, an outlined "Open twin" action. A menu button under 960 px.
2. **Hero.** "Move a VM" or "Consolidate" updates the illustration, active hosts and estimated power. Neither calls OpenStack.
3. **Try the rack.** Drag a VM, or select it with the keyboard and choose a host. Each migration checks capacity and asks for confirmation. The initial consolidation plan makes 8 moves and empties 3 hosts. The estimated draw for 84 vCPUs drops from 1,054 W to 775 W, assuming 93 W per active host plus 5.9 W per vCPU.
4. **How live migration works.** Expand the schematic to follow a VM between two racks.
5. **Inside the twin.** Four real captures from the app, chosen from a list, plus the technical specifications.
6. **Setup.** The openrc or application credential path, and a replay of the loading steps from Keystone to the 3D scene.
7. **Research.** The 2021 paper and the source.
8. **Final call to action and footer.** Open the twin or use the demo settings, with the local setup commands.

The connect page pairs a two-layer hardware render with the sign-in form. The demo shortcut fills the form without connecting automatically. The Unity bridge remains unchanged.
