# Forest Villa interiors

The seven rooms use the [Seaside Café and village interiors](Shore-village-rooms.png) as the reference for their pencil outlines, paper texture, color and shadows. The built-in imagegen tool produced a separate painting for each room. The [builder](../scripts/mansion.mjs) fits each painted back wall between the doorposts and adds the [timber rails and corner stones](Shore-Villa-Frame.png). It bakes the interiors at double map resolution in [mansion-rooms.webp](../extension/shore/mansion-rooms.webp).

| Position | Painting | Details |
| --- | --- | --- |
| Northwest and north | [Kitchen and dining room](Shore-Villa-Break-Pencil.png) | Oak boards meet blue and ivory tiles beside the eight-place oak table. One roof control lifts both sections. |
| Northeast | [Study](Shore-Villa-Office-Pencil.png) | Two desks, inward-facing bookcases and a stack of books on the coffee table by the reading chair |
| West | [Gym](Shore-Villa-Gym-Pencil.png) | Mirrors, squat rack, bench press, dumbbells along both side walls, a padded bench and weight plates along the bottom wall |
| East | [Botanical garden](Shore-Villa-Conservatory-Pencil.png) | Potted flowers, fruit baskets and a sleeping hammock |
| Southwest | [Living room](Shore-Villa-Living-Pencil.png) | Fireplace, lamp by the piano, gramophone and a wide floral rug between facing sofas |
| South | [Marble lobby](Shore-Villa-Lobby-Pencil.png) | Stone lions, textured teal runner, rose settee and peony table |
| Southeast | [Main office](Shore-Villa-Books-Pencil.png) | Four workstations, two sofa seats, a coffee table and an equipment shelf against the left wall |

[Room geometry](../extension/mansion.js) places the gym doorway beneath the oak floor and aligns the opposite courtyard and garden doors with the tiled aisle. The [visitor routes](../extension/mansion-paths.js) branch from the shared aisles to individual seats. The [lighting](../extension/mansion-scene.js) follows the painted sconces, lamp shades and living room firebox.

Run `node scripts/mansion.mjs --rooms-only` with `@napi-rs/canvas` available to refresh the room sheet. Then run `node scripts/preview.mjs` to update the offline preview.

## Storage and textile edits

The built-in imagegen tool made the four painting edits below. For the [living room](Shore-Villa-Living-Pencil.png), the room builder fits the rug separately from the doorway. It centers the floral stem between the two edges of the fringe and leaves the sofas in place.

### Plate storage

[Input](Shore-Villa-Gym-Pencil-v2.png) · [Final painting](Shore-Villa-Gym-Pencil.png)

```text
Make just ONE small local change in the bottom right of this exact square game illustration. In the bottom-right corner are two different kinds of weights. The tall rectangular dumbbell rack with many little hexagonal dumbbells on the very far RIGHT EDGE must stay exactly where it is, vertical and flush to the right edge. Do not move, redraw, shorten or rotate this dumbbell rack. The ONLY item to move is the separate smaller stand holding THREE stacks of large round black barbell weight plates, just to the left of that dumbbell rack. Rotate ONLY this plate stand a quarter turn on the floor and slide it DOWN flush against the BOTTOM EDGE so all three groups of round weight plates are now side by side in ONE HORIZONTAL ROW running left-to-right along the very bottom of the picture. Its lower rail touches the bottom margin, with no visible floor beneath it, fully visible and uncropped. Place this low horizontal strip of circular plates at approximately x=840–1096, y=1143–1249 of this 1254-square painting, to the lower left of the right-hand dumbbells. The two racks will form an L shape. Replace the vacated vertical strip with plain matching blue gym mat. Keep the lower central area clear to walk through. Keep everything else absolutely identical, preserving the dumbbell racks on both edges, workout bench, kettlebells, towel, mirrors, squat rack, bench press, shadows, pencil strokes, paper colors, overhead angle, scale and original exact 1254 by 1254 framing. No wall or border at the bottom, that edge is the interior boundary. No text or people.
```

### Woven runner

[Input](Shore-Villa-Lobby-Pencil-v2.png) · [Final painting](Shore-Villa-Lobby-Pencil.png)

```text
Precise object edit of the supplied full-bleed overhead game painting. Edit only the field inside the thin gold border of the dark teal rug. Completely erase all six leaf sprigs from the rug and replace them with a plain richly textured expanse of handwoven, heathered teal wool. Give this unpatterned field visible depth with an organic, irregular mixture of several shades of teal yarn. Softly layered, slightly lighter dusty teal areas brushed into the deep blue-teal midtone, darker petrol-teal near the inside edges, and delicate short broken pencil marks suggesting strands in the pile. Subtle but visible variation even when zoomed out. Keep its overall color the same deep muted teal. There must be no decorative motifs, symbols, diamonds, plants, medallions, stripes, blocks, or repeated marks inside the gold border. All visual interest comes from the texture and natural variations of the shading. Match the hand-drawn colored pencil and softly painted paper style of the source. Keep the existing gold double outline, gold corner details, cream fringes and outer edge of the rug exactly as drawn. Preserve all details outside the rug exactly as supplied including both lions and their pedestals, floor, inlays, sofa, plants, table, doorway, wall, lamps, paintings, light and shadow. Maintain identical framing, aspect ratio, scale and camera with all edges intact.
```

### Office storage

[Input](Shore-Villa-Books-Pencil-v1.png) · [Final painting](Shore-Villa-Books-Pencil.png)

```text
Edit one object in the attached near top-down hand-painted game interior. Change ONLY the wooden shelf and spare computer supplies at the extreme bottom LEFT. Leave the rest of this image absolutely identical. The bottom edge is a wall so the shelf currently faces the wrong way. Turn only this unit 90 degrees counterclockwise on the floor so its BACK is FLUSH AGAINST THE LEFT EDGE, its long side runs VERTICALLY up and down along the far left, and the open fronts of the shelves face RIGHT (east, toward the sofa). Its short, solid wood SIDE panel faces us at the bottom. This must be clearly a narrow long unit viewed from ABOVE along the left wall with a deep honey wood top surface. The footprint should fill only x=0 to 160, y=682 to 1035 within this 1484 × 1060 full-bleed painting. The top end must stay well below the entrance on the left, at least 64% down the picture. Show the printer from above sitting on top with the paper feed and output tray pointing toward the RIGHT. Keep a little plant on top at one end. Fewer spare items are visible. Hint at coiled cords, keyboards, a spare monitor and a PC on the RIGHT-hand long side under the top. It is OK to see very little spare equipment. Do not force the contents to be visible or show the broad face of a shelving unit towards the bottom. Show the solid narrow end panel facing down. Keep a newly clear band of bare wooden floor to the left of the sofa's blue rug. Physical rotation of the furniture WITHIN THE ROOM only, no camera rotation, no tilting the map, no isometric view, no new wall. Keep all four desks, monitors, lamps, sofa, rug, table and remaining furniture in EXACTLY the same locations. The picture is the complete unchanged game tile. Match the dark pencil edges, softly textured paper, hand-colored original palette and lighting. No text, borders, people, added objects, zoom, or cropping.
```

The next edit gives the doorpost more room.

```text
Keep this exact original hand-drawn game illustration unchanged except for ONE minor trim adjustment to the leftmost vertical equipment shelf only. The top few leaves of the plant on the printer shelf in the BOTTOM LEFT corner collide with a doorframe in-game. Move the TOP END of this low shelf with the plant downward a bit, opening up the floor aisle. Cut off just the TOP 15 percent of its length, moving the little plant with the top end. Leave everything else including the shelf orientation, its bottom end and the rest of the equipment exactly in place. The top of the little plant should line up with the top edge of the striped throw cushions on the sofa (y=665 on this 1060 pixel tall picture). Keep the plant small on the unit immediately above the printer. Keep shelf length vertical running along the extreme left edge with no gap and the blue monitor, keyboard and equipment still poking out on the right side, just as they are now. Keep the entire rest of the image EXACTLY UNCHANGED, including all four monitors and desks, sofa, plant in the other corner, wall opening and floor, all in the same positions. Preserve the paper grain and soft painted strokes and pencil lines. No new items, no crop, no zoom, no text. Identical full bleed 1484 by 1060 frame.
```

### Study shelves and table

[Input](Shore-Villa-Office-Pencil-v1.png) · [Final painting](Shore-Villa-Office-Pencil.png)

```text
Make a precise local edit to this FULL-BLEED overhead illustrated study for an existing game. Maintain the exact 1330 by 1182 image size, proportions and near overhead angle. Keep every element in place except for the two side bookcases and the addition of a tiny table as specified below. Preserve original pencil strokes, watercolor on warm paper, colors and shadows.

1. Turn the LOW bookcase in the lower LEFT corner sideways on the floor so it runs vertically up the left boundary. The open shelves face RIGHT toward the center of the room. Its long flat back is flush against the left image edge with NO gap. See mainly its narrow long wooden TOP surface from above with the tiny pot plant at one end and blue book at the other, and only slivers of book spines on the inward RIGHT edge. See a plain short wooden end at the very bottom. Aim for x=0–138, y=903–1160. Keep the left edge entirely clear at mid-height, above this bookcase. 
2. On the far RIGHT edge also turn the tall bookshelf to face INWARD to the LEFT. Its long back must touch the right edge of the image. Draw the long narrow uninterrupted honey oak top board seen from ABOVE along the extreme right edge. A thin column of short colored books, seen edge-on, sticks out just to the LEFT of this wood top. They are stacked vertically on the page like rungs. A solid short wood end panel faces down. Important: no grid of front-facing books like the current one. The bookshelf takes only x=1210–1330 along the right edge, and the lamp and green lounge chair stand in front just as now. Each bookcase mirrors the other in facing inward, and we need to see far more wooden top than books. The wall shelf with globe on the back wall stays untouched.
3. Add one VERY SMALL round honey oak coffee table with short legs immediately in front of the green lounge chair, just to its left along the lower-right edge of the rug. Table centered at x=827, y=1014, diameter just 168 pixels. Draw a neat stack of four little hardback novels in different colors on this round coffee table, one book offset on top. It should be within reach of the armchair with a small gap from the upholstery, keeping the bottom-center aisle entirely clear from x=460 to x=727. 
Keep the chair and all three lamps, desks, monitors, office chairs, center rug, rear wall and all other objects exactly in place, same size. No new objects beyond that one tiny book table, no added walls, no borders, text, people, camera rotation or cropping.
```

The next edit gives the doorpost more room.

```text
Single slight correction in the bottom left of this game tile only. Make the short bookcase along the far-left wall much SHORTER in length so that its top clears a passage. Move its top end and the little potted plant DOWN by the height of two books. Keep its bottom end and small blue book fixed at the bottom. The shelf still runs up and down the extreme left edge with its back touching the left image edge, visible wood top, and colored spines shown edge-on along its right side, same width as now, just cut back the top end to 81% of the image height. The plant should now sit at the LOWER LEFT CORNER about level with the BOTTOM EDGE OF THE RED RUG, just above the blue books. All the space at the very left edge, from the height of the desk down to the height of the lowest left cream leaf ornament on the rug, must be clear bare light oak floor. Keep the top leaf of the plant entirely below y=935 of the 1182 pixel tall canvas. The shelf is ONLY in the very bottom left corner and covers the bottom fifth of the left edge. Everything else stays EXACTLY the same. Both desks and monitors, all the lighting, the long bookcase on the right edge, the small round table with a stack of books, green armchair, the rug, all their scale and positions are fixed. Full-bleed 1330 x 1182 framing identical to input, hand-drawn colored pencil outlines and paper texture, no margins, text or borders.
```

## Furniture and carpet edits

The built-in imagegen tool edited each earlier painting. The builder fits the kitchen and dining floors separately at the brass strip to keep the left end of the table in place. The right end extends about one floor tile towards the through aisle. Both lobby doors line up with the clear space between the piano bench and the sofa.

### Living room

[Earlier painting](Shore-Villa-Living-Pencil-v1.png) · [Current painting](Shore-Villa-Living-Pencil.png)

```text
Make a very precise furniture edit on this exact full-bleed, overhead 2D game interior. Retain the composition and all of the artist's original hand-painted paper texture, slightly irregular dark pencil contours, warm colors, muted cast shadows and overhead camera. Output the same entire 1476 × 1065 landscape painting at the same scale, no border. Make ONLY these changes:

1. Relocate the standing lamp currently in the far bottom-right corner to the space by the bookshelf, immediately to the LEFT of the grand piano, a reading light by the books. Its base should be just below the bookshelf's far right end, level with the bottom of the piano bench. Keep the floor passage ACROSS THE MIDDLE of the room clear. Keep the other standing lamp at the left edge exactly where it is. Exactly two standing lamps total.
2. Slide the right-hand vertical green sofa WITH its little round tea table 150 pixels to the right into that vacated corner. The long upholstered back of that sofa must now touch the extreme right-hand image edge, fully flush with that right boundary, with no lamp, object, or floor space to its right. Do not crop the sofa. Preserve the height, size, two cushions, and orientation. The tea table with the two cups and teapot remains snugly IN FRONT of this sofa, on its left side, centered along its length.
3. Enlarge the existing red and gold floral floor rug substantially, especially horizontally. Make it a generous wide horizontal oval about 47 percent of the entire room width and 56 percent of room height, occupying the open floor area between the sofas. Keep the same medallion, wreath, fringe and colors. Its bottom edge should line up with the bottoms of the sofas, leaving a little strip of bare floor below. Keep a small clear space between rug and table.

Everything else must remain unchanged, especially the upper wall and its doorway, fireplace and firewood, bookcase, piano, piano bench and all left side furniture. Do not add doors, walls, characters, captions, borders, moldings or new objects. The floor runs uninterrupted right to the edges.
```

### Gym

[Earlier painting](Shore-Villa-Gym-Pencil-v1.png) · [After this edit](Shore-Villa-Gym-Pencil-v2.png)

```text
Precise object edit of the attached square gym game tile. Preserve this exact full-bleed illustration and its paper, pencil outlines, colors, shadows, dimensions, and top-down angle. Change only the equipment in the bottom third.

Rotate both lower dumbbell racks a quarter turn on the floor and slide them fully against the two side edges. Long narrow rack on the far LEFT, long narrow rack on the far RIGHT, mirror each other. The rows of weights must run VERTICALLY up and down the page parallel to the image sides. Draw the dumbbells in two long columns, with their little handles now horizontal. The outer frame of each rack sits right against the page edge with no gap, fully visible. Each one runs from 65% to 89% down the image and takes only the outermost 12% of the width. Put a new compact freestanding padded flat workout bench immediately to the right of the left rack, long direction also vertical. Slim brick red cushion like the one on the bench press above, two metal feet, centered at x=21%, y=77%. Keep the towel, bottle, kettlebells in the lower left corner under that rack. Move the weight plate storage to just inside the lower right rack, flush to it and also oriented vertically along the right wall.

Leave the large center of the floor completely clear for gameplay. Preserve the entire upper two thirds exactly as is with the mirrors, opening in the middle, squat rack, bench press, interlocking mat squares and broad empty horizontal aisle. No new walls or borders, no text, no people, no cropping, no angle changes. Keep the square format.
```

The second pass lowered the tops of the racks to leave the doorposts clear.

```text
Make the tiniest spacing adjustment to the lower third of this square full-bleed painted game sprite to clear the two doorways at the sides. Everything must be preserved exactly, including the drawing style, paper texture, full-bleed scale and colors and shadows. The two vertical dumbbell racks currently run TOO HIGH on the left and right edges. Move their TOP ends down a full row of rubber tiles. Both dumbbell racks must now start at 75% down the entire picture (at y=940 or lower on this 1254px tall image). The rubber floor should continue cleanly all the way to the left and right edge until then. Leave them vertical, flush against both far side boundaries, in the two bottom corners. Make racks slightly shorter, 4 or 5 pairs per rack. Keep the separate bench to the right of the left rack, and the plate stands to the left of the right rack. Shift the basket and kettlebells just right of this same bench on the bottom-left if necessary. Keep the entire middle section of the mat floor and the lower middle clear for walking. No changes at all to the upper 62% of the illustration, keep the mirrors and squat rack, press rack and center opening exactly the same. Same 1254 by 1254 frame and crop. No lettering, people, added walls or borders.
```

### Kitchen and dining room

[Earlier painting](Shore-Villa-Break-Pencil-v1.png) · [Current painting](Shore-Villa-Break-Pencil.png)

```text
Make a precise, local edit to this existing full-bleed 3:1 panoramic overhead game illustration. Keep every part of the room exactly the same except for the long feast table and its eight chairs. Extend the right end of that oak table by exactly ONE blue-and-cream checkerboard floor tile (about 66 pixels, 10 percent of the table width). The table’s LEFT edge stays fixed at x=734. The RIGHT edge should finish at x=1489, directly underneath the LEFT doorjamb above. The tabletop remains at y=288–482. Keep the open tiled passage under the doorway clear all the way to the bottom edge.

Redistribute exactly FOUR pairs of opposite chairs evenly along the longer table, four on each side and no end chairs. Preserve their size and height. Center the pairs at x=838, 1020, 1202, 1384 on the 2172-pixel canvas. Align one plate and green mug to each chair. Extend the blue checked runner. Evenly space the two little vases of white daisies, fruit bowl, central roast chicken platter and lattice pie along the full runner, with comfortable equal gaps. Keep all eight chairs above y=573, leaving two full unobstructed rows of tiles across the bottom for walking.

Preserve all other details exactly, including the oak kitchen, island, sunflowers, wall decor, doorway, tile grid, shadows, paper texture, muted gouache colors and hand-drawn pencil lines. Keep this same 2172 × 724 panoramic framing with all four edges unchanged. Do not crop, zoom, add new items, add walls or margins, or include any numbers or writing.
```

The second pass brought the ends back inside the tiled aisle.

```text
Make just ONE precise change to this panoramic kitchen illustration. Trim exactly one checkerboard square of width off EACH end of the dining table. End result should be 86 percent of its current overall length. Keep the tabletop centered where it is and keep its front and back edges at their existing heights. Its right edge must end directly below the LEFT jamb of the open doorway. This clears a straight two-checkerboard-square-wide passage all the way down from that doorway. Its left edge should be about one checkerboard tile to the right of the brass threshold between oak planks and blue tiles. Retain four chairs on each side, all eight the same size with the four pairs evenly spaced across the slightly shorter table. The white daisies, fruit, roast, pie, white daisies on the checked runner should have even spacing. No new chairs. Keep the full aisle below the chairs clear.

Leave ALL other objects, the entire kitchen, decorations, open doorway, floor checkerboard, wood, sunflowers and shadows unchanged. Preserve exact composition, full width and height, pencil lines, dry gouache, original palette. No crop, zoom, text or borders.
```

### Marble lobby

[Earlier painting](Shore-Villa-Lobby-Pencil-v1.png) · [After this edit](Shore-Villa-Lobby-Pencil-v2.png)

```text
Precise object edit. This is the full-bleed portrait painting of the mansion lobby in our overhead game. Preserve the supplied image exactly except for the pattern inside the central teal runner. Remove every gold and cream diamond of every size from the runner. Replace them with a very understated woven design inspired by the little laurel leaves on the plinths. Use airy, graceful pairs of curved leafy sprigs, quietly repeating down the runner, in soft, desaturated teal just a few shades lighter than the same deep teal ground. Only tone on tone leaves in the middle. Keep plenty of open, dark teal space. Keep the slender gold border and corner lines, connecting the lines across the former tiny diamonds at each end, and both tassel fringes. Retain the rug's exact shape, size and location. Leave the lions, marble including the green corner inlays, walls, doorway, lamps, paintings, greenery, table, sofa, shadows, and everything else exactly as in the supplied image. Match the slightly uneven pencil outlines, lightly textured paper and soft painted colors. Maintain the exact framing, scale and overhead angle with all edges intact. No lettering.
```

## Seven-room prompts

The first pass used this shared art direction followed by the individual brief. Subsequent edits used the preceding painting as the reference to open up the walkways.

```text
Illustrate ONE new full-bleed furnished room interior, a production-ready overhead game map tile. The supplied sheet shows only the ART STYLE and the close-to-top-down camera of the original artist. Paint a new single interior just like the interiors on that sheet. Match their hand, warmth, scale, restrained palette and strong simplicity extremely closely. Everything seen from nearly directly above except a short visible back wall along the very top. All straight front and back edges parallel to the picture edges. NO skew or perspective convergence.
Hand sharpened, slightly uneven scratchy dark navy graphite pencil contours of varying pressure, a few little doubled and broken strokes, simple chunky charming furniture. Flat scumbled dry gouache washes and colored pencil on lightly toothy paper, dusty natural midtones, slightly faded sage, tomato red, honey ochre, deep blue slate and chalk cream. Two or three stepped shades per object, sparse pencil hatching for wood grain, flat cool inky blue-gray cast shadows down and right like the café, generous daylight. It should look like a scanned painted paper illustration. No gloss, gradients, orange lighting, vignette, excessive shading, fuzzy filter, heavy texture, soft 3D or digital polish. Design for readability when small.
Critical game asset format: Crop exactly to INSIDE the room. One very shallow wood-paneled NORTH wall across top 15% for wall decorations. The rest is floor and objects extending FULL BLEED to the left right and bottom edges. The floor runs OFF the bottom of the image. DO NOT draw any surrounding wall frame, edge beams, posts, thresholds, structures or borders at left, bottom or right. I will add those later. No surrounding background, white margins, text, letters, numbers, people or pets, no split illustrations.
```

### Kitchen and dining room

```text
Extra wide panoramic 3:1 aspect ratio, 2688 x 896 landscape. A single uninterrupted long kitchen and dining hall. The left 39% is a busy cottage kitchen on light honey OAK PLANKS, the remaining 61% is a dining area on big powder-blue and ivory checkerboard tiles. A subtle straight brass strip joins the two floors. No dividing wall anywhere. IMPORTANT: one wide walk-through gap in the back wall at 70% of the image width, two-thirds from the LEFT. Clear tiled floor inside the opening continues out of the top. Never block this 10%-wide vertical aisle with furniture. 
LEFT: Along the upper-left wall a charming cream enamel range with copper pans hanging from hooks, big stone sink, jars, open shelves of bowls and crockery, bread, hanging herbs. Lower left short butcher's island with flour, a chopping board, carrot and bowl, and a basket of vegetables near left edge. Open oak floor around island, clear entrance from bottom at x=17%. RIGHT: Make the main feature a single long horizontal oak feast table for 8-10 with chairs, white china, sage cups, small terracotta vases of daisies, a roast and a pie, fruit, blue checked runner. Put the table entirely to the LEFT of the clear through aisle, across the middle of the image between x=31% and x=63%, positioned in the dining area, leave a continuous open strip of floor below the chairs to get around. Along the upper wall above table, delft plates, pitchers, bunches of lavender, wall clock. At far right a sideboard with teapot and cake, wooden china hutch loaded with pretty dishes, potted lemon tree. Leave clear exit on right edge halfway down. No other rooms or partitions.
```

#### Aisle adjustment

```text
Carefully preserve this exact full-bleed 3:1 extra-wide kitchen and dining room illustration including all the furniture, pencil contours, painted paper texture, camera and colors as is. Just give more space to walk below the furniture and add a little detail to the bottom right. Shift the kitchen island with the carrot and bowl and the basket of vegetables slightly up and make them ten percent smaller. Make the whole dining table and chairs slightly smaller and a little higher so that below the chairs is a continuous empty strip of floor across the bottom 20% of the image, TWO rows of tiles below the chairs. Keep the north passage through the wall directly between the lavender and the cake stand as is, with a clear straight path through to the bottom. Right edge halfway down stays clear for walking. Place a little oval braided faded madder and wheat rug, low side table with a big blue ceramic vase filled with yellow sunflowers and small basket of wine bottles tightly in the bottom right corner ONLY. Keep entire width and aspect ratio. Do not change the hand drawn character, composition, palette or any other details. No borders, people or words.
```

#### Oak floor adjustment

```text
Precise small correction of the kitchen FLOOR ONLY. Keep absolutely everything else exactly as illustrated, same wide 3:1 frame, same pencil lines, same color, same paper surface, every detail. On the LEFT the honey oak floor stops at a hard edge behind the last two rows of blue and ivory tiles at the very bottom of the picture. Replace ONLY the bottom-left patch of blue-and-cream tiles BELOW the kitchen island (leftmost 30 percent of image, bottom two tile rows) with the same wooden planks as the oak floor above it. Extend the thin vertical brass divider straight DOWN TO THE VERY BOTTOM at the same position. Oak flooring in the entire left 30% of the room goes to the bottom edge. Keep the right 70% floor entirely checkerboard, keep the clear two-row walkway below the chairs. No border on the floor. Keep the whole image and positions of the objects, do not crop.
```

### Study

```text
Nearly square image 1152 x 1024, intimate study for two on pale oak boards. No openings in the shallow north back wall. Place exactly TWO handsome wooden writing desks side by side along the top wall, each with a modern charcoal slim LCD monitor with a softly blue screen, keyboard, a little anglepoise desk lamp, books, stationery and a tucked-in blue upholstered swivel chair. Bulletin board with pinned sketches, trailing ivy, shelf of books and small globe above desks. Richly colored books in tall oak bookshelves along RIGHT edge and in bottom-left corner. Cozy deep moss green reading armchair facing inward at lower right with rust cushion and a tall pleated brass floor lamp. A handwoven muted madder red rug with fringed ends and small cream botanical diamond motifs in open middle. Keep the middle half of the LEFT edge and bottom center clear for walkways. Delightful and inviting, no one present.
```

### Gym

```text
Square 1:1 aspect ratio 1280 x 1280. A well equipped compact weight training gym, entirely on dark blue gray interlocking square rubber gym mat tiles with subdued speckles and fine seams. ONE walk-through gap interrupting the upper wall, centered at x=46% from left, 20% of image wide, bare mat continuing through the opening off the top. Upper wall on BOTH sides of this gap is entirely large rectangular gym MIRRORS with pale blue silver reflection and a few diagonal chalk-white reflective streaks in thin frames. Against the upper LEFT mirror a clearly readable full steel squat power rack with two tall uprights, safety bars and a horizontal barbell with round black weight plates on both ends. Against the upper RIGHT mirror a separate bench press station, red upholstered long narrow flat bench projecting down toward viewer, steel uprights, loaded barbell above it. Two neat tiered racks of dumbbells, spare barbell plates in orderly sizes, mint kettlebells and a towel with little water bottle along the lower left and lower right edges. A few small warm coral and sage accents, daylight and simple clear silhouettes. Wide open exercise floor down center from top gap to bottom, and across middle at 58% height for passages to left and right. No yoga rugs, wood floor, people or writing.
```

#### Aisle adjustment

```text
Keep this precise hand drawn gouache and pencil style and this square game asset exactly as it is, with just a furniture spacing change. Clear a wide horizontal walking aisle of empty rubber floor through the middle. Make both lower dumbbell racks and other weight storage a little smaller, closer to the bottom of the picture so all dumbbells are below the 65 percent mark, in the bottom third. Make the supported red bench press a bit shorter, squat rack a bit smaller too. Preserve two mirrors, the open passage right between them exactly where it is, the graphite line quality, the matte paper surface, and the detail of those black weight plates against the tiled rubber gym floor. Ensure nothing occupies the lane of uninterrupted rubber mat floor across the center of the image between 45 and 65 percent height. No borders, new doorways, people or text.
```

### Botanical garden

```text
Square 1:1 image 1280 x 1280. Sunlit indoor botanical garden room full of sumptuous flowers and a clearly usable empty hammock. Large pale warm stone greenhouse pavers with little mossy joints. A single central open walkway gap through the north wall, exactly centered at x=50%, spanning 19% of image width with bare floor through to top. On either side of that opening the low north wall has small panes of glass, hanging pots and lush trailing vines. Clusters of big distinct colorful flowers, lemon yellow lilies, coral hibiscus, rosy hydrangea, white daisies, wisteria among shades of green foliage, on weathered wooden plant stands and terracotta pots. Several distinct overflowing woven baskets of apples, oranges, grapes and pears. A few fallen petals, little brass watering can. A large focal EMPTY cream woven cloth hammock with a sunny yellow striped hem and one coral pillow, stretched vertically with gentle curve between two sturdy wooden posts along RIGHT third of the room. Seen clearly from above, bedding large enough to sleep one small character. Leave the long north-to-south aisle fully open down the center joining the top and bottom, plus clear bare floor exit halfway down LEFT edge, and a clear approach to the hammock. Keep dense plantings around corners, no humans or animals.
```

#### Aisle adjustment

```text
Small revision to the left edge of this game room ONLY. Preserve the exact square frame and full bleed, every color and the beautiful texture of the paper and wonderful hand drawn art style, the stone tile sizes, existing north wall opening, and hammock on the right. This needs a wider walkable entrance in the middle of the LEFT edge. Move the flowers in upper left up by removing the small table with the smaller hydrangea and daisies below the red flowers and replace that small table and 2 pots with more bare stone paving. Move that basket of apples slightly UP. Keep lots of flowers. The orange and pear baskets of fruit below should stay. Leave a continuous 23% of the image height strip of completely clear tiled floor around the middle of the left edge, between 41% and 64% of image height, for an aisle across to the center of the room. No other changes.
```

### Living room

```text
Landscape 1.42:1 aspect ratio 1536 x 1088. An intimate music salon with pale golden oak floor, a lit stone fireplace built INTO top wall on FAR LEFT with firewood basket, books, mantel clock and little framed landscape. Leave one open gap in the upper wall at x=34% from left, passage 15% of width with clear floor through to top. Along upper RIGHT wall put a low bookcase and antique walnut grand piano with open lid and visible keys and cushioned piano stool. On lower left and lower right, two inviting deep sage green tufted sofas with red and cream cushions facing each other across an oval woven faded rust red floral rug. A low round coffee table with teapot and two cups in front of the RIGHT sofa, immediately to its LEFT on rug, never behind any sofa. Floor lamps with softly yellow pleated shades, trailing plant, beautiful old fashioned horn gramophone on a little record cabinet in a corner. Important: a wide clear walkable strip straight from upper door to bottom at x=39%, and clear passage at middle of right edge. Keep large clear floor space in center. Charming lived-in comfort. No people.
```

#### Aisle adjustment

```text
Make a small layout change to give the living room a wide walkable side entrance between the piano and the sofa. Keep this exact pencil-and-gouache style, colors, details, texture and arrangement. Adjust the two green sofas and the teapot table so the sofas are a little shorter and LOWER in the image. Both their top ends should be at 58% of the image height, with open, bare wood floor above them and below the piano stool. Keep clear wooden floor at the right picture edge from 40% to 60% height. Keep the teapot table directly to the left of the right couch. Keep the piano, fireplace and doorway in their current exact positions. No additional objects, doors, borders, people or text. Full bleed exactly as here.
```

### Marble lobby

```text
Portrait 0.85:1 aspect ratio, 1088 x 1280. Completely new, elegant and simple grand entry lobby. Polished milky white marble floor with delicate gray veins and muted jade corner inlay. One wide central gap in the dark teal paneled north wall at the VERY top center x=50%, a passage 23% of image width, continuous marble floor through to top edge. On either side of that opening a pair of beautifully carved ivory marble statues of sitting lions on short square plinths, warm brass sconces, hanging fern and a framed miniature landscape. Centerpiece is a rich muted deep peacock-blue long woven runner rug down the center, delicate gold geometric border and ivory diamond medallions with narrow tassels, no sun emblem, no birds. At lower LEFT facing toward right is a small elegant dusty rose settee with gold feet and cream silk cushions. A low little round marble and brass coffee table with a single vase of pink peonies sits to its RIGHT directly IN FRONT of it. At bottom right, a large beautiful leafy palm in a blue and white ceramic urn. Keep decoration restrained. Keep a wide central lane of clear carpet from the north door to bottom edge, and completely clear horizontal crossing from left to right at half height. No benches blocking paths.
```

### Main office

```text
Landscape 1.43:1 aspect, 1536 x 1088. A larger cozy shared computer office on natural warm oak floor, clearly equipped for 4 or 5 people. ONE north wall passage at x=64% across from left spanning 15% of image width where bare floor continues right up to the top, a walkable aisle to the bottom at x=60%. Several wooden workstations sit against the upper wall either side of opening and one on the right. Each has a slim dark modern desktop monitor with a blue screen, keyboard and mouse, articulated brass or green desk lamp and swivel chair. Pinned sketches, cork board, shelf, pens, tidy trays, a vintage clock, climbing plant. At bottom left corner a conspicuous stash of unused equipment including two spare monitors leaning against the wall, coiled cables, computer towers, box of keyboards and a small printer on a shelf. Centered in the open area just left of aisle, a welcoming warm russet two-seat sofa with two cushions, facing toward bottom of image, and a low oval coffee table directly BELOW IN FRONT of sofa, with cups and magazine on top, both on a muted blue green woven rug. Clear floor exit halfway down left edge, and bottom at x=60%. A well-composed attractive lived-in studio, enough distinct individual objects, no people.
```

#### Aisle adjustment

```text
Preserve this specific beautiful main office, every one of its details, palette, wood tone, four workstations, identical soft pencil contours and hand-painted paper texture. Small layout fix for walkability in the game: make a continuous EMPTY horizontal aisle of OAK FLOOR BOARDS across the center from the left edge to the center-right vertical walkway. Position the entire group of the couch, rug and coffee table LOWER in the image so that the top edge of the sofa starts at 58% of the image height, reducing the scale of that group a little to make room. Tuck the swivel chairs slightly more under the desks if necessary. The upper three workstations should end by 40% height. Retain the great stash of equipment bottom left, but keep it in the bottom 40%. Remove the small tan rectangular doormat on left edge. Keep the top doorway absolutely open to the top crop as a gap about 14% of the image width at x=68%, floor continues through that gap. Don't add any walls, borders, people or text, same aspect ratio, same full bleed.
```

## Earlier eight-room paintings and prompts

These notes document the previous floor plan and the source of the reusable frames.

### Open passages and the west entrance

The built-in imagegen tool edited the five rooms with new side doors. The dormitory and office open onto the kitchen, with enough space to walk between the cabinets and breakfast tables. The gym has a door to the [stone ramp](Shore-Villa-Landing.png) and another to the garden. Both the gym and conservatory open onto short wooden steps. Their paths meet the walk beside the koi pond.

Each of the five edits used this shared prompt followed by the room-specific brief.

```text
Precise, surgical layout edit to this finished hand drawn game map. Keep the entire top wall, upright posts, shelves, fixtures, lighting, grain, hand-inked linework, daytime palette and all the decorations identical, do not add any walls, border, doors or framing. Make a clear horizontal walking lane of the existing floor surface across the MIDDLE of the room. This means a blank gap of floor between the upper and lower furniture, NOT a new path or different material. No markers, characters, shadows of people, or letters. Keep the continuous vertical walking lane down the center as well. Same exact aspect and framing.
```

#### [Shore-Villa-Dorm-Doors.png](Shore-Villa-Dorm-Doors.png)

Source [Shore-Villa-Dorm-Wall.png](Shore-Villa-Dorm-Wall.png)

```text
A horizontal walkway of bare floor must run from the center runner out to the RIGHT edge below the second bed. Keep the two beds side by side, same bedding, headboards and lamps as now but shorten their length slightly so the footboards stop at 50 percent of image height. Have the runner end below the footboards. Move the small extra mushroom ornament, vanity mirror and dresser DOWN so none of them intrudes on the cleared area under the right bed, fit them along the bottom edge of the picture. Leave the entire strip of floor to the RIGHT of the runner between 51 and 72 percent down the image completely bare, all the way out to the right edge of the picture. The gap of uninterrupted oak floor at right is essential. Keep the left trunk and slippers, and other details.
```

#### [Shore-Villa-Break-Doors.png](Shore-Villa-Break-Doors.png)

Source [Shore-Villa-Break-Wall.png](Shore-Villa-Break-Wall.png)

```text
The two breakfast tables must be moved DOWN towards the bottom, along with all four chairs, rugs and place settings. Maintain their size and arrangement but move them so the legs and straw rugs sit close to the bottom edge. Downsize and tuck the little plants into the corners beside them. The two tables and four chairs are still in the lower room. Leave all the tiles between 43% and 62% of image height clear across the entire room except the middle runner. No furniture, even flowers in this area. Keep the runner and extend it slightly if needed. Maintain EXACTLY the kitchen oven, sink, chimney, wall, counters, and upper open floor passage through wall in the center in their current positions. NO new walls. Wide format.
```

#### [Shore-Villa-Office-Doors.png](Shore-Villa-Office-Doors.png)

Source [Shore-Villa-Office-Wall.png](Shore-Villa-Office-Wall.png)

```text
ONLY MOVE THE SOFA ON THE LEFT. The LEFT teal couch must be BELOW the middle of the room. Place it in the BOTTOM LEFT corner, starting 63% down the image, with its legs near the bottom edge. Keep it a plush two-seat sofa with the same pillows. Move the globe and treasures from the bottom left to a new spot at middle RIGHT by the other sofa, or take them away if necessary. Keep the two laptops, entire workdesk area, easel, pretty rug, right sofa, lantern, floor and hanging plants unchanged. ESSENTIAL to leave a wide clear passage of empty wooden flooring at the middle LEFT from 35 to 62% down the image, from the edge of the image to the rug. Do not add anything there.
```

The second pass used the first edit as its source.

```text
Precise minor layout edit to this finished straight overhead game map. Make only two changes. The teal couch at bottom LEFT must be a little taller so it matches the size and proportions of the two seat sofa on the right. Make its top end extend upwards a bit, to around 62% from top of picture, so the entire sofa fits inside the picture with a strip of bare wood floor visible below its legs. Add a little scholarly brass globe on a short stand and two small books on the floor between this sofa and the middle rug, in the space just BELOW the bottom left corner of the rug, beside the sofa, with the CENTER walking aisle remaining clear. Keep the broad aisle on the LEFT in the middle of the room completely clear, nothing but bare floor from 35% to 61% down the picture. Do not change anything else. Preserve the top wall, desk, two computers, windows, central blue compass rug, plants, right sofa, and other objects. Preserve the identical angle, same scale and palette and surface texture. Do not add walls, frames or borders.
```

#### [Shore-Villa-Conservatory-Doors.png](Shore-Villa-Conservatory-Doors.png)

Source [Shore-Villa-Conservatory-Wall.png](Shore-Villa-Conservatory-Wall.png)

```text
ONLY REARRANGE THE FURNITURE AND PLANTS ON THE LEFT BELOW THE CITRUS TREE. All the left side furniture, armchair, tea table and plants must be BELOW the middle of the picture. Slide the left wicker armchair down to the bottom left of the picture and move the tea table beside it. Put pots in bottom left corner. Remove the bottom potting bench and watering can if necessary. The large green plant on the far left by the wicker chair must also be moved down or removed. ESSENTIAL keep the entire area in middle left of image, between 36 and 66 percent down, as nothing but bare mint checkerboard floor from the LEFT EDGE of the picture to the center and beyond. It needs to be an empty space across to the center so people can walk across to the extreme left edge. Keep the top windows, tables and plants at the top against the wall, keep the central top opening between the two sides of the wall exactly as it is. Entire RIGHT half unchanged, including existing chair and hydrangeas.
```

#### [Shore-Villa-Gym-Doors.png](Shore-Villa-Gym-Doors.png)

Source [Shore-Villa-Gym-Wall.png](Shore-Villa-Gym-Wall.png)

```text
Reposition both of the floor exercise mats to be LOWER in the room. Keep the beautiful original two mats, one green lotus and one orange sun mat, with both their long axes vertical as before, but shrink them just a little and move them both DOWN towards the bottom edge of the picture. The TOP edges of BOTH mats now start at about 57% down the picture, both mats on the lower half of the floor only, with the bottom edges of the two rugs close to bottom of picture. Integrate the accessories that used to be below the mats like the kettlebell, towel basket and candles up against the back wall beside the exercise ladder and the dumbbell rack. Remove the little bench to make space if needed. ESSENTIAL to keep the entire width of the picture from the extreme left edge to extreme right edge as UNINTERRUPTED BARE WOOD FLOORING between 33 and 56% of the height of the image. Keep clear aisle between mats to the bottom of image and the opening at the top center between the two sections of back wall. Do not add any objects.
```

The second pass used the first edit as its source.

```text
Precise correction to a finished almost directly overhead game map: clear a blocked doorway. REMOVE all of the little blue and green kettlebells blocking the narrow passage in the center of the wall at the very top. REPLACE them with uninterrupted bare wood floorboards. Move the little towel basket away from that doorway too. Keep oak floorboards between the same vertical posts going up uninterrupted to top edge of the canvas. Essential that no equipment or object of any kind is in front of or blocking that route whatsoever. Move the teal and blue kettlebells and the roll of towels to rest on the floor in the very bottom right corner beside the red exercise mat near the right edge. Leave the wide bare floor across the exact middle. Everything else unchanged including the two colored exercise mats below the empty walking lane, decorations on the upper wall, all the furniture, lighting, palette, proportions, grain, ink and full bleed framing. NO border, no doors or framing added.
```

### Visible upper walls

The Seaside Café screenshot supplied the camera angle and the depth of the wall. The view stays overhead except for the inside face of the back wall. The stone chimney and brick oven reach the top rail, the dormitory headboards meet the paneling, and the shelves, windows and trellises cast shadows onto the walls.

Six rooms have a passage through this wall. The builder fits the art on either side of each opening to the shared threshold. The [walking routes](../extension/mansion.js) keep residents between the posts until they reach open floor. The [lighting](../extension/mansion-scene.js) follows the new windows, candle wicks, sconces and fires.

The built-in imagegen tool used the following shared prompt followed by each room’s brief. The first image for each edit is linked below. The second was the café reference.

```text
IMAGE ONE is the actual FULL BLEED interior to EDIT. IMAGE TWO is a reference for camera angle, depth and style of the visible upper wall only, its night lighting and outside scenery must NOT transfer. We are rebuilding the interior of a sunny woodland manor for the same hand-painted game. Create one polished game background with the same aspect, scale, furniture identity, warm DAYLIGHT color, clear pencil lines and gouache grain as the first image.
Very important redesign: show the INNER FACE of the NORTH WALL behind the furnishings. Camera remains almost straight TOP DOWN with just a small forward tilt like the village cafe, orthographic, straight vertical and horizontal axes. Across the full width at the very TOP draw a VERTICAL plaster and timber wall face occupying the upper 17% of the picture, like a shallow stage backdrop with all the rest of the picture a large continuous flat floor seen from above. This is a side view of the back wall only. Buff honey plaster, dark oiled oak uprights, narrow carved wood baseboard tracing the line where plaster meets floor, a slim dark shadow beneath it, wall decorations seen straight on, rich occlusion shadows with a common light from upper left. Give the wall depth with built-ins, a few strong decorative shapes, some ivy, without clutter. Physically root the furniture in the room. No strip of flooring above or between built-ins and the new back wall. Need a clearly legible band of decorated back wall above the furnishings. Shift or compact the furnishings nearest the north edge just enough to reveal the wall face. Keep the lower half layout as close as possible to image one, continuous walking spaces to the edges and ample empty floor. NO left wall, NO right wall, NO bottom wall, NO perimeter rails or border or outline; the floor runs right to the edge at sides and bottom; the wall reaches the very top edge with NO margin. No camera roll, no converging lines or side perspective, no isometric or diorama, no extra rooms. No grass, no people, no UI, no words or numbers.
```

#### [Shore-Villa-Dorm-Wall.png](Shore-Villa-Dorm-Wall.png)

Source [Shore-Villa-Dorm.png](Shore-Villa-Dorm.png)

```text
MOON BEDROOM. A single unbroken back wall with NO door. Anchor BOTH carved bed headboards firmly against the base of that back wall, directly below a swag of small brass stars. Keep two matching navy quilts, carved acorn motifs, cream pillows, little matching lamps and the red bedside runner between the beds, slippers, trunk, dresser with flower mirror, in the same general locations. On plaster above beds a complementary pair of small framed woodland scenes with a rabbit and young deer, with a delicate gold crescent and dangling stars between them. Trailing ivy from a slim shelf at one end. Upper decorations attached to wall, beds extending onto floor, raised headboards overlap the plaster a little, clear junction behind pillows, cozy shadow. Shrink upper furniture slightly if necessary to show the wall. Keep that lane down the center clear, from the lower center entrance all the way up between the two beds. Square illustration.
```

#### [Shore-Villa-Break-Wall.png](Shore-Villa-Break-Wall.png)

Source [Shore-Villa-Break.png](Shore-Villa-Break.png)

```text
COUNTRY KITCHEN. Keep the two breakfast tables with chairs, runner, counters and the central walkway. Add a beautiful cream and blue tiled backsplash with a rail of hanging copper saucepans, herbs, plates, and one little blue and white botanical tile feature above the sink on the left. The most important part: on the right, SET THE RED BRICK BREAD OVEN INTO THE PLASTER AND TILE WALL. Bakehouse chimney of handlaid bricks visible rising to the very TOP EDGE of the picture, dark arched firebox, amber flames, projecting stone sill, stack of logs at base. No air or flooring behind the oven. Painted built-in cupboards and countertop seen slightly from above flush with the wall on both sides, shelves with jam pots, window herbs. Upper work areas kept very compact so table and chairs can remain low in the room. CRITICAL: leave ONE central open gap between left and right parts of the new upper wall exactly CENTERED at X=50%, width approximately 13% of the whole image, lined up with that runner. Here bare cream tile floor runs to very top of picture between oak jambs. No beam across the gap or door slab. Keep central aisle completely open top and bottom. Wide landscape illustration.
```

A second edit to the kitchen continued the floor tiles through the back door.

```text
A precise single correction to a finished game map. At the very top center of this image, in the small rectangle between the wooden posts directly above the middle red runner, the wall must be OPEN and show the walking path. Remove the patch of plaster wallpaper, the dark upper horizontal molding and carved wood baseboard in that gap only. Fill this strip all the way to the TOP EDGE with the continuous cream ceramic tiled FLOOR with tiny blue diamond corner insets, in the same scale and spacing as the rest of the flooring. The floor tiles continue out of the image to the north. Keep the two existing upright wood posts at either side, no door slab, no lintel, no threshold or baseboard across the opening, nothing seen through the doorway but the flat tile floor, no vertical perspective and no object blocking the route. Keep all other pixels exactly as they are, including the stove, brick chimney, shelves, vines, tables, floor, rug, sunlight, framing and proportions. Preserve the exact wide image size, with all furniture in the same positions.
```

#### [Shore-Villa-Office-Wall.png](Shore-Villa-Office-Wall.png)

Source [Shore-Villa-Office.png](Shore-Villa-Office.png)

```text
INVENTOR'S OFFICE. One uninterrupted back wall with NO door. Build the beautiful writing counter flush against that wall with two clearly distinct warm oak-framed blue square windows over it, painted pale outdoor daylight in their glass. The writer sits facing this wall. Have a hanging trail of ivy from a narrow shelf, framed botanical papers and pinned diagrams to the right, an elegant brass drafting instrument or compass. Make the counter shallower so the wall is very readable behind it, move the easel back against the wall. Keep both laptops, reading lamp, compass rug, globe, and the TWO vertical blue-green sofas EXACTLY at left and right, as before. Floor running all the way to left and right edges, clear walkway down the room from the center and out bottom center. Square painting.
```

#### [Shore-Villa-Gym-Wall.png](Shore-Villa-Gym-Wall.png)

Source [Shore-Villa-Gym.png](Shore-Villa-Gym.png)

```text
WOODLAND TRAINING AND YOGA ROOM. New back wall of warm cream plaster, wood wainscoting. Attach the left wooden exercise ladder and its pair of suspended gym rings firmly to the timber uprights on that wall, top rungs at top of image. Right dumbbell rack against the baseboard, yoga ball and leafy palm. A little illustrated wall poster with a stylized sunrise over mountains, a round wall clock with simple ticks, a trailing plant. One soft light source, keep warm salt lamp. Keep both vertical colored mats and central walking lane, towel basket and small bench at bottom. CRITICAL: two sections of the upper wall, divided by one clear pass-through open gap centered at x=46% just left of center, 18% of total image width. The plain floor continues up to the very top edge here, with vertical door posts but NO top lintel, no door or threshold across it. Absolutely clear passage through the middle from top to bottom between the two mats. Near-square illustration.
```

#### [Shore-Villa-Conservatory-Wall.png](Shore-Villa-Conservatory-Wall.png)

Source [Shore-Villa-Conservatory.png](Shore-Villa-Conservatory.png)

```text
ORANGERIE. Back wall of the greenhouse has a low warm brick and oak baseboard with two lovely broad banks of leaded blue-green glass casement windows at the very top, each with a wood sill. Visible panes behind the plants. Trellised rose stems and climbing jasmine physically attached to the upper wall, a couple of hanging baskets, pots of herbs on the wall shelves and citrus trained against upright timber framing. Keep the floor a faded checkerboard of cream and mint. Keep both amber wicker chairs and tea tables, scattered petals, small nursery workbench and pink hydrangeas. CRITICAL: leave a clear single pass-through opening at x=50%, exact center of back wall, with no plants or lattice in the way, ~18% of total image width. Here checkerboard floor continues up to top edge between two wood jambs with no lintel across and no door. Keep generous clear walking space down the whole center of the room from top to bottom. Near-square illustration.
```

#### [Shore-Villa-Living-Wall.png](Shore-Villa-Living-Wall.png)

Source [Shore-Villa-Living-Passage.png](Shore-Villa-Living-Passage.png)

```text
LIVING ROOM. Keep the huge red rug, BOTH current green sofas including the one at bottom right, fireplace, lamp, gramophone, grand piano and all the other signature furniture. The most important part: BUILD THE FIREPLACE DIRECTLY INTO THE UPPER LEFT WALL, complete with thick hand-laid grey fieldstone chimney breast visibly climbing THROUGH the wall to the very TOP EDGE of the picture. Back of the fireplace is continuous stone rising all the way off top, with plaster touching both sides; inset amber firebox with black recess and a raised stone hearth projecting onto parquet, a wooden mantel with trailing vine, books and lit candles, a little gold framed oval landscape hung above against the stones. A framed forest painting on right part of the wall above a low bookshelf, candle holder, a small lyre hanging behind the baby grand piano and a trailing plant. Keep piano tucked in at upper right. Leave the horizontal parquet lane in middle RIGHT absolutely clear from the red rug to the right edge at 52% height. CRITICAL: two sections of this back wall are separated by a single straight WALK-THROUGH GAP just right of the fireplace, ONE THIRD from the LEFT (center x=34% of image, width 14%). There the parquet floor continues up to top edge between two solid vertical timber jambs. No door slab or beam across the gap. Keep the passage wide and its approach unblocked, no obstructions down to the central rug. Fireplace must be on LEFT of this gap. Wide landscape illustration.
```

#### [Shore-Villa-Lobby-Wall.png](Shore-Villa-Lobby-Wall.png)

Source [Shore-Villa-Lobby-Passage.png](Shore-Villa-Lobby-Passage.png)

```text
SUN COURT ENTRY HALL. Entire room is square. Preserve the original exquisite floor compass rose and gold inlay at the very center of the square and the lower two decorative arrangements at bottom corners EXACTLY. Adjust the two TOP arrangements, place their bronze herons on small carved pedestals backed up against the new wall, see the faces of two slender deep teal and gold swags, one on either half of the wall, with embroidered sun emblems tastefully flanking the doorway. Enclose a gilt sun sconce on each wall panel between hanging vines and glowing lamps. Top plants touch the paneling. Compact these arrangements a little so none blocks the medallion. Keep both horizontal side exits totally clear, gold line extending through to left and right edges. CRITICAL: at EXACT CENTER of the back wall, interrupt it with a single generous open passage to the courtyard, 24% of total image width, centered x=50%. Two carved timber jambs bracket empty floor that runs all the way up to top edge at that spot, no door, no lintel, no mat, no exterior. Keep the central vertical aisle open through to lower edge too. No new furniture.
```

#### [Shore-Villa-Books-Wall.png](Shore-Villa-Books-Wall.png)

Source [Shore-Villa-Books-Passage.png](Shore-Villa-Books-Passage.png)

```text
LIBRARY OF THE STARS. Keep upper shelves, telescope, reading corners, armillary sphere, and celestial rug, all the same. Build the two top bookcases DIRECTLY into the rear wall. Give the bookcases a contiguous base with the wall, oak cornice integrated with posts, warm inset shelves. A framed miniature blue astronomical star chart with a small hanging brass orrery, and a gilt constellation globe above the low shelves. Include a modest pair of high, leaded glass blue daylight windows in the timber wall above the books, with a few ivy leaves draping over. Tuck telescope right up to shelves, to leave the lane below. IMPORTANT leave the horizontal lane in middle LEFT absolutely clear from left edge across to rug at 52% image height, KEEP left yellow chair and reading lamp in bottom left. CRITICAL: a single walk-through gap interrupting north wall at X=64% (just right of center, between the bookcases). Opening width approximately 14% of the image. Here oak floor continues up to top edge between two upright wooden door posts, no beam across opening, no door. Leave a clear walkway down to rug as well as out the bottom. Horizontal landscape illustration.
```

### Connecting the three front rooms

The built-in imagegen tool made the following three edits using the corresponding first version of each room. The two side openings line up across the sun mosaic. The builder carries each floor through to an oak threshold and uses the same door coordinates as the character paths.

#### [Shore-Villa-Lobby-Passage.png](Shore-Villa-Lobby-Passage.png)

Source [Shore-Villa-Lobby.png](Shore-Villa-Lobby.png)

```text
Precise minor edit to a finished top-down hand-drawn game room. Keep the supplied illustration nearly pixel-identical, including its exact proportions, scale, straight overhead view, palette, furniture designs, floor pattern, and every surrounding object. The purpose is a clear east-west passage across the exact middle of an existing game map. Leave the image full bleed, bare floor to all four edges. No framing, walls, actual doors, paths, people, writing or UI. The ONLY change: remove the two curved red benches on the middle left and middle right edges as well as their legs and shadows. Continue the marble floor seamlessly there and extend the existing fine gold horizontal inlay line at the center left and center right all the way to the left and right edges of the image. Keep the central round sun and the four corner arrangements of herons, lanterns and plants EXACTLY the same. Keep all scales and positions. Preserve size and square crop.
```

#### [Shore-Villa-Living-Passage.png](Shore-Villa-Living-Passage.png)

Source [Shore-Villa-Living.png](Shore-Villa-Living.png)

```text
Precise minor edit to a finished top-down hand-drawn game room. Keep the supplied illustration nearly pixel-identical, including its exact proportions, scale, straight overhead view, palette, furniture designs, floor pattern, and every surrounding object. The purpose is a clear east-west passage across the exact middle of an existing game map. Leave the image full bleed, bare floor to all four edges. No framing, walls, actual doors, paths, people, writing or UI. Edit ONLY the right side. Clear a BIG empty horizontal walking lane of bare herringbone parquet across the middle right, from the central oval rug all the way to right edge, between the piano and the right sofa. To do that, move just the RIGHT green sofa with its cushions DOWN to the very BOTTOM RIGHT corner. Keep this sofa turned facing the rug as before, run vertically down the page with top at about 64% down image and feet at 97% down, slightly shorter loveseat. Remove the low sideboard; retain the vase of tulips and book on a much smaller round side table next to that couch in the extreme lower right corner if space. Entire region above this couch from 36% to 62% of image height must be absolutely empty parquet to the right of the oval rug all the way to the right edge. Leave the grand piano and piano stool unchanged high up in their current top-right position. Preserve the EXACT size, position and drawing of the middle rug, hearth, left sofa, lamp, gramophone, candles and books. Keep landscape size.
```

#### [Shore-Villa-Books-Passage.png](Shore-Villa-Books-Passage.png)

Source [Shore-Villa-Books.png](Shore-Villa-Books.png)

```text
Precise minor edit to a finished top-down hand-drawn game room. Keep the supplied illustration nearly pixel-identical, including its exact proportions, scale, straight overhead view, palette, furniture designs, floor pattern, and every surrounding object. The purpose is a clear east-west passage across the exact middle of an existing game map. Leave the image full bleed, bare floor to all four edges. No framing, walls, actual doors, paths, people, writing or UI. Edit ONLY the lower LEFT quadrant. Clear a BIG empty walking lane of bare horizontal oak planks extending from the blue rug to the LEFT EDGE at mid-height. To do this, slide the LEFT yellow armchair and its round green lamp table together DOWN to the BOTTOM LEFT corner, replacing the book trolley and potted tree. Keep the left reading chair facing the rug as it originally did. Both chair and lamp must be entirely in the bottom third of the image, feet near lower edge as far down as possible. The entire floor on left between the bottom of the telescope and the top of the moved chair (36% to 63% of picture height) should be JUST unbroken bare golden parquet, absolutely no furniture or objects. Remove the bottom left book trolley and tree. Preserve the top left shelf and telescope and ALL the other objects in the image, absolutely no changes to the right half of room or the central blue moon rug. Keep landscape size.
```

### Original paintings

Each room used this shared opening followed by its individual brief. The separate frame prompt is reproduced in full.

```text
New production painting for a playable, hand illustrated cozy woodland game. Reference is a style sheet from the world, showing the size of furniture relative to floorboards, camera and penmanship. Create ONE new room background filling the image from edge to edge. Directly overhead, perfectly orthographic top down, no vanishing points. Match the reference village artist's stylized, warm, compact chunky shapes, expressive gently wavering dark navy pencil contours, gouache on grained paper, clear cel shadow shapes down and right, illuminated from the upper left. Gently sunlit. A touch more intricate than the reference with inviting, thoughtfully chosen details. Very readable at tiny game scale. No linework finer than a thread. Warm, bright rich colors balanced by jade, dark ink blue and natural timber.
IMPORTANT the floor is the background of the ENTIRE image and is seen to the VERY EDGE on all 4 sides, NO walls, no frame, no structural posts, door, cutaway edges or outer margin. The game's wall layer is added later. Fill the scene to fit this exact image. Leave a little bare floor along all edges so all the furniture silhouettes are fully visible with room to breathe. The furniture is grounded with little contact shadows. Each plank or tile in the floor roughly 1/13 the room height. Props are placed in intentional grouped vignettes. A wide clear walking lane through the center runs vertically from top to bottom. A flat rug can be walked on. Perspective is a straight overhead plan with a little reveal of the front face of the furniture, exactly as in the supplied drawing. No people, pets, characters, letters, text, logos, labels, arrows, grids, guide marks or UI. No exterior.
```

### Dormitory

```text
SQUARE. A luxurious cozy woodland sleeping room. Golden maple horizontal plank floor. TWO separate, sizeable, handcrafted carved wood beds, side by side, vertically oriented with white pillows at the top, duvet and turned down sheets. Centered on 23% and 77% of the room width, mostly in the upper half of the image. They take up the top 49% of the height, starting a bit in from the upper edge. Each has a lovely deep peacock blue patchwork quilt, embroidered with a crescent moon, leafy golden stars and white constellations, a plump round gold cushion. Little nightstands with glowing cream bedside lamps and closed books, leafy trailing ivy. In the center aisle a long muted russet bedside runner with small diamond details and fringe. Lower left a low wooden trunk with a folded striped blanket, and cozy slippers. Lower right a dresser with perfume bottles, mirror and bright flowers. Leave plenty of completely empty walking room between the beds, a clear east exit just below the right bed, and a clear south center. Intentional symmetry, different small items on each side.
```

### Kitchen and dining room

```text
WIDE LANDSCAPE image, width to height ratio 1.85:1. A welcoming woodland manor kitchen, breakfast room and bakery with pale creamy honey stone floor tiles running edge to edge with small blue diamond insets. Warm hand crafted wood cupboards and muted duck egg blue counters run along the very top edge, split in two separated by a generous empty floor at top center. On the left a farmhouse ceramic sink, herbs, a couple of copper pans, bread loaves, flour, and round chopping block with carrot. On the right a bright brick red tiled baking oven with fire, gingham and golden pie, jars, baskets of vegetables and herbs. In bottom left and bottom right quadrants, a pair of separate small round breakfast tables on circular woven mats set with blue and white china, strawberries and fresh buns. Each table has two pull-out oak dining chairs with blue cushions, to LEFT and RIGHT of each table. Lower right and left corners have green herbs or potted citrus fruit trees. IMPORTANT very generous negative space. Keep clear walking space along both central axes, a horizontal lane all the way from left to right at 45% image height and an open vertical lane all the way through the top center to the bottom center. A muted faded tomato red patterned runner running down the center adds warmth. No long banquet tables.
```

### Office

```text
SQUARE. An inviting woodland inventor's office and drafting studio on pale warm oak planks. Long richly decorated horizontal shared writing counter along the TOP edge with two open silver blue laptops, desk lamp, brass tools, a spool and papers with cartography drawings, stationery cups. Potted trailing vines. Keep the working bench compact up along top edge. Small working drafting easel at top right. TWO chunky upholstered dark teal loveseats with warm rust colored pillows sit lengthwise along LEFT and RIGHT, facing one another across the room. One on EACH side of the rug, each about 23% wide by 36% tall. Put both sofas in the lower half at 68% height, with clear space above them. In middle a beautiful muted cornflower blue and cream flatwoven rug with a compass emblem. Globe on stand and green plants in the lower corners. Large EMPTY middle, leave horizontal path from left edge at 42% height into center, wide open space the whole way down center and out bottom. No central table.
```

### Gym and yoga studio

```text
Slightly TALL, width:height 9:10. Calm, bright and airy training room and yoga studio. Pale blond bamboo floorboards running horizontally. On the left and right sides of the floor, two separate wide rectangular yoga mats with rounded corners, aligned vertically, one rich jade mint with a lotus emblem, the other coral peach with a delicate sun emblem. They are the main feature, yoga mats centered at x=27% and 73% y=52% of image, 26% of the width and 42% of the height apiece, both totally empty and ready for exercise. At top left a beautiful wooden gym ladder with a pair of hanging wood gymnastic rings against it. Upper right low timber rack with pairs of dark blue and teal hand weights, a big coral rubber exercise ball, potted bamboo palm. Small items in bottom corners like wicker basket of rolled towels, water bottle, two kettlebells, a broad leaf plant, simple wooden spa bench. Leave continuous wide empty wood through center from top to bottom!
```

### Conservatory

```text
Slightly TALL, width:height 9:10. Lush glasshouse tea garden on an old pale warm cream and light sage checkerboard stone tile floor, painted terracotta flower pots, leaves and a few scattered petals. Frame each side with an exquisite variety of leafy tropical plants, potted citrus tree with a few golden oranges, bright pink climbing roses, ferns, monsteras, plant nursery shelves, strings of pea vines at the edges. In the middle-left and middle-right are TWO comfortable round open backed wicker armchairs with buttery yellow cushions facing in toward the center; a chair each side, big enough to sit in, at 24% and 76% across and about 56% down the picture. Little round wicker end tables above them with a teapot and a white cup of tea. Keep chairs visible and distinct. A little gardening bench with watering can along the bottom left. Luxuriant but composed, patches of warm sunshine on the floor. Keep a very clear aisle of empty polished tiles through the center from top to bottom. No central object.
```

### Living room

```text
Landscape format, width to height ratio 1.45:1. A handsome hearth and music salon for the woodland manor. Oiled warm maple herringbone parquet floor. The center is a wide oval Persian rug, rich faded russet with a gold leaf border. A pair of plush, generously proportioned spruce green tufted sofas with cream and coral throw pillows face inward from left and right, centered 21% and 80% across, respectively. They stand vertically along the sides, entirely within the UPPER 60 percent of the picture. Glowing lively hearth of rustic grey stones and stacked firewood in TOP LEFT, with books, long leafy plants and candles. At top right a beautiful black small baby grand piano and little bench, ivory keys exposed. A warm floor lamp. At lower left a leafy potted plant and gramophone. Lower right small antique sideboard with vase of tulips and sheet music. Leave open floor along the entire vertical center aisle and wide empty space from right edge at 69% height into the middle. Keep open walkway at the bottom and top a bit left of center. All furniture is tucked to the sides. Absolutely NO central table. The fire, the piano and the sofas are what we notice first, gold, olive, pumpkin and dark wood.
```

### Marble lobby

```text
SQUARE portrait, width:height 0.94:1. A beautiful light-filled grand marble entrance hall centered on a spectacular huge gilded mosaic SUN with a golden spiral at the heart and sixteen long alternating tapered rays like the compass rose from a renaissance map, surrounded by a dark marine blue circular inlay with gold stars and laurel detail, all inset flat and flush into the creamy warm square marble floor. It is a FLAT decorative floor medallion about 45% of image width, in the very center of the room. Cream marble with inlaid brass trim. A stunning lush symmetrical but airy composition with FOUR lush evergreen plants in wide elegant blue and white glazed pots, a gilded floor lantern, tall bronze heron statues and sprays of golden lilies at the four CORNERS of the image. Near the left and right sides are two elegant short curved red velvet benches with gold carved feet. Keep the lower middle left and lower middle right clear. Leave a clear wide open central walking area to all four edges, north, south, east and west. Elegant floor inlay, warm golden-hour tones, inviting. NO staircases or walls, no objects over the medallion, keep it stunningly readable and uncluttered.
```

### Library

```text
Landscape format, width to height ratio 1.45:1. Beautiful woodland library and celestial map collection with rich warm golden chestnut parquet floor. Deep bookcases in the upper left AND upper right corners, shelves filled with substantial hand-colored books in muted jewel tones, climbing leaves, rolled maps. A brass telescope pointed northwest on tripod in the upper left. A carved brass armillary at bottom right, and a cozy low book cart and potted tree in bottom left. Two large plump upholstered amber yellow reading armchairs on either side, facing inward, positioned about 22% and 78% of the width, 44% down from the top. A little bedside reading table next to each with book, teacup or warm green banker's lamp. A rectangular midnight blue rug in the center, sweeping little delicate gold stars, orbits and a crescent moon, tasseled edges. Leave a generously open space stretching vertically through the center and to top and bottom edges. Left edge should have a clear walking lane 69% down the page into center aisle. Nothing on the rug. No central table or objects.
```

### Oak beams and stone caps

```text
Production sprite sheet. Match the EXACT drawing style of the wooden walls and square stone corner blocks around the rooms of the supplied village game. Paint only loose structural components, isolated on a transparent background. They will be used to construct the wood walls of larger rooms in this same game. Same warm rich gouache and lively dark navy ink outlines and paper texture. Soft sunlit ochre oak with honey top and darker brown front faces dotted by occasional little square brass pegs, softly worn hand-hewn edges, a couple of tiny knots, fine wandering grain marks and small nicks. Camera 90 degrees straight down, all items square to the page, NOT isometric or in tilted perspective at all. Show a strip of the vertical front face at the bottom as in the village reference, for a tiny bit of depth. GENEROUS TRANSPARENT GAPS. No exterior cast shadows. ABSOLUTELY NO INTERIORS, scenery, writing or background. A game sprite kit with just the following elements in three rows. Landscape sheet.
TOP ROW: a single isolated long horizontal carved wooden oak wall beam all by itself, about 9 times as wide as its height, squared ends, no other objects. Rich golden tan. Dark shadow line along base.
SECOND ROW: a different horizontal beam below the first one, same length, with thin muted brass band reinforcements near both ends. Weathered wood.
THIRD ROW: four individual ISOLATED square post caps with transparent gaps. First a bluish gray stone corner block, slightly rounded corners, strong dark navy outline with a crack. Second a similar pale tan carved stone corner pillar cap. Third a square top of a timber post with concentric growth rings. Fourth a square post cap with a decorative little round gold rivet inlaid in the middle. Each of these about as wide as the height of one beam. All aligned straight, no rotation.
```
