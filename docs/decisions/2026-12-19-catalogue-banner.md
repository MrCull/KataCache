# 19 December 2026: the Challenges banner melts into the page

The owner felt the Challenges banner looked like AI slop and sat apart from the rest of the site. The warm painting sat on a mint card, which left a muddy seam on the left and a beige slab in dark mode. We tried a dozen blends on the live page, light and dark, at phone, tablet, laptop and wide widths. The owner chose this one.

- **No card.** The header is a plain part of the page, and the art's own edges fade to transparent: `catalogue-banner-light.webp` is the artwork extended slightly, blurred more and more towards its edges, then faded out.
- **The page top takes the art's colour.** On the catalogue, the top bar and the top of the page are cream (`--banner-band`). This fades to the normal background above the filters, so the picture has no edge to see. Other pages keep the white top bar.
- **Dark mode cuts the paper out.** `catalogue-banner-dark.webp` keeps only the inked parts (sun, traveller, hills, pine), so they float on a near-black band like a night print. Dimming the whole picture left a brown rectangle. The paper is replaced with the band colour, not cut out with alpha, which keeps the file small.
- **Edges are mirrored, not stretched, and the alpha is lossless.** Stretched edges and lossy alpha both showed as streaks. Any cropping on wide screens comes off the faded sky, never the ground.
- **Wide screens.** From 100rem the art reaches in under the language buttons, so there's no empty gap in the middle.
- Both images come from `docs/design/catalogue-banner/soften-edges.py` and the source art, `charcoal-journey.webp`. To change the picture, edit the source and rerun the script.

**Trade-offs:** the catalogue's top bar has no border, so when you scroll it's set apart only by its colour. Fuji's snow is partly lost in dark mode, because it's close to the paper colour.

**Still to do:** the props the owner called slop (Big-O signposts, maze, building, lantern tree) are still in the source art. They'll be removed in an edited picture with the algorithm references worked into the scenery, and the script makes the new images from it. The Progress banner and the welcome and summit dialogs are unchanged for now.
