# Buffet Bandit

A third-person arcade game in a 3D diner. Choose Bandit the raccoon, Sweaty Stan or Karen. Race the other diners to the chef’s gold plates, dodge the manager and eat until you burst into a shower of food and confetti.

## Play

Double-click [Buffet Bandit.html](play/Buffet%20Bandit.html) in a WebGL 2 browser. Everything is embedded, including the fonts and music. [Watch a three-star run](play/Three-star%20run.mp4) to see the controls in action.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Choose a character | Left and right arrows, A and D, or click the selector | Tap the arrows beside the name |
| Start | Enter or Play | Play |
| Move | WASD or arrow keys | Left stick |
| Turn | Q and E, or drag the view | Drag the view |
| Bite | Space or click the scene | Burger button |
| Drop a dessert layer | Space or click the scene | Drop button |
| Wash at the sink | Space or click the scene | Water drop button |
| Dash | Shift | Lightning button |
| Pause or resume | Esc or the pause button | Pause and Resume |

**M** toggles all sound. The music note toggles the score separately. Leaving the tab pauses a live round. The browser remembers your character, sound settings, best time and highest star count when storage is available.

## How to win

Reach 100% fullness to pop. At zero, you shrink away. A win earns one star. Earn a second for avoiding every catch and a third for tasting all six dishes in the same winning run. Gold stars on the map mark dishes you have tried.

- **Burgers, pizza, chicken and sushi** use a moving needle. Bite on green, aim for gold and avoid the purple skull. A spoiled bite costs 8% and interrupts your combo.
- **Cake and pancakes** need two layers. Drop each one when its arrow reaches the green zone. Overhang breaks off, so the faster second layer has a smaller target if you land off-center. Hit gold twice for a perfect bite. Every completed stack adds 2 extra fullness points before the handwashing multiplier. Missing breaks your combo but keeps the plate available. You can wait for another pass or run away and start over.
- **Combos** last six seconds between bites. Longer streaks and clearing the last plate give extra fullness.
- **The bathroom** is in the back-right corner, marked **2×** on the map. Stand by the sink and use the bite control once to wash. After 1.2 seconds of scrubbing, successful meals give double fullness for 12 seconds. The sink recharges 36 seconds after washing.
- **Freshness** runs out at different times. An amber clock gives four seconds of warning. Green food with a purple skull always makes you sick, even at dessert counters. Look for purple crosses on the map. The chef fetches fresh food from the kitchen and delivers it to spoiled and empty trays.
- **Gold plates** give an extra 6% on a successful bite before the handwashing multiplier. Look for the crown on the counter or a bright yellow tray on the map. The opening special alternates between chicken and pancakes on each retry. Every chef delivery includes one gold plate.
- **Two regulars** leave their booths to grab food and carry it back. Pink dots on the map show them moving. They go for the gold but leave the last portion of each dish for you. A bite or dessert stack in progress reserves that plate.
- **The manager** in the red jacket gives a warning before chasing. The chef keeps delivering food while the manager is busy. You slow down as you grow, but your dash stays fast. When the red lane appears, dash away or through the manager to stun him. Pressing dash without a direction during his windup aims at him automatically. Your dash recharges in 2.1 seconds.
- **Three strikes** end a round. Each catch costs 12% and breaks your combo. The manager throws you out on the third catch, even if you have fullness left.

## Develop

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` and open [the local game](http://127.0.0.1:5173/) or the URL printed by Vite.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check the game, tests and configuration with TypeScript. |
| `npm run build` | Generate the static web build and third-party notices in `dist/`. |
| `npm run preview` | Serve the web build locally. |
| `npm run portable` | Rebuild the single-file game in `play/` for offline use. |
| `npm test` | Build the game and run simulation and Playwright browser tests. |
| `npm run test:headed` | Run the same tests in a visible browser. |

The tests start their own preview on port 4197. Set `BUFFET_TEST_PORT` to use a different port. Tests use installed Chrome by default. In PowerShell, set `$env:BROWSER_CHANNEL = 'msedge'` to use installed Edge. Browser failures retain screenshots and traces in `test-results/`.

## Code

- `src/main.ts` connects browser input, animation frames, game events, sound and menus.
- `src/game/` runs gameplay at 120 fixed steps per second. The round and navigation logic can run without a renderer.
- `src/art/`, `src/actors/` and `src/food/` build and animate the Three.js scene, dishes, diners, camera and effects.
- `src/ui/` draws the logo, timing games, feedback and map.
- `src/sound/` uses Web Audio for the original adaptive score and effects.
- `scripts/portable.mjs` bundles the game into one file. The Three.js and font licenses are included in both builds.
