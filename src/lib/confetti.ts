// A short burst of confetti over the whole page: our own small canvas, no package. It never
// blocks clicks, removes itself after a few seconds, and does nothing for reduced motion.
//   import { confetti } from "@/lib/confetti";  confetti();

const PIECES = 140;
const SECONDS = 3;
const GRAVITY = 900; // px per second²
/** Colour tokens of globals.css. */
const COLORS = ["--brand-violet", "--brand-cyan", "--success", "--warning", "--foreground"];

type Piece = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  size: number;
  angle: number;
  spin: number;
  color: string;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

export function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const { innerWidth: width, innerHeight: height } = window;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "pointer-events-none fixed inset-0 z-[60] size-full";
  context.scale(scale, scale);
  document.body.append(canvas);

  const styles = getComputedStyle(document.documentElement);
  const colors = COLORS.map((name) => styles.getPropertyValue(name).trim());

  // Two bursts from the lower corners towards the middle.
  const pieces = Array.from({ length: PIECES }, (_, index): Piece => {
    const fromLeft = index % 2 === 0;
    return {
      x: fromLeft ? 0 : width,
      y: height * 0.75,
      speedX: between(0.15, 0.95) * Math.min(width, 900) * (fromLeft ? 1 : -1),
      speedY: -between(0.6, 1.35) * Math.min(height, 900),
      size: between(6, 11),
      angle: between(0, Math.PI * 2),
      spin: between(-8, 8),
      color: colors[index % colors.length],
    };
  });

  let start: number | null = null;
  let last = 0;
  function frame(now: number) {
    // The clock starts with the first picture: in a background tab it waits for the visitor.
    start ??= last = now;
    const age = (now - start) / 1000;
    const step = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (age > SECONDS) {
      canvas.remove();
      return;
    }
    context!.clearRect(0, 0, width, height);
    context!.globalAlpha = Math.min(1, (SECONDS - age) / 0.8); // fades out at the end
    for (const piece of pieces) {
      piece.speedY += GRAVITY * step;
      piece.speedX *= 1 - 0.9 * step; // air
      piece.x += piece.speedX * step;
      piece.y += piece.speedY * step;
      piece.angle += piece.spin * step;
      context!.save();
      context!.translate(piece.x, piece.y);
      context!.rotate(piece.angle);
      context!.fillStyle = piece.color;
      context!.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
      context!.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
