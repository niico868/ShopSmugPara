# Product photo tools

Turn a mockup (any background) into a shop photo: the tee on pure white, scaled to the same 1020px box in a 1200px square.

- `cut.py`: cuts a shirt out of a plain light background (`bg_mask`, `soft_alpha`, `place`).
- `xfer.py`: lifts the print off a mockup and lays it on the site's own regular or oversized blank
  (`src/assets/tees`), so every product has the same silhouette. Sleeve prints are moved to the blank's sleeves.
- `ess.py`: one-colour prints (logos, arcs) recoloured per tee colour; navy is made from the charcoal blank.
- `check.py <folder>`: the re-check pass. Flags any photo whose shirt is not 1000-1030px, sits closer than 60px
  to the frame edge, or leaves marks or a grey halo on the white background.

Needs Pillow, numpy, scipy (and cairosvg for the SP monogram).

## With the Higgsfield connector
- `remove_background` cut the Legends Never Die tee off sand and the crewnecks off a marble counter cleanly
  (keep only the largest shape to drop the stools, then `defringe` in `cut.py` to clear any tinted edge).
- `generate_image` (GPT Image 2.6, about 2 credits) turned the crewneck's back neckline into a front one. AI edits
  redraw the whole picture slightly, so only the collar area of its result is pasted back onto the original;
  the print itself is never taken from the AI image.
