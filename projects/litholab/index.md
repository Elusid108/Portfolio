# LithoLab

> Standard CMYK generators turn skin tones into magenta splotches, so I ported an open-source color lithophane engine to the browser.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Software
- Skills and tools: LLM Integration, TypeScript, FDM 3D Printing
- Page: https://chrismoore.me/projects/litholab/

## About the project

The first lithophane I tried to print was a photo of my partner and me in a sunflower field. I ran it through a standard CMYK generator at least half a dozen times, and every print came back with magenta splotches across our faces. Four filaments cannot make a skin tone, and the generators only output flat rectangles anyway. Photos of couples were the whole reason I wanted to do this, so the skin tones had to be right.

I ported the open-source PIXEStl engine to run in the browser and built the interface I actually wanted around it: import a photo, overlay a custom mask so the print is not stuck as a rectangle, set the filament colors and depths, and export the files. Early prints on the X1C had a persistent micro-gap along the right edge between the image and its border. It took several failed attempts to close it. The calibration tools were cluttering the main screen, so I split them out into a companion app, LithoPalletGen, that handles the color mapping.

The sunflower photo prints correctly now. At the time of writing I have printed around two dozen lithophanes through it, all from a browser tab with nothing behind it, with extra filament colors dialed in for skin. Backlit, they match the source photos.

## Links

- [Launch the app](https://elusid108.github.io/LithoLab/)
- [Source code on GitHub](https://github.com/Elusid108/LithoLab)

## Downloads

- [0.05mm Calibrated pallet file](https://elusid108.github.io/portfolio-media-3/media/Apps/LithoLab/files/0.05mm_10layer_9%20colors.json): 9 color calibrated .json file for LithoLab to 0.05mm layer height increments for use with a 0.2mm nozzle

## Gallery

- Image: [The LithoLab workspace links source image manipulation directly to physical 3D print parameters. In the main canvas, users apply custom geometric masks and adjust spatial orientation, while the sidebar controls physical dimensions, border scaling, and filament palette selection. The dual-preview engine at the bottom provides immediate feedback, displaying both a palette-accurate color rendering and a surface-texture depth map to verify print accuracy before exporting.](https://elusid108.github.io/portfolio-media-3/media/Apps/LithoLab/LithoLab-img-f923d0.webp)
- Image: [LithoLab — Software project, image 2 of 4](https://elusid108.github.io/portfolio-media-3/media/Apps/LithoLab/LithoLab-img-d37639.webp)
- Image: [LithoLab — Software project, image 3 of 4](https://elusid108.github.io/portfolio-media-3/media/Apps/LithoLab/LithoLab-img-b14435.webp)
- Image: [LithoLab — Software project, image 4 of 4](https://elusid108.github.io/portfolio-media-3/media/Apps/LithoLab/LithoLab-img-0ef368.webp)

## Related projects

- [BorderBuilder](https://chrismoore.me/projects/borderbuilder/)
- [LithoPalletGen](https://chrismoore.me/projects/lithopalletgen/)
