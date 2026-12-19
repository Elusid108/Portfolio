# Mini Pyramid

> Sixty-four LEDs, an ESP32, and a QR code on the bottom. Every time I plugged in a cable, the USB-C port retreated into the case.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Art
- Skills and tools: FDM 3D Printing, SolidWorks, Custom Fabrication, ESP32, Lighting Design, Rapid Prototyping, SPI, WLED
- Page: https://chrismoore.me/projects/mini-pyramid/

## About the project

The desk version came next: an 8 x 8 pixel display in a pyramid small enough to sit beside a keyboard. I went with a pyramid simply because it was an easy shape to model in SolidWorks. The bottom doubled as a scannable QR code linking to my site.

Squeezing 64 LEDs and an ESP32 into that footprint left almost no room for hardware. I had to do several iterations of the base to hold the board in place. The USB-C port wanted to push back into the case whenever I plugged a cable in, and closing the shell kept crushing the internal wiring. It took several printed iterations to anchor the controller securely and route the leads.

Putting pixels that close to the surface usually creates hotspots, so I kept at least 10mm distance. I used a frosted layer over white cell walls to break up the light, printing the whole case in three different materials.

## Specifications

#### PIXELS & DISPLAY

**LED Pixels (x64)**  
*WS2812b • RGB • 8 x 8 matrix • black flex pcb • 5Vdc*

#### FABRICATION & MATERIALS

**3D Printer**  
*Bambu Labs X1C*

**PLA+ ( Black )**  
*mask • border • case*

**PLA+ ( White )**  
*bounce • QR code*

**PLA+ ( "Transparent" )**  
*diffusion*

#### EMBEDDED ELECTRONICS

**Pixel Decoder (x1)**  
*ESP32-S3 • WLED • USB-C*

## Downloads

- [Mini Pyramid.zip](https://elusid108.github.io/portfolio-media-3/media/Art/Mini%20Pyramid/files/Mini%20Pyramid.zip): Single‑plate .3mf with every printed part for the Mini Pyramid, ready to slice and assemble. Fits a 8x8 WS2812b matrix (electronics not included). Read SAFETY NOTICE.txt before wiring. License: CC BY‑NC‑SA 4.0 — free to print and remix, not for resale.

## Gallery

- 3D model: Mini Pyramid — Art project, image 1 of 6 (viewable at https://chrismoore.me/#project/5632)
- Image: [Mini Pyramid — Art project, image 2 of 6](https://elusid108.github.io/portfolio-media-3/media/Art/Mini%20Pyramid/Mini-Pyramid-img-ebe078.webp)
- Video: [Mini Pyramid — Art project, image 3 of 6](https://elusid108.github.io/portfolio-media-3/media/Art/Mini%20Pyramid/Mini-Pyramid-vid-4dd3b6.mp4)
- Image: [Mini Pyramid — Art project, image 4 of 6](https://elusid108.github.io/portfolio-media-3/media/Art/Mini%20Pyramid/Mini-Pyramid-img-681623.webp)
- Image: [Mini Pyramid — Art project, image 5 of 6](https://elusid108.github.io/portfolio-media-3/media/Art/Mini%20Pyramid/Mini-Pyramid-img-24bffe.webp)
- Image: [Mini Pyramid — Art project, image 6 of 6](https://elusid108.github.io/portfolio-media-3/media/Art/Mini%20Pyramid/Mini-Pyramid-img-095865.webp)

## Related projects

- [Pyramid](https://chrismoore.me/projects/pyramid/)
- [Plane Warp](https://chrismoore.me/projects/plane-warp/)
