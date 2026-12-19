# TangiPix

> Photo in, bead-curtain schematic out, with a bill of materials and numbered squares for hand sorting. Test subject: the Mona Lisa in neon.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Software
- Skills and tools: TypeScript, React, Vite
- Status: work in progress
- Page: https://chrismoore.me/projects/tangipix/

## About the project

Bead curtains and stacked-brick images were the goal, and I had no way to plan either one. Taking a photo and forcing it into a handful of physical colors sounds simple. It is not. So I built the planner first.

You drop a photo in, lock it to a grid, and map the cells to whatever inventory of colors you actually have. The engine reduces the image into that strict color space. Because real inventory never matches a photo cleanly, I built a few different rendering options to choose between. The heavy math, k-means clustering in particular, would normally freeze the tab, so I pushed it into a Web Worker. The first real test was forcing the Mona Lisa into a neon rainbow palette. It came back as a PDF schematic with a bill of materials and numbered squares for hand sorting.

I have not built the bead curtain yet, though it is still a good first project for it. The real destination is bigger. I want to build one of those marble picture machines that drops colored marbles down a series of columns to form an image, then clears it and starts over. TangiPix is the engine that will tell it what to drop.

## Specifications

#### SOFTWARE & STACK

**Framework**  
*React 19.1*

**Language**  
*TypeScript ~5.9*

**Build**  
*Vite 6.4*

**Styling**  
*Custom CSS*

**Deploy**  
*GitHub Pages*

## Links

- [Launch the app](https://elusid108.github.io/TangiPix/)
- [Source code on GitHub](https://github.com/Elusid108/TangiPix)

## Downloads

- [monalisa_rainbow.pdf](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/files/monalisa_rainbow.pdf)

## Gallery

- Image: [TangiPix — Software project, image 1 of 8](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/TangiPix-img-78f141.webp)
- Image: [TangiPix — Software project, image 2 of 8](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/TangiPix-img-6220a5.webp)
- Image: [TangiPix — Software project, image 3 of 8](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/TangiPix-img-4df806.webp)
- Image: [TangiPix — Software project, image 4 of 8](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/TangiPix-img-cae909.webp)
- Image: [TangiPix — Software project, image 5 of 8](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/TangiPix-img-47c003.webp)
- Image: [TangiPix — Software project, image 6 of 8](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/TangiPix-img-eb535b.webp)
- Image: [TangiPix — Software project, image 7 of 8](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/TangiPix-img-f3cc11.webp)
- Image: [TangiPix — Software project, image 8 of 8](https://elusid108.github.io/portfolio-media-2/media/Apps/TangiPix/TangiPix-img-355ab2.webp)
