# LithoPalletGen

> Surface texture broke a single-pixel eyedropper, so I wrote a client-side sampler to average colors from physical filament swatches.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Software
- Skills and tools: JavaScript
- Page: https://chrismoore.me/projects/lithopalletgen/

## About the project

The sunflower field print is also why I bought a second AMS. Cyan, magenta, yellow and white kept turning our faces maroon. The layer thickness killed the light before the mix could land on anything that looked like skin. More filaments would fix it, but only if I could measure exactly what each one did at each thickness.

So I printed a grid of swatches for every filament, stepped from thin to thick, set them on a light panel, and photographed the whole thing. Reading the photo was the hard part. Printed plastic has surface texture, and a single-pixel eyedropper landed on a ridge or a valley and gave a different answer every time. I wrote an area-averaging sampler that aggregates up to 256 pixels per swatch to find the true color. Collapsible palette sets keep multiple materials straight, and the result exports as a JSON file that LithoLab reads directly.

It is vanilla JavaScript with zero dependencies and runs in the browser. It is the reason the two dozen lithophanes since the sunflower print have skin tones instead of maroon.

## Specifications

#### SOFTWARE & STACK

**Language**  
*vanilla javascript*

**Build**  
*no-build*

**Engine**  
*canvas API (pixel averaging)*

**Storage**  
*IndexedDB • localstorage*

**Export**  
*PIXEstl JSON (HSL/Hex)*

**Deploy**  
*github pages*

## Links

- [Launch the app](https://elusid108.github.io/LithoPalletGen/)
- [Source code on GitHub](https://github.com/Elusid108/LithoPalletGen)

## Downloads

- [0.05mm Calibrated pallet file](https://elusid108.github.io/portfolio-media-1/media/Apps/LithoPalletGen/files/0.05mm_10layer_9%20colors.json): 9 color calibrated .json file for LithoLab to 0.05mm layer height increments for use with a 0.2mm nozzle
- [(0.2mm) 0.05mm swatch](https://elusid108.github.io/portfolio-media-1/media/Apps/LithoPalletGen/files/(0.2mm)%200.05mm%20swatch.zip): A 2 material color swatch model to be printed with 0.2mm nozzle and 0.05mm layer height at 100% infill.

## Gallery

- Image: [LithoPalletGen — Software project, image 1 of 2](https://elusid108.github.io/portfolio-media-1/media/Apps/LithoPalletGen/LithoPalletGen-img-0119d2.webp)
- Image: [LithoPalletGen — Software project, image 2 of 2](https://elusid108.github.io/portfolio-media-1/media/Apps/LithoPalletGen/LithoPalletGen-img-a40814.webp)

## Related projects

- [LithoLab](https://chrismoore.me/projects/litholab/)
