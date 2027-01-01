# Cove beach artwork

## Shore-Beach.png

The built-in image generation tool used the bridge close-up as a style reference. The transparent source contains two canopies, a coffee table, two chairs and a sunbed. Run `node scripts/shore-map.mjs` and then `node scripts/shore-sprites.mjs`. The sprite build packs all six cutouts below Honey Cottage in `extension/shore/village-roofs.webp`. The beach renderer adds the poles and shadows. Keep the seat coordinates in `extension/beach.js` aligned with the paths and the sitting positions.

### Prompt

Make a professional six-sprite game asset atlas with a fully transparent background, in the SAME illustrated cozy seaside outdoor game as the provided reference. The screenshot is for the exact palette, drawing style and elevated view only. No scenery in the result. Landscape 3:2 canvas divided into 3 columns and 2 rows of imaginary equal square cells. Place a precisely centered isolated object with a separate alpha silhouette in each cell. No grid lines, no cast shadows outside the silhouettes, no ground plane, no backdrop, no lettering, NO people. Six separate large sprites with generous transparent margins. Each sprite fills about 78% of its own cell with the extremities fully visible.
Match the painting of the little wooden bridge and lamp posts. Charming original coastal beach club furniture, informal subtly crooked hand drawn dark blue ink outlines of varying weights, soft warm highlights from upper left, bold blocks of quiet flat two-tone cel shading, simple sunny muted pastels. Sturdy cut golden wooden frames with a few plank lines and tiny brass hinge rivets. Compact friendly shapes and very few details, readable even at 55 pixels. High overhead three-quarter view from above the FRONT of the furniture. Substantial top surfaces visible, very short foreshortened legs. 
TOP LEFT cell: a round open parasol CANOPY ONLY seen from directly overhead. Alternate tomato-red and warm ivory triangular fabric panels, a little round gold center finial, gently scalloped edge with short classic striped valance. Almost circular like a flower. Absolutely NO pole extending out, just the canopy.
TOP MIDDLE cell: a second round open parasol canopy of the same shape but alternating warm honey yellow and ivory panels with a narrow turquoise band at the very edge. Just canopy again.
TOP RIGHT cell: a small low ROUND wooden beach coffee table, high overhead view of honey oak slats forming the circular tabletop, short legs. Place one tiny blue cup with coffee, one cream cup on saucer and a small closed red book on the top. Clear simple shapes.
BOTTOM LEFT cell: a cozy upright wooden folding beach armchair, generous low wide seat, substantial armrests, teal green and ivory striped canvas back and cushion. Faces slightly to the viewer's RIGHT, open seat pointed to lower right, seen from high overhead. EMPTY.
BOTTOM MIDDLE cell: a matching upright folding beach armchair exactly like previous one, but sunset coral and white striped fabric, same angle also facing lower right. EMPTY.
BOTTOM RIGHT cell: one EMPTY sun lounger beach bed, low golden wooden frame with extended full-length pale aqua mattress, tiny cream pillow at its UPPER LEFT end, a folded red stripe beach towel across its LOWER RIGHT foot. Head area gently raised, body perfectly flat. Its length is diagonal from upper left head to lower right foot. No canopy or table with this bed.
Keep 6 objects only. Nothing touches any other sprite, absolutely no cut-off corners. All isolated on true transparency.

## Shore-Cove-Sand.png

The built-in image generation tool edited a 480 × 400 crop of the original Shoreline.png at (2880, 1880). The terrain build blends the new sand into the cove before the surf layers are separated. The removed boulder was at (629, 629) on the East plate.

### Prompt

Edit the supplied overhead 2D game terrain tile in place. Remove ONLY the large pale oval boulder with dark navy outline and its entire blue-gray cast shadow exactly at image center (50% across and 50% down). Continue the surrounding empty golden tan sand through this spot with matching subtle mottled brushwork and smooth shading. Maintain the natural band of slightly darker wet sand down toward the surf, with no trace of the object or shadow. Keep the nearby small pebbles to its left and right, the other boulder at left, the scalloped grass border, distant flowers, shoreline, exact white foam contours, turquoise water, lighting, colors and outer margins unchanged. Preserve this exact composition, scale, top-down perspective, 6:5 framing and hand-painted style. No new objects, no footprints, no text, no decorations, no crop. Return only the edited terrain tile.
