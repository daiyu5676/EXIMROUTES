/**
 * Chapters of the one-scroll story (order = page order = nav order).
 * vh = the chapter's scroll range in viewport heights (from src/story/world.ts beats).
 */
export type Chapter = { id: string; navLabel: string; vh: [number, number]; hideInNav?: boolean };

export const chapters: Chapter[] = [
  { id: "top", navLabel: "Home", vh: [0, 255], hideInNav: true },
  { id: "about", navLabel: "About", vh: [255, 425] },
  { id: "partners", navLabel: "Customers", vh: [425, 530] },
  { id: "services", navLabel: "Services", vh: [530, 1000] },
  { id: "eris", navLabel: "ERIS", vh: [1000, 1160] },
  { id: "global", navLabel: "Global presence", vh: [1160, 1480] },
  { id: "contact", navLabel: "Contact", vh: [1580, 99999], hideInNav: true }, // normal section after the story (STORY_VH + 1 viewport)
];

export const STORY_VH = 1480; // the story ends on the globe; contact + footer scroll in after it

export const site = {
  name: "Exim Routes",
  email: "sales@eximroutes.in",
  linkedin: "https://www.linkedin.com/company/exim-routes",
};
