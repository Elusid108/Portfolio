# CharGen.AI

> The vision model kept rendering muscle definition straight through the shirt.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Software
- Skills and tools: React, TypeScript, LLM Integration
- Status: work in progress
- Page: https://chrismoore.me/projects/chargen-ai/

## About the project

The end goal is a fully generative tabletop RPG. I want a player to sit down, generate a character with as much or as little detail as they feel like putting in, and come away with a persona that is actually theirs. Character generation was the first piece I could build.

I started it in Gemini Canvas and the app rotted once the file hit a thousand lines. The interface just broke. I moved it to Cursor and split it into modules, and once it compiled, the model started fighting me on basic logic. The vision pipeline could not handle clothing layers. Describe muscle definition and it rendered bare skin straight through the shirt. I fixed the bleed by looping reference images back through the image model to enforce a consistent outfit.

It runs in two directions now. Dial in conditional attributes and it generates a structured profile with artwork, or feed it reference art and the vision model extracts the physical data. Everything saves in the browser. The next step is generating 3D models from the character art so players can print their miniatures and carry the same character into virtual play.

## Specifications

#### SOFTWARE & STACK

**Framework**  
*React 18*

**Language**  
*JavaScript*

**Build**  
*Vite 6*

**Styling**  
*Tailwind CSS*

**State**  
*Zustand*

**AI**  
*Google Gemini (text / vision / native image) • Imagen*

**Storage**  
*IndexedDB*

**Export**  
*JSZip*

**Deploy**  
*GitHub Pages*

## Links

- [Launch the app](https://elusid108.github.io/CharGen.AI/)
- [Source code on GitHub](https://github.com/Elusid108/CharGen.AI)

## Gallery

- Image: [CharGen.AI — Software project, image 1 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-6aa360.webp)
- Image: [CharGen.AI — Software project, image 2 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-163816.webp)
- Image: [CharGen.AI — Software project, image 3 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-f7f947.webp)
- Image: [CharGen.AI — Software project, image 4 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-d00041.webp)
- Image: [CharGen.AI — Software project, image 5 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-b23524.webp)
- Image: [CharGen.AI — Software project, image 6 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-816af3.webp)
- Image: [CharGen.AI — Software project, image 7 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-944d5c.webp)
- Image: [CharGen.AI — Software project, image 8 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-e21e25.webp)
- Image: [CharGen.AI — Software project, image 9 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-0c50f7.webp)
- Image: [CharGen.AI — Software project, image 10 of 10](https://elusid108.github.io/portfolio-media-3/media/Apps/CharGen.AI/CharGen-AI-img-9e99e3.webp)
