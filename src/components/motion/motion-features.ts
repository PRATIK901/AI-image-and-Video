import { domAnimation } from "motion/react";

// The animation features <m.div> needs (animate, exit, variants, hover / tap / in-view).
// Its own file, so MotionProvider can download it after the page has shown. Layout and drag
// animations would need `domMax` instead: we use neither.
export default domAnimation;
