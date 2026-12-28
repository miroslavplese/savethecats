# Save The Cats

An unofficial, fan-made browser game built with **Phaser 3**, TypeScript and Vite. Original vector-style characters, cats and scenery are drawn in code. No band photographs or recordings are distributed.

[Play Save The Cats](https://miroslavplese.github.io/savethecats/)

## Play locally

Requires Node.js 22.12+ (or 20.19+) and npm.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. The game works with mouse, touch and keyboard. On phones in portrait, it fills the available viewport while keeping controls clear of the notch and home indicator. On desktop, the portrait playfield sits between a tribute panel and a short guide.

## How to play

Choose Ethan, Mason, Dylan or Cameron. Each level uses a fixed seed so its branches and cat locations are consistent across retries. Tap a glowing branch to climb up or back down; thick branches support everyone, while thinner branches depend on the climber's weight. A crack drops you at least three sturdy branches below your launch point when there are enough branches, or to the ground. Landing on a cat's branch rescues it automatically.

Weather and fans give a warning: hold **Grip** until the danger passes. The canopy sways more than the rooted base, and the tree settles gradually after each event. Miss the warning and you may fall to the ground; squirrels stun for three seconds instead. Ordinary falls don't undo rescues. Starting at level 3, some cats hide behind foliage. Listen for stereo meows and look for rustling leaves. Each rescue flashes "<name> saved!" over the tree.

Each level has a countdown; the last ten seconds flash red unless reduced motion is on. Each rescue is worth 250 points, and a level clear banks those points plus 10 per full second remaining. If time runs out, retry the current level from the ground with its cats reset and points from cleared levels intact. The best banked score is saved in the current browser.

Keyboard: Tab to branch/action buttons, Enter to activate, hold Space or Enter on Grip, and Escape to pause. Switching tabs or pausing stops the countdown.

| Member | Strength | Limitation |
| --- | --- | --- |
| Ethan | Fast, light climber | Fans shake the tree twice during a sufficiently long level |
| Mason | One song per level moves remaining cats two sturdy branches down | Song cannot be reused until the next level |
| Dylan | Electric riff repels squirrels; level 5 extends its duration and reduces cooldown | Level 3 rain disables electricity; level 5 explicitly overrides this |
| Cameron | Longer grip warning window | A hard fall has a chance to blur the scenery for seven seconds while he recovers his glasses |

The five levels introduce Hobbs (tabby), Calvin (tabby), Cassie (gray), Andie (calico), and Ed Sheeran (orange and white), one per level. Wind, rain, squirrels and a final thunderstorm add difficulty. All cats rescued completes the level immediately.

Sound effects and optional instrumental rock music can be toggled independently. Music defaults off. The game bundles licensed recordings and music; see the [audio credits](public/audio/credits.txt). There are visual alternatives to most audio cues, labeled HTML interaction targets over the canvas, and reduced-motion styling. The red sweater uses an original kitten emblem rather than licensed character artwork.

## Check and build

```powershell
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Unit tests cover seeded reachability, branch penalties, rescues, scoring, powers and inverse kinematics. Browser tests exercise mobile controls, the countdown, automatic rescues, all five levels, and high-score persistence.

`npm run build` creates a static `dist` directory. Serve it over HTTP(S); no backend, account, or Microsoft connection is needed. Vite uses relative production asset paths for deployment under a subdirectory.

Pushes to `main` run the unit tests and publish `dist` to GitHub Pages through GitHub Actions.