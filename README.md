# Bunny Blitz · Pay to Live

Sunny Shore is a 70 × 70 metre resort with a permanently sunny sky. HopCorp owns the hotel, the casino and every copy of you. The sun watches, the mascots have opinions, and even the EXIT doors lead back to work. The ads, news and pay slips are fictional adult satire.

## Explore Sunny Shore

Choose **Explore** from the main menu for a free walk without opponents, a timer, or changes to your records. Press P or use the pause button to return to the menu.

- Start on Sunset Walk. The two bunny cameras sell your face as you pass. A shot to a lens buys eight seconds of privacy.
- Shoot the front of a vending machine within ten metres. Breathe+ restores up to 35 HP for $49. Ammo Now refills both magazines for $19. Each machine works once per round. Full health prevents an oxygen purchase. The company store deducts these fictional charges from your pay slip. They have no effect on your score.
- Follow the new hires from the factory conveyor to the crane over Debt Pier. Visit the Lucky Carrot’s rigged rooftop slot machine, compare housing at the hotel and look for the credit blimp above the plaza.

## Pick a mode

- **Deathmatch** gives you 90 seconds to score as many KOs as possible against eight respawning mascots. You earn $10 per KO and pay $25 to respawn.
- **Wage Theft** gives you 90 seconds to steal three payroll cases. Follow the yellow route to the case, then the mint route to an EXIT. Any of the five exits works. Carrying money draws heavier fire. Dying returns the current case to its starting point. Each delivery earns $500, restores up to 25 HP and puts you back in the plaza. A and B alternate as the first target. The last case is upstairs at the hotel.
- **Last Stand** gives you one life and five waves of 3, 4, 5, 6 and 8 opponents. Clear a wave for 35 HP, full magazines and a three-second break. The timer counts up. Survive the board of directors to win.

Each mode has a separate local record. Wage Theft counts delivered cases. The other modes count KOs. A faster win breaks a tie. Settings and loop numbers also stay in the browser.

Look for **Resort news feed** in Settings to switch off the on-screen broadcasts. **Performance mode** reduces 3D resolution, lowers the radar refresh rate and hides birds and sea foam while keeping the controls and HUD at screen resolution. Both settings can be changed while paused.

## Weapons

- **Star-24** is a 24-round automatic rifle. Fire short bursts, use low walls for cover, and crouch to steady your aim.
- **Severance** is a heavy seven-shot pistol. It knocks out an opponent with one body shot within eight metres.
- One headshot or two body hits will do the job with either weapon at any range. Switching interrupts a reload and keeps each weapon’s ammo count.

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://127.0.0.1:8000/). Use a browser with WebGL 2. Serve the files over HTTP so the browser can load the JavaScript modules.

## Publish on GitHub Pages

The repository root is the finished site. Use `main` and `/ (root)` as the Pages source, then push the files to that branch. The intended URL for this repository is [zazixxs.github.io](https://zazixxs.github.io/). The site uses relative paths and includes the fonts, art, and renderer. It needs no build step, external API, or game server.

## Controls

| Action | Desktop |
| --- | --- |
| Move | W A S D |
| Look | Mouse or arrow keys |
| Fire | Hold left mouse button or F |
| Aim down sights | Hold right mouse button |
| Sprint | Shift |
| Jump | Space |
| Crouch | Hold C |
| Switch weapon | 1, 2, Q, or mouse wheel |
| Reload | R, or automatically at empty |
| Pause | Esc or P |

On touchscreens, move with the left stick and drag the arena to look around. Hold the crosshair button to fire and slide your finger to keep aiming. The smaller buttons jump, reload, and switch weapons. Landscape gives a wider view.

## Extend the game

| File | What to change |
| --- | --- |
| [src/modes.js](src/modes.js) | Match durations, wave sizes, delivery objectives and personal records |
| [src/match.js](src/match.js) | Combat, movement, bot behavior, wave progression and delivery rules |
| [src/news.js](src/news.js) | Resort broadcasts and end-of-round jokes |
| [src/map.js](src/map.js) | Cover, stairs, landing heights, spawn positions, sight lines, and bot paths |
| [src/arena.js](src/arena.js) | Buildings, flags, crates, lighting, and site markers |
| [src/art.js](src/art.js) | First-person weapons, geometry helpers, and lighting |
| [src/actors.js](src/actors.js) | Mascot faces, ear and tail motion, gait, and gestures |
| [src/simulation.js](src/simulation.js) | Daylight sky, smiling sun and exit tunnels |
| [src/commerce.js](src/commerce.js) | 3D shopfronts, moving machinery, tracking cameras, casino and blimp |
| [src/printwork.js](src/printwork.js) | Shared sign texture and electronic displays |
| [src/resort.js](src/resort.js) | Satirical billboards, the hotel, casino, and gold statue |
| [src/view.js](src/view.js) | Camera, aiming, recoil, speech bubbles, and confetti |
| [src/radar.js](src/radar.js) | Cached map, objective routes and enemy markers |
| [src/main.js](src/main.js) | Controls, menus, HUD, local settings, and frame timing |
| [src/sound.js](src/sound.js) | Weapon samples, positional audio, wall reflections, and volume mixing |

For a first map edit, move a crate in `src/map.js`. The collision tests, radar, and 3D view all use that same position. Keep the spawn points clear and leave a path through the map. Add extra spawn points before raising the bot count beyond the available starting positions.

Run `node --test` with a current Node.js installation to check spawn routes, stairs, cover, combat, weapon switching, exit loops, mascot behavior, all payroll routes, wave progression and personal records. The tests need no package installation.

## Credits

The project code uses the [MIT license](LICENSE). The title illustration was generated for Bunny Blitz. [Three.js r180](vendor/three-LICENSE.txt) and its RoundedBoxGeometry utility are bundled under MIT. [Lilita One](assets/lilita-LICENSE.txt) and [Nunito](assets/nunito-LICENSE.txt) use the SIL Open Font License.
