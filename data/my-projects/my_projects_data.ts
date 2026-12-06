import type { Project } from "../../types/domain";

/**
 * Projects shown on the timeline, newest first. `link` is optional: several
 * entries have no public URL.
 */
export const my_projects_data: Project[] = [
  {
    title: "Fancy Portfolio",
    description:
      "Used to be my portfolio. It is made using NextJS, TailwindCSS and GSAP for animation.",
    link: "https://chaudharysubash.vercel.app/",
  },
  {
    title: "Pex Wall",
    description:
      "My first medium project was about making wallpaper app. It uses pexels API to fetch images. This app was made using Flutter.",
  },
  {
    title: "Personal Site",
    description:
      "ChaudharySubash.com.np is my personal website made by using ReactJS, TailwindCSS, and GraphCMS for content management.",
  },
  {
    title: "AI Radio",
    description:
      "This is the simplest app built by using Flutter. This app simply shows and plays different radio stations, mainly a song.",
  },
  {
    title: "Speech 2 Text",
    description:
      "This app simply writes text by just speaking into the microphone.",
  },
];
