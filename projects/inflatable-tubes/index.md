# Inflatable Tubes

> Crawling inside an inflated three-foot cylinder on a concrete floor is a disorienting way to wire pixels.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Lighting
- Skills and tools: Lighting Design, Pixel Mapping, Resolume Arena, ArtNet, WLED, Embedded Systems, AC/DC Load Calc
- Page: https://chrismoore.me/projects/inflatable-tubes/

## About the project

The centerpiece for Denver Pride was an array of eight inflatable tubes rigged to the ceiling beams. Standard LED tape was never going to cut through a club lighting rig. I ordered custom 24-volt pixel strands with double-sided clear lenses. I inflated the three-foot tubes on the concrete floor, turned the strands on, and crawled inside to tie the wiring down. It was disorienting. The tubes had strange twists in unusual directions, and dragging myself over the concrete hurt.

I ran two strands in parallel inside each tube. Pushing that much load causes voltage drop, so I put a power supply at both ends and severed the positive wire at the midpoint to stop back-feeding. We hoisted them empty and powered the fans in the air. The wireless control system worked perfectly during load-in. Then two thousand people walked into the room. Their cell phones choked the RF environment. Data rates dropped to five frames per second, and the tubes lost connection.

I used wireless decoders to save money. It is a choice I would reverse today. Luckily, I programmed their default state to a static Pride palette. When the signal dropped, the centerpiece stayed on theme. The rig pushed out enough light that another fabricator called me later to ask what hardware I used. I got the venue through the weekend on the fallback palette and told them to hardwire the data next time.

## Specifications

#### PIXELS & DISPLAY

**Short Tubes (x4)**  
*2x UCS1903 strand (23m) • clear lens • 6 LED • RGB • 5px/m • 24Vdc • 115px*

**Long Tubes (x4)**  
*2x UCS1903 strand (30m) • clear lens • 6 LED • RGB • 5px/m • 24Vdc • 150px*

#### POWER & DISTRIBUTION

**Power Supply (x16)**  
*MEAN WELL • HLG-240H-24 • 24Vdc • 10A*

#### EMBEDDED ELECTRONICS

**Pixel Decoder (x16)**  
*Athom • LS4P-WLED-LA • WLED*

#### SOFTWARE & STACK

**Pixel Mapping**  
*Resolume Arena*

## Gallery

- Image: [Inflatable Tubes — Lighting project, image 1 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-312ee2.webp)
- Image: [Inflatable Tubes — Lighting project, image 2 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-bc7776.webp)
- Video: [Inflatable Tubes — Lighting project, image 3 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-vid-cc7971.mp4)
- Video: [Inflatable Tubes — Lighting project, image 4 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-vid-3edcfb.mp4)
- Video: [Inflatable Tubes — Lighting project, image 5 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-vid-d7bcf4.mp4)
- Video: [Inflatable Tubes — Lighting project, image 6 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-vid-791289.mp4)
- Image: [Inflatable Tubes — Lighting project, image 7 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-9f775b.webp)
- Image: [Inflatable Tubes — Lighting project, image 8 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-e2e4dc.webp)
- Image: [Inflatable Tubes — Lighting project, image 9 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-3d3d4e.webp)
- Image: [Inflatable Tubes — Lighting project, image 10 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-4353f7.webp)
- Image: [Inflatable Tubes — Lighting project, image 11 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-faf404.webp)
- Image: [Inflatable Tubes — Lighting project, image 12 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-14f8ed.webp)
- Image: [Inflatable Tubes — Lighting project, image 13 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-67bd24.webp)
- Image: [Inflatable Tubes — Lighting project, image 14 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-bee755.webp)
- Image: [Inflatable Tubes — Lighting project, image 15 of 15](https://elusid108.github.io/portfolio-media-1/media/Lighting/Inflatable%20Tubes/Inflatable-Tubes-img-03fade.webp)

## Related projects

- [Tracks Discotheque](https://chrismoore.me/projects/tracks-discotheque/)
