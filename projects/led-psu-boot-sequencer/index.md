# LED PSU Boot Sequencer

> Eighteen power supplies booting at once trip a breaker every time. Three boxes of relays stagger them five seconds apart.

- Project by: Chris Moore (https://chrismoore.me/)
- Category: Tooling
- Skills and tools: AC/DC Load Calc, Custom Fabrication, FDM 3D Printing, Power Distribution, Rapid Prototyping, SolidWorks, Assembly Design
- Page: https://chrismoore.me/projects/led-psu-boot-sequencer/

## About the project

I learned about inrush current at Tracks. A large video wall I helped install kept tripping the breakers every time the room powered up, and it took a while to figure out that the power supplies were pulling a huge spike for a fraction of a second before settling down. I have read the inrush line on every spec sheet since.

So when I needed to run eighteen power supplies for the blackout ceiling tubes, I knew what to do. Pulling more electrical circuits cost too much. Instead I built three 3D-printed sequencer boxes to stagger the load. Six supplies per box. Inside, a small power supply runs a relay board as a switch bank. Packing high-voltage lines, relays, and a nest of WAGOs into a sealed case took a few printed revisions before everything fit. Every connection uses a locking connector. Indicator LEDs on the front show which outputs are live, and status lights on the back confirm AC power.

The boxes sit on the black wall just above the rafters. Flipping the main breaker starts a cascade of relay clicks across the room, and every five to ten seconds another section of ceiling wakes up as its capacitors charge. When the cascade finishes, the whole rig runs silent.

## Specifications

#### FABRICATION & MATERIALS

**3D Printer**  
*BambuLabs • X1C*

**Black PLA+**  
*Duramic • 1.75mm*

**Indicators**  
*AC power • relay board power • output power*

#### SOFTWARE & STACK

**SolidWorks 2022**

## Gallery

- Image: [LED PSU Boot Sequencer — Tooling project, image 1 of 7](https://elusid108.github.io/portfolio-media-3/media/Fabrication/LED%20PSU%20Boot%20Sequencer/LED-PSU-Boot-Sequencer-img-c72086.webp)
- Image: [LED PSU Boot Sequencer — Tooling project, image 2 of 7](https://elusid108.github.io/portfolio-media-3/media/Fabrication/LED%20PSU%20Boot%20Sequencer/LED-PSU-Boot-Sequencer-img-c28bf2.webp)
- Image: [LED PSU Boot Sequencer — Tooling project, image 3 of 7](https://elusid108.github.io/portfolio-media-3/media/Fabrication/LED%20PSU%20Boot%20Sequencer/LED-PSU-Boot-Sequencer-img-ee6bd3.webp)
- Image: [LED PSU Boot Sequencer — Tooling project, image 4 of 7](https://elusid108.github.io/portfolio-media-3/media/Fabrication/LED%20PSU%20Boot%20Sequencer/LED-PSU-Boot-Sequencer-img-f27aac.webp)
- Image: [LED PSU Boot Sequencer — Tooling project, image 5 of 7](https://elusid108.github.io/portfolio-media-3/media/Fabrication/LED%20PSU%20Boot%20Sequencer/LED-PSU-Boot-Sequencer-img-7a2a25.webp)
- Image: [LED PSU Boot Sequencer — Tooling project, image 6 of 7](https://elusid108.github.io/portfolio-media-3/media/Fabrication/LED%20PSU%20Boot%20Sequencer/LED-PSU-Boot-Sequencer-img-0daba7.webp)
- Image: [LED PSU Boot Sequencer — Tooling project, image 7 of 7](https://elusid108.github.io/portfolio-media-3/media/Fabrication/LED%20PSU%20Boot%20Sequencer/LED-PSU-Boot-Sequencer-img-27dc77.webp)

## Related projects

- [Blackout Ceiling Tubes](https://chrismoore.me/projects/blackout-ceiling-tubes/)
