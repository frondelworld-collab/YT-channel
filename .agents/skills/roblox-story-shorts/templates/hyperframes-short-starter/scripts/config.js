// Single source of truth for switching between "@Wuiby" (1080x1440 3:4)
// and "@ItsBaseplate" (720x1280 9:16) aesthetic presets inside the starter.
export const MODE = "wuiby"; // "wuiby" | "baseplate"
export const IS_BASEPLATE = MODE === "baseplate";
export const FRAME_WIDTH = IS_BASEPLATE ? 720 : 1080;
export const FRAME_HEIGHT = IS_BASEPLATE ? 1280 : 1440;

export const SPEAKERS_BASEPLATE = {
  narrator: "#FFFFFF",
  monster: "#F5CEB0",
  crowd: "#93E0F5",
  mom: "#F1AFC9",
  protagonist: "#FAF97F"
};
