# OfficeSpace · Shoreline Village

Twenty Wildlings live on the shoreline, ten each for Codex and Claude. Codex characters have rounded silhouettes and Claude characters have softly tapered ones. Each team includes leaves, flowers, ice spirits, bears and trees.

**Updating an installed copy** — Reload OfficeSpace in `chrome://extensions` and open a new tab. The extension uses the same local companion and extension ID.

**First install** — Extract the ZIP, enable Developer mode in `chrome://extensions`, choose **Load unpacked** and select the folder containing **manifest.json**. You can also load just the **extension** subfolder. Load only one copy. On macOS, double-click **Install Companion.command** to enable live activity. See the [companion guide](native/README.md) for setup and privacy details.

## Local previews

Run `node scripts/preview.mjs` and `node scripts/wild-gallery.mjs` with Node.js 22+ to create the offline demos in `preview/`. Run `node scripts/village-poster.mjs` with `@napi-rs/canvas` installed to add the village screenshots. Git ignores this folder.

Run `python3 scripts/package.py` to build `preview/OfficeSpace.zip`. The archive includes the game and source files plus any of the generated demos and village screenshots present at packaging time.

## Meet the Wildlings

- Open **preview/Wildlings.html** to choose any resident and watch all 24 animations, including swimming and treading water, plus the desk and rear walking views side by side. The fruit animation cycles through apples, pears and peaches.
- Open **preview/OfficeSpace Preview.html** in a browser to try sample shifts. Choose **••• → Live sync → Busy** for 25 jobs, then **Rest** to see everyone celebrate and the five visitors leave. **Work** has four jobs per team. The preview runs offline.
- In a new tab, click a character to see its name, current animation and time on task. Click **Codex** or **Claude** to find a team member, starting with active workers. Use the arrows beside the portrait to cycle through the team. A ring marks the selected character. Press **Escape** to close.

The counts show active local agents, including those on their way to work. When a job starts, a Wildling heads for a desk at the café or library, a sofa in the villa office, a beach chair or a patch of open sand. Laptops open on arrival. Workers on open sand alternate between sitting and lying on their bellies. Workers in beach chairs keep the laptop on their lap. Coding and testing use the typing animations. Reading, thinking and approval waits use the thinking poses. Generic work alternates between the two. Residents celebrate completed jobs, then return to fishing, exercise, naps, reading, daydreaming, snacks or lounging. When a team needs more than ten workers, visitors join from the northern trail and leave when their jobs end.

Residents set off on a three-minute schedule, leaving about two to three minutes at each stop. After returning from work or a fruit trip, they get at least two minutes to settle. New assignments take priority. A seated Wildling gets up and runs to a reserved chair or sofa indoors, or to a work spot on one of the beaches. Rain can send everyone to shelter, and clicking a ripe fruit can call someone over.

Naps happen indoors, on the central sand, on a beach bed or under the tree beside the library. At night, off-duty residents usually trade a swim for a nap on their own patch of sand. They also tend to sleep or read instead of stretching or doing jumping jacks. With automatic lighting, they choose whether to swim before setting out and how to rest when they arrive. Dawn and dusk leave ongoing activities undisturbed. Choose **Day** or **Night** to try either routine.

The Chrome background worker shares time-stamped routes and assignments between tabs. Each tab draws from the same clock, so opening another tab or refreshing continues a walk or celebration in progress. The companion estimates activity from local records. Cloud-only chats can be missing. A dash in the counts means the connection is pending or offline. **Settings → Live sync** shows the connection status and a **Reconnect** button when offline. A short interruption keeps workers in place. After nine seconds offline they head back to rest without celebrating.

## Explore the village

In dry weather, idle Wildlings follow unmarked paths through the grass and along the sand to 60 resting spots and 10 beach seats. Watch them wind around the rocks behind Honey Cottage, visit the two terraces above the shrine, or explore the southern cove and the woods beyond the café. Click a resting Wildling to see the area's name.

West of the Forest Library, Wildlings take shortcuts under the apple trees and through the shrubs. On the way to the café, watch them pass behind the lantern by the orchard. The leaves hide them deep under the canopy, and the shade moves across their faces and feet as they step back into sunlight.

Open **••• → Explore the village** to jump to a destination. The original central clearing and blue shrine are still open. Choose **Shoreline** to return there.

- **Seaside Café** sits at the northeast fork. Look for the coffee cup on its red roof. Wildlings chat over coffee on the terrace and share snacks inside.
- **Forest Library** is tucked into the northwest woods. Readers settle in the green armchairs by the fire.
- **Fishing Shack** overlooks the western beach. Residents sort tackle, fish from the pier and sit with their feet dangling over the water.
- **Poppy Cottage** and **Honey Cottage** sit on the two western terraces. Watch for naps under blankets and visits on the porches.
- **Hot Springs** lie down the trail from the café. Look for steam and ripples at the bamboo spout.
- **Central beach** and **Cove beach** take you to the striped parasols. Pairs of Wildlings share coffee and snacks between shifts. Look for loungers along the water and on the far side of the cove.

Roofs fade as Wildlings approach the door and return when the last one leaves. Click an empty house to peek inside or an occupied room to see its roof. Click again, press **Esc** or wait for the next arrival or departure to restore the automatic view. Click a Wildling to see its activity and location.

Try **Night** to see glowing skylights, flickering fireplaces and lanterns along the trails. Choose **Rain** to watch residents head indoors, including workers carrying on with their jobs. Allow about a minute for the longest trips. All 20 residents and up to four extra visitors per team have shelter. Additional visitors use the bay until an indoor seat opens up. Workers already inside finish there after the rain clears.

## Explore Forest Villa

Follow the road north from the central beach to the cedar wall with chevron panels. Walk straight between the two herons and follow the pale flagstones to the villa’s front steps. Look for the sleeping cat beside the gold sun on the ivy-covered roof. Wildlings pass through the **Marble lobby** to reach the courtyard deck. Cherry petals drift over the koi pond beside the little bronze heron.

Open **••• → Explore Forest Villa**. Choose **Garden gate** for the approach, **Forest Villa** to center the pond and blue slate roofs, or **All rooms** to see the whole floor plan. Each of the seven rooms has its own shortcut. Click several roofs to see adjoining rooms together. Press **Esc** to restore automatic roofs.

Both northern roof sections lift together over **Kitchen & dining**. Walk from the oak kitchen across the blue and ivory tiles to the **Study**, where two desks face a wall of books and sketches. The **Gym** and **Botanical garden** open onto the courtyard deck. Look for the hammock by the flower stands at night.

The **Marble lobby** connects the **Living room** to the **Main office**. West of the blue runner, a fire burns beside the piano. To the east, two Wildlings can work on the sofa between desk shifts.

From the west woods, follow the broad dirt road through the gate. The flagstones curve toward the gold sun on the **West ramp** beside the gym. Take the stepping stones past the birdbath to walk through the trees to the kitchen steps.

Try **Day** and **Clear** together to see sunlight across the desks and the indoor garden. Switch to **Rain** to watch the courtyard and decks stay wet while the rooms remain dry.

### Walk the gardens

Open **••• → Explore Forest Villa** and choose any of the six garden shortcuts. A single flagstone walk curves between the outdoor kitchen and the pavilion. The stone widens into a terrace at each end and leaves room for a picnic on the lawn by the gate.

- **Cedar bath** sits among ferns and bamboo above the west ramp. Watch steam rise over the water, then look for the birds at the foot of the path.
- **Hammock grove** has a sleeping tabby and a book in the grass. Look for apples growing between the hammock and the outdoor kitchen.
- **Supper terrace** seats friends under grapevines and string lights. Watch for smoke from the pizza oven and for four Wildlings sharing a meal.
- **Kitchen garden** follows the north walk past pear trees, strawberries and herbs. Look for the workbench, green boots and wheelbarrow.
- **Forest garden** fills the east side of the villa. Just beyond the pavilion, follow the stepping stones past the peach tree swing and easel to a bench under the trees. Look for the birdhouses among the tulips, irises and daffodils.
- **Reading pavilion** shelters readers, sleepers and laptop workers in the rain. Choose **Night** and **Clear** to bring out the telescope and fireflies.

The village poster script saves daytime and night views of the villa in `preview/`, along with close-ups of the west road, forest garden and flower border in the rain. The [garden artwork notes](paintings/Villa-Gardens.md) include source paintings and rebuild instructions.

## Explore the shoreline

The shoreline starts at 70% scale. Pinch on a trackpad or touchscreen to zoom between 49% and 84%. The map scales up as needed to fill the window, including when you resize it or press **⌘0** to restore the default zoom. New tabs remember your view. Use two-finger scrolling, dragging or the arrow keys to pan. **Home** returns to the original shoreline clearing at the current zoom.

Gusts pass through the trees from west to east. Every so often a leaf drifts to the ground, flashing yellow and green, green and orange, or brown and beige as it turns. Along the shore, each cove has its own rhythm. Foam runs up the sand and recedes more slowly, with glints that soften under clouds and rain.

### Swimming

Choose **••• → Explore the village → Fishing Shack** to visit the southwest dock (`preview/Fishing Dock.jpg`). A rowboat rocks on its mooring beside the pier. Butterflies visit the shore on dry days.

Choose **Cove lake** in the same menu to see three ducklings following their parent through the southeast shallows. On each 48-second lap, the family has a 4% chance to waddle out among the daisies and back. The poster script captures both routes in `preview/Cove Lake.jpg` and `preview/Duck Walk.jpg`.

Wildlings swim near the Fishing Shack, off the central beach and in the lake at the lower right. They wade in, swim between two random points three to five times, tread water for a few seconds and pick a new pair of points. When work starts or rain sends them indoors, they swim back to shore before running to their destination.

### Picking fruit

Look for red apples, golden pears and pink peaches on 33 trees, including three at Forest Villa. Small shrubs and tiny trees hold one fruit. Larger crowns hold two, three, four or five, for a total of 91 when every branch is full.

In dry weather, idle Wildlings take turns foraging while the map is open. **Click a ripe fruit** to call the nearest free Wildling and see a close-up in the portrait. They pick just that fruit and eat it in three bites. If rain or a new job interrupts the trip before the catch, the fruit stays on the tree.

Only one Wildling picks at a time. Visits slow down as fruit gets scarce, and both automatic visits and clicks leave at least 31 ripe fruits on the map. Each picked branch rests independently for a full 24 hours, then has a 25% chance to bud each hour, with a guaranteed bud by hour 48. The fruit grows from green to ripe over another 6–9 hours. Growth continues with the browser closed. Extension tabs share one harvest history, and the offline preview saves its own.

The landscape opens without a grid. With the page focused, press **G** to compare it with the grid, then **G** again to hide it. This only affects the current tab until you reload.

Open **Settings** with the three dots in the top right to choose **Lighting** (Auto, Day, Twilight, Night) and **Weather** (Auto, Clear, Cloudy, Rain). Both default to Auto. You can change either independently. Your choices stay in sync across extension tabs and survive reloads.

Automatic lighting follows the computer's local clock. Dawn runs from 5:15 to 7:45 AM and dusk from 5:45 to 8:15 PM. The light passes through **Twilight** at 6:30 AM and 7 PM. Choose **Twilight** with **Clear** weather to keep the soft, dim light of the previous Cloudy setting. At night, blue moonlight crosses the beach. Green, turquoise, violet and soft rose beams filter through the trees, and the water reflects the colors above each bay.

**Cloudy** brings soft, drifting fog. Wisps of varying thickness pass over the trees and water, picking up a cool blue tint in the moonlight.

Automatic weather picks clear skies (60%), cloud cover (25%) or rain (15%) every 20 minutes. Conditions can continue across several periods. Changes take up to 90 seconds, with clouds arriving before rain and lingering after it stops. The clock determines the same weather for all tabs, even after a refresh. Everything runs offline without location access.

**preview/Village.jpg** shows the completed village with roofs on. **preview/Village at Night.jpg** shows occupied rooms during a shower. Rebuild both with `node scripts/village-poster.mjs` and `@napi-rs/canvas`. See the [village](paintings/Village.md), [mansion](paintings/Manor.md) and [beach](paintings/Cove.md) artwork notes for sprite sources and prompts.

### How a new tab opens quickly

A new tab starts with a picture of your last view, then switches to the live scene as soon as the artwork is ready. The picture appears when the settings and light still match and it covers the window. Otherwise you see a plain background for a moment. The tab takes the picture while the camera is still and keeps it in the extension's local storage. It shows the scenery and Wildlings, never project names.

The land is stored as 12 tiles that decode in parallel. **extension/shore-land.js** lists the tiles and **extension/shore-art.js** loads all the artwork. **extension/first-view.js** shows the picture before the first paint and **extension/shore-snapshot.js** takes it.

**Shoreline.png** is the terrain before the interactive village layers. The animated layers and their coordinates live in **extension/shore/**. Run `node scripts/shore-map.mjs`, `node scripts/shore-sprites.mjs` and `node scripts/mansion.mjs` in order with `@napi-rs/canvas` installed and `cwebp` on your PATH to rebuild them. To refresh only the previews and ZIP, run `node scripts/preview.mjs`, `node scripts/wild-gallery.mjs` and `python3 scripts/package.py`.

## Previous scene · Rain Garden

The following notes describe the previous release, available in **preview/Rain Garden Preview.html**.

A local Chrome New Tab office for Codex and Claude Code on macOS. Twenty residents share a garden studio, two studies, a glasshouse and the surrounding woods. The painted world measures 7,680 × 6,240 pixels. You can move freely in every direction.

## Try it

Open **preview/Rain Garden Preview.html** in a modern browser. The preview uses sample jobs. Click **Demo** to put everyone on break, try a normal shift or bring in 25 working agents. Try the busy shift from **Settings → Go to → Welcome hall** to see the guests arrive. The Chrome extension uses your local agent activity.

## Update an installed copy

If you already load this folder, click **Reload** on the OfficeSpace card in `chrome://extensions` and open a fresh tab. The first visit opens at the studio. On an upgrade from 4.0, the camera follows your previous room to its new location. Active workers keep their assignments and start at their new desks. Subsequent tabs and refreshes restore the last saved view. This release uses the same extension ID and companion.

## Install for the first time

1. Extract the ZIP into a permanent folder. For live sync, double-click **Install Companion.command** on your Mac or run `python3 native/setup.py` in the extracted folder with Python 3.9 or newer. The default setup leaves Claude and Codex settings alone.
2. Open `chrome://extensions` in Google Chrome. Turn on **Developer mode**, select **Load unpacked**, and select the extracted folder containing **manifest.json**. You may also load the smaller **extension** subfolder. Load only one copy.
3. Open a new tab. If Chrome asks, choose to keep OfficeSpace. Look for **Live** in the bottom bar. If you installed the companion afterward, choose **Set up → Reconnect**.

## Explore

| Control | Action |
| --- | --- |
| Two-finger trackpad scroll | Pan left, right, up, down or diagonally |
| Drag, arrow keys or WASD | Move through the grounds |
| Shift with a movement key | Move faster |
| Home or Settings → Center studio | Return to the lily pond |
| Settings → Go to | Jump to any of 16 places |
| Settings → Lighting | Use local time, daylight or night |
| Settings → Garden rain | Toggle a shower in the open air |
| Codex or Claude → worker | Find someone and inspect their activity |
| Escape | Close the panel |

Click the scene first if Chrome's address bar has keyboard focus. The camera stays at 100% zoom across window sizes. A larger window reveals more ground. Each tab has its own view, while assignments, movements and settings stay synchronized. The camera saves its position when you finish panning or leave the tab.

The status bar, settings gear, panels and worker labels follow the office lighting. **Local time** warms the colors at dawn and dusk and switches to dark surfaces at twilight. **Day** and **Night** keep the controls in the chosen light. Rain adds a cooler tint in either mode.

Follow the studio path north through the glasshouse to a forest spring. Walk straight through the studio’s west door into the library or its east door into the design office. The dormitories are a short walk north of the work areas. To the south, the sunroom links the café and welcome hall. The fitness pavilion and rowboat cove are nearby. Explore the outer trails to find a camper, stone arch, kitchen garden and wisteria gazebo.

Ten residents per team have individual beds, desks, faces and routines. Between jobs they nap, read, exercise or visit friends. Extra agents arrive through the welcome hall, use spare seats or bring a folding desk and leave after finishing their assignments. The counts update when work starts or ends, including while workers are walking. On very large shifts people can overlap. The roster still lists everyone.

## Live sync and privacy

The local companion estimates work from recent Codex and Claude Code activity records. It checks roughly once a second and sends changes to Chrome as an opaque ID, team, status, project folder name and start time. Prompts, commands and code stay out of Chrome. OfficeSpace requests no website permissions. **Hide project names** affects the display in every office tab.

Cloud-only sessions and jobs without local records are invisible. Delays or missing events can affect counts. See the [companion guide](native/README.md) for diagnostics, optional lifecycle hooks and data handling. To uninstall, run `python3 native/setup.py --uninstall` and remove OfficeSpace in `chrome://extensions`.

## Development

The extension ships ready to load. The source paintings live in `paintings/`. The map builder joins them with paths and exports 25 detail tiles plus two overview images. The forest tiles have two source pixels per world unit on each axis, mixed tiles have 1.5 and the starting studio keeps its original 1× painting. The visible area renders at up to two device pixels per CSS pixel, with a 10-megapixel budget for extra detail plus a small margin for panning.

Each tab keeps nearby paintings and preloads tiles in the direction of travel. The camera moves the cached 400-unit sections and transparent animation layers together at display refresh. Lighting is baked into each section when its artwork or the light changes. Rain and visible walks target 30 frames per second. Resting characters and water target 12. During a pan, water updates at 8 frames per second and droplets use simpler strokes. The service worker stores time-stamped routes. Each tab samples those routes against the same clock.

Use Node.js 22+ with `@napi-rs/canvas` available to rebuild the artwork. Camera and station coordinates are in `extension/site.js` and `extension/paths.js`. Run the painting script after changes to room positions, paths or backgrounds. The poster script renders the same foreground and lighting as the extension with sample jobs.

```sh
node scripts/paint.mjs
node scripts/icons.mjs
node scripts/residents.mjs
node scripts/poster.mjs
node scripts/poster.mjs -2660,-2150 "Woodland.jpg" 0 5 0 0 27 980 590 2
node scripts/poster.mjs potager "Kitchen Garden.jpg" 0 5 0 0 27 1120 850 2
node scripts/poster.mjs sunroom "Sunroom.jpg" 0 2 0 0 25 960 560 2 196300
node scripts/poster.mjs studio "Work wings.jpg" 0 10 0 0 27 4320 1090
node scripts/poster.mjs park "Glasshouse.jpg" 0 1 0 0 27
node scripts/poster.mjs studio "Rain Garden Night.jpg" 1 5 0 1 27
node scripts/poster.mjs studio "Rain Garden World.jpg" 0 9 0 0 27 7680 6240
```

Rebuild the offline demo, refresh the root manifest and ZIP, and run the tests with the following commands.

```sh
node scripts/preview.mjs
node scripts/wild-gallery.mjs
python3 -B scripts/package.py
node --test tests/*.mjs
python3 -B -m unittest discover -s native -v
```
