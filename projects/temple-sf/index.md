# Temple SF

> Six teardowns before three control systems would talk to each other. The test was one slow diagonal line dragging across the ceiling.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Systems
- Skills and tools: OSCpilot, OSC, MIDI, DMX, ArtNet, sACN, Show Cockpit, Madrix, Resolume Arena, TCP/IP, Custom Fabrication, Roadhog 4, Pixel Mapping, Video Mapping, ESP32, Power Distribution, NDI
- Page: https://chrismoore.me/projects/temple-sf/

## About the project

When a heavy track drops, the energy in the room explodes, and the lights have to explode with it. If they don't, you are standing in the dark for a few seconds longer than feels right, and everyone on the floor knows it. That was happening on every big drop at Temple. The operator was in sync with the DJ. The system was not. Releasing a DMX overwrite on the old Road Hog 4 took a macro that needed dozens of screen presses, and those lost seconds were the drop.

The owners wanted one person to run lighting, video, and pixels at once, so I rebuilt the routing around Madrix as the hub. Resolume and the Hog both fed Art-Net into Madrix on unused universes. Madrix merged them using highest takes priority, meaning whichever source was sending the brighter value won, and pushed the result to the decoders. That made the handoff instant. Black out one system and the other has the room. A video clip on the ceiling could slice across the main screens, override the console colors, and drive every pixel in the building at once.

I got a little ambitious with the control surface. I installed a 65-inch touchscreen running OSC Pilot for routing and live previews. It technically worked. Live operation under pressure is a different beast, and after a few months the operators ripped the screen out and went back to MIDI controllers.

I tore the mapping down and rebuilt it six times before all three systems talked to each other clean. Each rebuild meant a fresh Resolume advanced layout, a new canvas size and orientation for the enormous segmented display, re-adjusting Madrix for the pixels, and repatching the lighting on the Hog. Every pass taught me a new trick. My test was always the same: one diagonal line, slowed way down. I would trigger it and watch the ceiling, the back wall, and the pixels to see whether the line stayed one line as it dragged across all of them.

## Specifications

#### FIXTURES & FX

**Beam (x144)**  
*PD60 • LED • beam 4° • 60W • RGBW • infinite pan & tilt*

**Spot (x12)**  
*LSM150 • LED • spot 15° • 150W • pan 520° • tilt 270° • 7 colors + white • 6 static gobos • 6 rotating gobos • 3 facet prism*

**Wash (x40)**  
*WFP12 • LED • wash 35° • 280W • RGBWA+UV*

**Hazer (x2)**  
*Radiance Hazer • DMX • 120Vac • 500W*

#### PIXELS & DISPLAY

**Dancefloor Pixel Pillars (x10)**  
*x8 + 4m • RGBW (6000k) • 60/m • 20px/m*

**WiFi VIP Pixel Tables (x32)**  
*2.1m • RGBW (6000k) • 60/m • 20px/m*

**Ceiling Screen (x1)**  
*3.5m x 23m • P4.81 • 728 x 4784*

**DJ Booth Screen (x1)**  
*7m x 1.5m • P4.81 • 1456 x 312*

**Marquee Left Screen (x1)**  
*14m x 1m • P4.81 • 2912 x 208*

**Marquee Right Screen (x1)**  
*18m x 1m • P4.81 • 3744 x 208*

**Monolith Screens (x1)**  
*1.5m x 3m (x2) • P4.81 • 312 x 624 (x2)*

## Gallery

- Video: [Temple SF — Systems project, image 1 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-vid-6d9c52.mp4)
- Image: [Temple SF — Systems project, image 2 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-19b882.webp)
- Video: [Temple SF — Systems project, image 3 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-vid-32a61b.mp4)
- Video: [Temple SF — Systems project, image 4 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-vid-2ad86e.mp4)
- Video: [Temple SF — Systems project, image 5 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-vid-2432ff.mp4)
- Video: [Temple SF — Systems project, image 6 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-vid-5d4c34.mp4)
- Image: [Temple SF — Systems project, image 7 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-5601f4.webp)
- Image: [Temple SF — Systems project, image 8 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-511f5a.webp)
- Image: [Temple SF — Systems project, image 9 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-d516ba.webp)
- Image: [Temple SF — Systems project, image 10 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-0bee5f.webp)
- Video: [Temple SF — Systems project, image 11 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-vid-ba5554.mp4)
- Video: [Temple SF — Systems project, image 12 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-vid-706fe4.mp4)
- Image: [Temple SF — Systems project, image 13 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-c8ae17.webp)
- Image: [Temple SF — Systems project, image 14 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-2b1fd2.webp)
- Image: [Temple SF — Systems project, image 15 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-f103e9.webp)
- Image: [Temple SF — Systems project, image 16 of 16](https://elusid108.github.io/portfolio-media-2/media/Integration/Temple%20SF/Temple-SF-img-e484e7.webp)

## Related projects

- [Immersive Dance Lighting Rig](https://chrismoore.me/projects/immersive-dance-lighting-rig/)
- [Immersive Video Layer](https://chrismoore.me/projects/immersive-video-layer/)
- [Immersive Lighting Layer](https://chrismoore.me/projects/immersive-lighting-layer/)
- [Immersive Dance Floor Pillars](https://chrismoore.me/projects/immersive-dance-floor-pillars/)
- [WiFi VIP Tables](https://chrismoore.me/projects/wifi-vip-tables/)
- [Glass VIP Wall](https://chrismoore.me/projects/glass-vip-wall/)
- [LED Pixel Panel](https://chrismoore.me/projects/led-pixel-panel/)
- [LED Video Panel Service](https://chrismoore.me/projects/led-video-panel-service/)
- [Lighting & SFX Service](https://chrismoore.me/projects/lighting-and-sfx-service/)
