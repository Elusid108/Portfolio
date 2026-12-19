# IdeaForge.AI

> Raw thoughts go in. The model interviews you about the gaps, then hands back an execution plan, a budget, and a task list.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Software
- Skills and tools: React, TypeScript, LLM Integration, Google Drive API
- Status: work in progress
- Page: https://chrismoore.me/projects/ideaforge-ai/

## About the project

Ideas do not survive contact with criticism, including mine. Most of them get shot down before they have enough shape to defend themselves. I built a place to hold them until they do.

Raw thoughts go in and get tagged. When one shows promise, you promote it to a brainstorm, and the model runs an interview to pull out the details you have not thought about yet. From there it compiles an execution strategy, an expense tracker, and a task list. I prototyped the workflow in Notion first, then rebuilt it on Lovable with a Supabase database. Both meant a monthly subscription for something I use a few times a week, so I stripped the cloud database out and wired the front end straight into Google Sheets and Drive, with a data layer that handles offline edits.

So far I have only run it backwards. I fed it several finished projects, LithoLab among them, to see whether the plans it produced matched what I actually did. They held up well enough that I trust it. I have not yet taken a brand-new idea through it from start to finish. That is the real test.

## Specifications

#### SOFTWARE & STACK

**Framework**  
*React 18*

**Language**  
*TypeScript*

**Build**  
*Vite (SWC)*

**Styling**  
*Tailwind CSS • Radix UI*

**State**  
*Zustand*

**AI**  
*Google Gemini*

**Cloud**  
*Google Drive API • Google Sheets API*

**Testing**  
*Vitest*

**Deploy**  
*GitHub Pages*

## Links

- [Launch the app](https://elusid108.github.io/IdeaForge-AI/)
- [Source code on GitHub](https://github.com/Elusid108/IdeaForge-AI)

## Gallery

- Image: [IdeaForge.AI — Software project, image 1 of 3](https://elusid108.github.io/portfolio-media-1/media/Apps/IdeaForge.AI/IdeaForge-AI-img-3c4731.webp)
- Image: [IdeaForge.AI — Software project, image 2 of 3](https://elusid108.github.io/portfolio-media-1/media/Apps/IdeaForge.AI/IdeaForge-AI-img-956569.webp)
- Image: [IdeaForge.AI — Software project, image 3 of 3](https://elusid108.github.io/portfolio-media-1/media/Apps/IdeaForge.AI/IdeaForge-AI-img-43c4c0.webp)
