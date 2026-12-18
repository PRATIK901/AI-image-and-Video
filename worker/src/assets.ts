import path from "node:path";

/**
 * worker/assets: the bundled fonts (assets/fonts) and emoji pictures (assets/emoji). The
 * bundle runs from worker/dist, so they sit one folder up (the same in the Docker image).
 */
export const ASSETS_DIR = path.resolve(__dirname, "../assets");
