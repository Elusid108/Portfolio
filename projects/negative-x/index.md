# Negative "X"

> Blocking each cell's center turns 256 pixels into 1,024 converging arrows. It also still catches the print head.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Art
- Skills and tools: FDM 3D Printing, SolidWorks, WLED, SPI, Rapid Prototyping, Custom Fabrication, Lighting Design
- Page: https://chrismoore.me/projects/negative-x/

## About the project

A gobo is a stencil you drop in front of a stage light to shape the beam. I wanted the pixel equivalent. So instead of an open cell over each LED, I modeled 256 cells with a solid X standing in the middle of every one. Off, the piece is a plain square. On, the X blocks the center of each light and a single square pixel becomes four arrows converging on a point. Run a fluid pattern across it and all those identical obstructions go fuzzy and ripply at once.

It is the piece that fights me. The first print failed when the nozzle dragged across the X pattern and shifted the layers. Printing the face against the build plate helped but never made it reliable. Even on the X1C, the wall thickness inside the X shapes still catches the print head on some runs. When one does finish, a one-millimeter PLA face gives enough diffusion without bleeding between cells, and a current cap in the controller keeps the all-plastic frame from warping under its own heat.

A good copy hung at Glow Lounge for several months.

## Specifications

#### PIXELS & DISPLAY

**LED Pixels (x256)**  
*WS2815 • RGB • 16 x 16 matrix • black flex pcb • 12Vdc*

#### FABRICATION & MATERIALS

**3D Printer**  
*Bambu Labs X1C*

**PLA+ ( Black )**  
*mask • border*

**PLA+ ( White )**  
*diffusion*

**PETG ( Black )**  
*frame • internal support*

#### EMBEDDED ELECTRONICS

**Pixel Decoder (x1)**  
*Athom • LS2812B-WLED • ESP8266 • WLED*

## Downloads

- [Negative X.zip](https://elusid108.github.io/portfolio-media-3/media/Art/Negative%20_X_/files/Negative%20X.zip): Multi‑plate .3mf with every printed part for the Negative X, ready to slice and assemble. Fits a 16x16 WS2815 matrix (electronics not included). Read SAFETY NOTICE.txt before wiring. License: CC BY‑NC‑SA 4.0 — free to print and remix, not for resale.

## Gallery

- 3D model: Negative "X" — Art project, image 1 of 5 (viewable at https://chrismoore.me/#project/2285)
- Video: [Negative "X" — Art project, image 2 of 5](https://elusid108.github.io/portfolio-media-3/media/Art/Negative%20_X_/Negative-X-vid-c8bbde.mp4)
- Image: [Negative "X" — Art project, image 3 of 5](https://elusid108.github.io/portfolio-media-3/media/Art/Negative%20_X_/Negative-X-img-610f62.webp)
- Image: [Negative "X" — Art project, image 4 of 5](https://elusid108.github.io/portfolio-media-3/media/Art/Negative%20_X_/Negative-X-img-36541e.webp)
- Image: [Negative "X" — Art project, image 5 of 5](https://elusid108.github.io/portfolio-media-3/media/Art/Negative%20_X_/Negative-X-img-b38619.webp)

## Related projects

- [X](https://chrismoore.me/projects/x/)
- [Dot Matrix](https://chrismoore.me/projects/dot-matrix/)
- [Inverted Triangles](https://chrismoore.me/projects/inverted-triangles/)
- [Circles Corner](https://chrismoore.me/projects/circles-corner/)
- [Zig-Zag](https://chrismoore.me/projects/zig-zag/)
- [Seed of Life](https://chrismoore.me/projects/seed-of-life/)
