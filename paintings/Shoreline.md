# Shoreline artwork

The built-in image generation tool extended the supplied map in two passes. The first pass used the original upload. The second used the panorama and the original. The final surround is Coast.png. The central tile is the original upload, Original-shore.jpg. It retains the faint 72-pixel grid and the native artwork inside the joins. These source files stay separate from the rendered landscape.

## Horizontal extension

Use case: precise-object-edit and outpainting. Asset type: a large continuous, strictly overhead hand-inked terrain map for a nature simulation. Edit target: the supplied portrait artwork. Return ONE very wide landscape image at maximum available detail, approximately 16:9.
Expand the portrait substantially to the left and right and a little at the top and bottom. Position the ENTIRE original portrait dead center in the panorama, spanning the central 31% of the new width and 80% of its height (10% above and 10% below). Keep that entire center unchanged, including the exact arrangement, orientation, shape and relative sizes of the trees, ochre path, little blue stone shrine, the rocky edges of the plateaus, flowers, driftwood, sandy bay, the specific rocks, waves and the bright shallow turquoise water. The sole exceptions are to remove the white EPIK ENCOUNTER logo at upper left and the white PATREON mark at bottom right, invisibly filling them in with the local terrain. The expanded world must be seamless in all directions, no stretching or framing.
The new side zones are original natural extensions: take the grassy cliff shelves, pine-green canopy clusters with spiral center top views, gray stones, white and yellow flower speckles and the same nuanced shadows off to either side, interspersed with generous sunlit open meadows and natural curling dirt paths. Keep the shaded forest at upper left. Continue that same shoreline around a wide curving turquoise cove with broken white foam; continue the golden beach leftwards below the cliffs with sparkling lagoon spanning the bottom, and let the meadow slope down into a smaller sandy inlet on the far right. Extend the existing trail northward out the top edge. No new focal objects, no extra shrines. The drawing stays completely flat overhead with no perspective whatsoever, clean navy fine loose angular ink contours and rich cel watercolor brushwork, same soft sunshine and lime, pine, dusky blue and turquoise palette. Make the extensions match the original brush and scale exactly. Retain the existing extremely faint square grid, same weight and spacing all the way across. No interface, type, logo, labels, marks, borders, humans, characters, animals, buildings, props or boats anywhere.

## Vertical extension

Use case: outpainting. Edit target: image 1 the wide landscape. Reference: image 2 the portrait supplying extra terrain and scale/detail of the ink lines. 
OUTPAINT VERTICALLY. Return a single large 4:3 LANDSCAPE image, at maximum resolution, still noticeably wider than tall. Add substantial terrain ABOVE AND BELOW the first image so the entire existing panoramic map is the middle 68 percent of the height of your new image. DO NOT ZOOM IN. Full bleed, no blank space. Keep everything already shown in image one, including the entire left and right outer edges and tiny details of trees and rocks, same scale. It needs a generous new strip of deep shadowed forest and open sunny grassland above the existing image. Carry the ochre pathway all the way through the top edge. Below, continue the lagoon significantly farther south, gorgeous brighter turquoise water with very subtle caustics, and continue the grassy, rocky peninsula near bottom right and its beach. Leave extra clear sea BELOW the lowest center-left rock. Continue just the same natural terrain, no added focal objects or manmade features. Keep the exact same game map art style of both images, especially thin navy angular ink strokes, dainty pale flowers, leafy trees with a spiral in the crown, same lush grassy slopes, pale weathered boulders, gentle white foam, exact same palette and lighting. The very faint white square grid should remain extremely subtle and consistent. No redesign. No new shrines. Do not include the logos of the second image. No text, signatures, frames, symbols, brands, marks, border, watermark, creatures, people or UI.

## Higher-resolution coastline

The built-in image generator restored six individual pieces of Coast.png for the current map. Each row gives the source rectangle in pixels. Each PNG uses one scale factor for both axes in the map.

| File | Left | Top | Width | Height |
| --- | ---: | ---: | ---: | ---: |
| Shore-NW.png | 0 | 0 | 512 | 544 |
| Shore-NE.png | 936 | 0 | 512 | 544 |
| Shore-N.png | 424 | 0 | 600 | 220 |
| Shore-West.png | 0 | 510 | 576 | 576 |
| Shore-East.png | 872 | 510 | 576 | 576 |
| Shore-S.png | 431 | 896 | 584 | 190 |

### Shared generation prompt

Use case: precision high-resolution restoration of existing artwork. The sole input is the EDIT TARGET, one tile of a hand-painted overhead game map. Produce this identical tile as a much higher resolution, sharply inked final production master. Retain the exact framing, camera (straight down from the sky), proportions, and palette. No crop, no extending, no shift or zoom. Trace every contour in its existing position. Match the exact boundaries where every trail, rock, cliff and tree intersects the image edges, because those continue in adjacent map tiles. No landscape design changes whatsoever.
Bring the blurry small painting into sharp focus with real, fine brushwork. Keep its graphic two dimensional watercolour and cel-shadow style. Dark blue-black angular fine ink contours, a few short broken pen marks, clean light planes, distinct dark shadows to lower right. Give the grass tiny individual angular blades and tiny readable white flower petals in the same scattered clusters. Resolve the trees into naturally round, irregular scalloped treetops, inked leaf clumps, distinct sharp leaf tips and several nested leafy shapes radiating from the centre. Make the rocks very crisply edged with delicate broken cracks. Preserve scale, original forms, quantities, lighting and all the clear open grassy areas, avoiding busy noise. No new objects or details at the map scale. No grid, logos, lettering, characters, HUD, scenery in perspective, buildings, vignette, blur, colored fringes, photo realism or pixel art. Full bleed.

### Northwest

Nearly square portrait 16:17. Output at highest resolution (aim 1536x1632). This part of the map is a darker blue-green shadowed forest, like a clearing in deep shade. Preserve the deep cool blue atmosphere and keep the exact line dividing the sunlit meadow from the shadow. Preserve the entire winding trail precisely.

### Northeast

Nearly square portrait, exact 16:17 width:height. Output at highest resolution (aim 1536x1632). Preserve this forked path on the sunlit lime hillside, especially the big single tree at the top center and the cluster of two on the left of the fork. They are round crowns, varied but similarly sized. Preserve everything exactly at these positions.

### North

Wide landscape 30:11. Output at highest resolution (aim 2040 x 748). Keep the path running vertically, and the dark shadow on the far left. Same colours.

### West beach

Square 1:1 image, maximum detail (aim 1536x1536). Maintain all four corners perfectly aligned. Match exactly the original teal shallows with delicate painted caustics, simple broken ivory foam and the exact placement of the stones. Preserve every rock in and around the water in its original position. The sandy beach and cliffs are at the top with the rest of the square open sea. Keep the exact position of the whole shore.

### East inlet

Square 1:1 image, maximum detail (aim 1536x1536). Maintain all four corners perfectly aligned. Match exactly the original teal shallows with delicate painted caustics, simple broken ivory foam and the exact placement of the stones. Preserve every rock in and around the water in its original position. This is one small blue cove between two sandy beaches. Keep the distant lower left corner that shows a sliver of sea and a small rock in it.

### South

A very wide panoramic strip with aspect 584:190, the land in the upper-right corner. Full bleed. Resolve the thin broken edge of ivory foam, warm sand and light, very subtle translucent wavy caustic patterns across the teal lagoon. No extra foam, no extra stones, no added texture noise. The left two-thirds of this image are an empty lagoon with quiet open water. Match the outline of the shoreline precisely.

## Fine ink and wash

For the final six panel edits, the built-in image generator used the corresponding high-resolution tile from the previous pass as the first image, with Original-shore.jpg as the second. The edited panels are Shore-NW.png, Shore-N.png, Shore-NE.png, Shore-West.png, Shore-East.png and Shore-S.png. The map builder also takes small foliage samples from the original to retain the hand-drawn linework inside the animated crowns. It applies the grid once across the map and preserves the original center at full resolution.

### Shared prompt

Edit target = FIRST image. SECOND image is the ORIGINAL ART STYLE REFERENCE. Repaint image 1 as a missing continuation of the very same map as image 2, drawn by the same hand. Use the first image only as a tracing template for placement and silhouettes. Keep its whole frame, scale, top down camera, exact width:height ratio, edge intersections and every single tree, boulder, trail, cliff outline in position and exactly the same size. Deliver just this repainted tile. No borrowing layout from the second image.
Look closely at the line work and colors of image 2. Match its loose, angular expressive fine ballpoint pen style over translucent flat watercolor washes exactly. A very thin 0.5 to 1 px scratchy dark indigo pen, uneven pressure, quick sketchy double strokes, many little breaks and overshoots. Omit strokes on sunlit edges. Rocks have loose angular construction lines, muted pale sage surfaces and cool slate shadows. Broad irregular patches of olive apple-green grass with isolated tiny ink squiggles and dots and a few loose small white buttercups. TREES like image 2 are loosely sketched, broken spiky scribbled outside silhouettes, deep blue green shadow side with sparse hatch marks, flat wash of cooler forest green in middle and the tiny wandering spiral-star ink doodle at the center of the big crowns. Avoid all repeated scallop leaf patterns, stacked concentric leaves, perfect outlines, bold black cartoon outlines, flower-shaped trees, thick lines, lush rendering, saturated yellow-green neon colors, repeated tufts, gradients of individual rendered leaves, vector or sticker look. Keep negative space. Thin, lively, imperfect, high-resolution. No text, no logos, no grid (grid will be projected separately), no figures or new objects, no borders or padding. Full bleed.

### NW

Nearly square, 16:17 portrait. Forest trail in the deep cool blue-green shade opens into sunny meadow below. Keep the boundary of the cast shade exactly.

### N

Very wide horizontal 2.73:1 panorama. Upper edge of the forest and open path, deep cool shade over the forest on left, sunlit meadow on right. Keep this very wide aspect ratio and framing.

### NE

Nearly square, 16:17 portrait, the fork in the sunlit meadow with scattered trees. Retain the exact bends in the fork and the clusters of round trees.

### West

Square 1:1 output. Keep the exact shoreline, wave positions and arrangements of stones. Copy the watery feeling from reference 2. Thin broken ivory foam accents, quiet semitransparent muted jade shallows gently fading into soft turquoise, almost invisible watery ripples, warm subdued beige sand, no busy bright caustics.

### East

Square 1:1 output. Keep the exact winding pool, wave positions, rocks and shore contours. Copy the watery feeling from reference 2. Thin broken ivory foam accents, quiet semitransparent muted jade shallows gently fading into soft turquoise, almost invisible watery ripples, warm subdued beige sand, no busy bright caustics.

### S

Very wide 3:1 landscape panorama with a little sandy shore at right. Stay very wide. Keep the exact shoreline, foam positions and arrangements of stones. Thin broken ivory foam accents, quiet semitransparent muted jade shallows gently fading into soft turquoise, almost invisible watery ripples, warm subdued beige sand, no busy bright caustics.


## Trail connection and meadow details

The two source images for this pass came from the built-in image generator. The first used a grid-free view of the map at (1920, 216) and the supplied detail close-up. The second used that same close-up. The map builder composites only the trail and ledge repair from Shore-Pass.png. Outside this small area the original portrait is preserved. Shore-Details.png supplies 16 transparent sprites, and the grass also uses small pen-stroke samples from Original-shore.jpg. The added details are part of the ground layer, with no additional drawing at runtime.

### Shore-Pass.png

Precise localized inpainting for a top-down game map. First image is the edit target (1152×720, 8:5 aspect), second image is strictly a detail and brushwork style reference. Keep the full EXACT frame of the FIRST image. Output 8:5 landscape at high resolution. Keep all existing positions, colors, sizes, silhouettes, edges and open space pixel-aligned. Replace only the awkward dirt clearing in the middle and the minimal amount of grass necessary for one continuous trail.
FIX: The sand-colored east trail currently stops abruptly in the middle under a big gray rock. Reconnect it to the existing north-south trail on the left at a clear T-junction. Paint a single gently sinuous golden dirt footpath about the width of the original east trail (45 px at a 1152 px image width). The path enters unchanged from the RIGHT edge halfway down near y=490, curves left into the middle at x=790 y=365 then bends gently down through x=645 y=372 and passes in the narrow gap UNDER (south of) the middle green tree, just ABOVE the lower rock bluff at x=545 y=406; then through x=400 y=435 to join the left main trail at x=250 y=415. It can disappear partly under a shrub. Keep the big round tree at x=500 y=285 EXACTLY unchanged and exactly positioned. Fill the excess dead-end sandy patch above the path with olive grass, angular light stone chips, little yellow and white wildflowers, and rock shade under the big boulder. No bare path branch running into any rock. Join the broken gray rock ledge outlines just below the path in the middle into one smoothly continuous rocky shelf. No cliff across the trail. No new paths further up or down. Preserve all large objects, colors and lighting, especially along the four margins.
Match the fine, irregular, almost pencil-thin blue ink, soft translucent olive grass washes and tawny sand worn smooth underfoot in this illustration. Tiny scattered flat angular stone chips with occasional slashes of dark blue ink, some white blooms beside the path, faint scratchy pen strokes at grass edges, like image 2. No conspicuous new objects. No text, grid, labels, design marks, buildings or people. No arrows or dotted lines. One cohesive finished landscape.

### Shore-Details.png

Use this exact overhead terrain illustration as reference for a set of tiny matching decoration sprites. Output ONE SQUARE transparent PNG sprite atlas with exactly 16 separated sprites on strictly transparent alpha arranged in a perfectly regular 4 by 4 lattice, one centered subject per cell, no visible boxes or grid. The center positions horizontally and vertically are 12.5%, 37.5%, 62.5% and 87.5%. Occupy about 68% of each cell's width or height, leaving generous transparent space at each edge. NO cast ground blobs, no dirt or lawn patches, absolutely NO words, background, texture on transparent parts or shadows between the items. Everything viewed from straight overhead, flat. Match the handmade pen-and-wash quality and loose very thin uneven dark navy contours of the provided art. Simple angular outlined shapes, muted translucent colors with a few sharp accents. These are miniature landscape marks, NOT realistic or 3D game props. No heavy outline. 
First row: FOUR UNIQUE ISOLATED DEADFALLS like the two in the middle of the reference. A thin bent golden-brown split piece of driftwood with a jagged fork at one end, a crooked weathered gnarled root with 3 tapering prongs, a short broken angular brown fallen tree limb with one little branch, a very slender Y-shaped twig. Each horizontal or slightly diagonal, some gaps in the swift pen strokes and just one or two long blue-black sketch lines suggesting the grain, angular and graphic. No leaves on these.
Second row: FOUR different little forest floor plants like those in the picture with spiky green foliage. One loose deep green shrub sprig with orange tips, a small rosette of gold and green leaves, fern-like blue green leaves with two golden flowers in the middle, a little leafy bush with white buttercups. 
Third row: FOUR different loose handfuls of irregular flat rock chips as in the right and bottom of this picture. EACH a very sparse little scattering of 4 to 7 very flat cracked triangular and polygonal shards of varied sizes, with VERY THIN imperfect hand drawn dark blue pen lines, some left OPEN and some filled dusty light sage-gray or parchment, almost no shadows or shading. Empty space between individual little shards. NOT piles or boulders. 
Fourth row: FOUR distinct loose tiny decorative accents to put on grass. Scattered tiny four-petal cream wildflowers with yellow centres and little flecks of cream, a spray of very subtle short weedy fine olive curved grass pen strokes, another cluster of tiny white daisies and loose dots, one airy group of tiny short broken sketchy zig-zag green squiggles. NO ground, all floating on transparent alpha. Avoid icon-like detail or extra props. Exactly 4 rows of 4 small isolated cutouts.

## Northwest light and texture detail

The built-in image generator produced [Shore-Sunlight.png](Shore-Sunlight.png) from two grid-free renders of the previous landscape. The first shows the 1,920 × 1,280 northwest corner. The second shows the eastern grove in daylight. The edit spans the old join between the two paintings.

The map builder uses the daylight painting only within that corner. It restores pen details from the source crowns and traces the new joins through areas of similar color. It clears the source JPEG's grid before sampling any foliage. The final pass sharpens the paint and enriches midtone colors while retaining the original luminance. It runs before cutting out the 106 crowns, water and foam so all layers share the same treatment. The still and runtime textures retain their original dimensions. Pressing G in the page adds a temporary grid over the finished landscape.

### Shore-Sunlight.png prompt

Top-down game environment precise lighting edit. FIRST image (a 3:2 landscape 1920 by 1280) is the EDIT TARGET. SECOND image is only the color, shadow, and lighting reference from a neighboring map tile. Make one full-bleed high resolution edit of the FIRST image. Keep every single tree, detail, rock, shrub, cliff, trail bend, and the exact camera, proportions, and composition of the first image, all in the very same locations, the same silhouettes, sizes, original fine thin sketchy ink strokes ringing the irregular trees, and their small spiral doodles. Match its edges exactly. Do not zoom or reframe.
The only problem in image 1 is the vast uneven murky dark blue shadow blanket covering its upper left two thirds and two very dark unlit trees in the mid-right. Fix the lighting over that whole region so it belongs in the SAME sunny clear afternoon as image 2. REMOVE the blue cast and giant area shadow. The winding path is now continuously sandy ochre all the way through the woods. Mossy yellow-green grass between the trees catches the sun, with shadow pockets in the denser forest. Restore the same fresh green leafy treetops and pale sage-gray stone highlights as the trees and rock in image 2. A single sun high at upper left. Each individual tree and rock casts its own compact translucent cool forest-green or muted slate shadow to the lower right, closely following its leafy irregular silhouette, just like in image 2. Only short directional shadows, preserve contrast between tree shades. Keep some variation in dense canopy, daylight everywhere, no dark block, no large cloud shadow, no diagonal band from the center of the top edge, no dark hole in the right center. Keep the already sunlit far bottom and right edges unchanged. High clarity crisp fine irregular pen detail and expressive watercolor washes exactly like the source, absolutely no heavy black lines, no glow, no new objects or changed details. No text, no grid, no logos, no borders. Output aspect 3:2 landscape.
