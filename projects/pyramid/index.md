# Pyramid

> I trapped a pixel matrix inside a sealed 3D print and accidentally mushed the melting plastic with my thumb.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Art
- Skills and tools: FDM 3D Printing, SolidWorks, WLED, SPI, Rapid Prototyping, Lighting Design, Custom Fabrication
- Page: https://chrismoore.me/projects/pyramid/

## About the project

A pixel effect crawling across the surface of a solid object. That was the picture. The first thing I built to get it was a glowing pyramid with a subdivided grid inside.

Getting crisp isolation without light bleed meant printing the sculpture as a single piece. Every layer needed a black core to block light between shafts, white walls to bounce it up, and a frosted shell for diffusion. The printer did three filament swaps per layer, leaving a mountain of purge waste. I put a 256-pixel matrix inside and turned it on. Heat built up fast. I picked the piece up after a burn-in test and accidentally mushed the softened grid in with my thumb.

Venting the back helped, but potting holes in the front would ruin the look. I swapped to 12-volt matrices, kept the diodes a centimeter off the surface, and set a 1-amp current limit in the software. The piece hung at Glow Lounge in Denver and ran for months without warping. Every sealed piece since has been printed the same way, as a single body.

## Specifications

#### PIXELS & DISPLAY

**LED Pixels (x256)**  
*WS2815 • RGB • 16 x 16 matrix • black flex pcb • 12Vdc*

#### FABRICATION & MATERIALS

**3D Printer**  
*Bambu Labs X1C with AMS*

**PLA+ ( Black )**  
*mask • border*

**PLA+ ( White )**  
*bounce*

**PLA+ ( "Transparent" )**  
*diffusion*

**PETG ( Black )**  
*frame • internal support*

#### EMBEDDED ELECTRONICS

**Pixel Decoder (x1)**  
*Athom • LS2812B-WLED • ESP8266 • WLED*

## Downloads

- [Pyramid.zip](https://elusid108.github.io/portfolio-media-1/media/Art/Pyramid/files/Pyramid.zip): Multi‑plate .3mf with every printed part for the Pyramid, ready to slice and assemble. Fits a 16x16 WS2815 matrix (electronics not included). Read SAFETY NOTICE.txt before wiring. License: CC BY‑NC‑SA 4.0 — free to print and remix, not for resale.

## Gallery

- 3D model: Pyramid — Art project, image 1 of 7 (viewable at https://chrismoore.me/#project/670)
- Image: [Pyramid — Art project, image 2 of 7](https://elusid108.github.io/portfolio-media-1/media/Art/Pyramid/Pyramid-img-05075a.webp)
- Image: [Pyramid — Art project, image 3 of 7](https://elusid108.github.io/portfolio-media-1/media/Art/Pyramid/Pyramid-img-ba1de9.webp)
- Image: [Pyramid — Art project, image 4 of 7](https://elusid108.github.io/portfolio-media-1/media/Art/Pyramid/Pyramid-img-200786.webp)
- Video: [Pyramid — Art project, image 5 of 7](https://elusid108.github.io/portfolio-media-1/media/Art/Pyramid/Pyramid-vid-34a56d.mp4)
- Video: [Pyramid — Art project, image 6 of 7](https://elusid108.github.io/portfolio-media-1/media/Art/Pyramid/Pyramid-vid-fdbf4b.mp4)
- Video: [Pyramid — Art project, image 7 of 7](https://elusid108.github.io/portfolio-media-1/media/Art/Pyramid/Pyramid-vid-e2d962.mp4)

## Related projects

- [Mini Pyramid](https://chrismoore.me/projects/mini-pyramid/)
- [Plane Warp](https://chrismoore.me/projects/plane-warp/)
