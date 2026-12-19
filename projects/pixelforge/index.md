# PixelForge

> Pick a category, roll the dice, type nothing. It kept producing the same pose until I found I was feeding old prompts back into the context.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Software
- Skills and tools: React, TypeScript, LLM Integration
- Status: work in progress
- Page: https://chrismoore.me/projects/pixelforge/

## About the project

This one exists purely for fun. I am fascinated by how these models think, and I wanted to see how far off the rails I could push an image generator without typing anything. So I put a language model in front of it. You pick a category, roll the dice, and the model hallucinates an abstract prompt before any image rendering starts.

Early on it fell into a rut. Every character came back in the same pose, run after run. It turned out I was accidentally feeding the previous prompts back into the new context, so the model was quietly agreeing with itself. I isolated the client-side state so the app forgets every old generation between runs. Even with a clean slate, individual models drift toward their own habits, so I added a switch to route prompts across different versions and break the convergence.

The whole session history lives in the browser. I roll the dice, see what comes out, and roll again.

## Specifications

#### SOFTWARE & STACK

**Framework**  
*React 18*

**Language**  
*TypeScript*

**Build**  
*Vite*

**Styling**  
*Tailwind CSS*

**State**  
*Zustand*

**AI**  
*Google Gemini (text) • Google Imagen (image)*

**Storage**  
*IndexedDB • localStorage*

**Export**  
*JSZip*

**Deploy**  
*GitHub Pages*

## Links

- [Launch the app](https://elusid108.github.io/PixelForge-AI/)
- [Source code on GitHub](https://github.com/Elusid108/PixelForge-AI)

## Gallery

- Image: [PixelForge — Software project, image 1 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-89d12a.webp)
- Image: [PixelForge — Software project, image 2 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-607a6c.webp)
- Image: [PixelForge — Software project, image 3 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-1db62c.webp)
- Image: [PixelForge — Software project, image 4 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-ad1cc4.webp)
- Image: [PixelForge — Software project, image 5 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-e80f10.webp)
- Image: [PixelForge — Software project, image 6 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-dd4cc8.webp)
- Image: [PixelForge — Software project, image 7 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-a1f5eb.webp)
- Image: [PixelForge — Software project, image 8 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-ef2db9.webp)
- Image: [PixelForge — Software project, image 9 of 9](https://elusid108.github.io/portfolio-media-2/media/Apps/PixelForge/PixelForge-img-283bed.webp)
