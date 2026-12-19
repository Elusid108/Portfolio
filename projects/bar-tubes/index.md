# Bar Tubes

> 393 recycled fluorescent tubes, hung in threes, all brittle. A ladder on a flexing ceiling grid is a strong argument for backup data lines.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Fixtures
- Skills and tools: ArtNet, Madrix, ELM, TCP/IP, Pixel Mapping, SPI, Repair, Wire-to-Board Soldering, AC/DC Load Calc, Lighting Design, Power Distribution, Hand tools
- Page: https://chrismoore.me/projects/bar-tubes/

## About the project

The array over the main bar was 393 recycled fluorescent tubes hung in clusters of three. They came with the building and needed serious help. The materials were brittle. If I wasn't locked into saving the original bundles, I would have used plastic tubes and found a better way to hang them.

Because the restaurant was open every day, I could only pull down a few clusters at a time. I stood on a telescoping ladder resting on the ceiling grid, which flexed just enough to make every climb interesting. I lowered the clusters, broke the old wraps, and pulled the dead strip from the center. I swapped the tape for WS2813 LEDs. The backup data line meant a single failed pixel wouldn't force another ladder climb. Up in the power boxes, I gutted the undocumented decoders and wired in Advatek PixLite 16 MK2s. When I first fired the rig up, the current blew the inline fuses. I bumped the fuses to seven amps per tube, and the rig stabilized.

Keeping the original pixel density meant the display needed 70 universes to run. I built a 3D voxel map of the layout to push effects through the depth of the room. The tubes hang at uneven lengths, but the rebuilt bundles survived the daily grind of an open bar, and the backup data lines kept me off that flexing ceiling grid.

## Specifications

#### FIXTURES & FX

**Short Tubes (x62)**  
*4ft • 60px*

**Long tubes (x69)**  
*8ft • 120px*

#### PIXELS & DISPLAY

**LED Pixels (x11880)**  
*198m • WS281x • RGB 60px/m • 5Vdc*

#### POWER & DISTRIBUTION

**Power Supplies (x6)**  
*5Vdc*

**Pixel Decoder (x6)**  
*Advatek • PixLite 16 MK12*

#### SOFTWARE & STACK

**Pixel Control**  
*Madrix 5.x*

## Gallery

- Image: [Bar Tubes — Fixtures project, image 1 of 6](https://elusid108.github.io/portfolio-media-3/media/Electronics/Bar%20Tubes/Bar-Tubes-img-b40f69.webp)
- Video: [Bar Tubes — Fixtures project, image 2 of 6](https://elusid108.github.io/portfolio-media-3/media/Electronics/Bar%20Tubes/Bar-Tubes-vid-16ac16.mp4)
- Video: [Bar Tubes — Fixtures project, image 3 of 6](https://elusid108.github.io/portfolio-media-3/media/Electronics/Bar%20Tubes/Bar-Tubes-vid-316f4d.mp4)
- Video: [Bar Tubes — Fixtures project, image 4 of 6](https://elusid108.github.io/portfolio-media-3/media/Electronics/Bar%20Tubes/Bar-Tubes-vid-c80934.mp4)
- Video: [Bar Tubes — Fixtures project, image 5 of 6](https://elusid108.github.io/portfolio-media-3/media/Electronics/Bar%20Tubes/Bar-Tubes-vid-2c44c2.mp4)
- Video: [Bar Tubes — Fixtures project, image 6 of 6](https://elusid108.github.io/portfolio-media-3/media/Electronics/Bar%20Tubes/Bar-Tubes-vid-9a3265.mp4)

## Related projects

- [Que Bueno Suerte!](https://chrismoore.me/projects/que-bueno-suerte/)
- [Bar Backsplash](https://chrismoore.me/projects/bar-backsplash/)
- [Alabaster Bar Top](https://chrismoore.me/projects/alabaster-bar-top/)
- [Bar Kicker](https://chrismoore.me/projects/bar-kicker/)
