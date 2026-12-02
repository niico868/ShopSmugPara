# Product photo tools

Turn a mockup (any background) into a shop photo: the tee on pure white, scaled to the same 1020px box in a 1200px square.

- `cut.py`: cuts a shirt out of a plain light background (`bg_mask`, `soft_alpha`, `place`).
- `xfer.py`: lifts the print off a mockup and lays it on the site's own regular or oversized blank
  (`src/assets/tees`), so every product has the same silhouette. Sleeve prints are moved to the blank's sleeves.
- `ess.py`: one-colour prints (logos, arcs) recoloured per tee colour; navy is made from the charcoal blank.
- `check.py <folder>`: the re-check pass. Flags any photo whose shirt is not 1000-1030px, sits closer than 60px
  to the frame edge, or leaves marks or a grey halo on the white background.

Needs Pillow, numpy, scipy (and cairosvg for the SP monogram).
