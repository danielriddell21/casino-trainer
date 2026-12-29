/* The arcade's own drawings, as SVG: the player, a chip with legs, and what is found on the way. Shown as they are with {@html}, or painted on a canvas */
const svg = (x: number, y: number, w: number, h: number, inside: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${inside}</svg>`;

const CREAM = '#f4efe1';
const INK = '#1b1b1f';
const limb = (d: string) => `<path d="${d}" fill="none" stroke="${CREAM}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const shoe = (x: number, y: number, turn: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="11" ry="6.5" fill="#e0bf63" stroke="#2a1f05" stroke-width="2" transform="rotate(${turn} ${x} ${y})"/>`;

/* run and run2 are the two steps of a run, seen from behind. The others face us */
export type Pose = 'run' | 'run2' | 'jump' | 'trip' | 'roll';

const LIMBS: Record<Pose, string> = {
  run: limb('M-14 34L-18 54L-8 66') + shoe(-6, 68, -8) + limb('M14 34L20 48L14 56') + shoe(15, 58, 30) + limb('M-36 4L-52 14L-46 28M36 4L52 -4L48 -20'),
  run2: limb('M14 34L18 54L8 66') + shoe(6, 68, 8) + limb('M-14 34L-20 48L-14 56') + shoe(-15, 58, -30) + limb('M36 4L52 14L46 28M-36 4L-52 -4L-48 -20'),
  jump: limb('M-12 34L-28 46L-20 56') + shoe(-20, 58, 20) + limb('M12 34L28 42L36 52') + shoe(38, 54, 30) + limb('M-34 -8L-50 -24M34 -8L50 -26'),
  trip: limb('M-14 34L-34 48') + shoe(-40, 50, -40) + limb('M14 34L30 52') + shoe(36, 56, 40) + limb('M-34 -4L-56 -16M34 -4L56 -20'),
  roll: '',
};
const EDGE = [0, 45, 90, 135, 180, 225, 270, 315]
  .map(a => `<rect x="-5" y="-38" width="10" height="9" fill="#fff" transform="rotate(${a})"/>`)
  .join('');
const SPADE = 'M0 -14C-5 -5 -14 -1 -14 6C-14 13 -5 14 -2 9L-5 17L5 17L2 9C5 14 14 13 14 6C14 -1 5 -5 0 -14Z';
const SMILE =
  `<g fill="${INK}"><circle cx="-8" cy="-4" r="5"/><circle cx="10" cy="-4" r="5"/></g><g fill="#fff"><circle cx="-6" cy="-6" r="1.7"/><circle cx="12" cy="-6" r="1.7"/></g>` +
  `<path d="M-8 9Q1 18 12 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const OUCH =
  `<path d="M-14 -6l8 8m0 -8l-8 8M6 -6l8 8m0 -8l-8 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><ellipse cy="13" rx="6" ry="7" fill="${INK}"/>`;

/* the player: 130 wide, 130 high, with his middle at 65, 53 and his feet at 128. colour: friends will each have their own */
export function heroArt(pose: Pose, colour = '#c62835') {
  let front = SMILE;
  if (pose.startsWith('run')) front = `<path d="${SPADE}" fill="${colour}"/>`;
  if (pose === 'trip') front = OUCH;
  return svg(-65, -53, 130, 130,
    `${LIMBS[pose]}<circle r="38" fill="${colour}" stroke="#0008" stroke-width="2.5"/>${EDGE}` +
    `<circle r="25" fill="#f7efe1" stroke="${colour}" stroke-width="1.5"/>${front}`);
}

/* something to pick up, 30 by 30. It is worth points: money is always written as £ */
export const coinArt = () => svg(-15, -15, 30, 30,
  '<ellipse rx="11" ry="13.5" fill="#f1c94f" stroke="#8a6413" stroke-width="2.4"/><ellipse rx="6" ry="8" fill="none" stroke="#a87c1c" stroke-width="2"/>');

/* a drawing for a canvas: 2.5 times its size, so it stays sharp. Nothing is painted until it is ready, which takes a moment */
export function sprite(art: string) {
  const img = new Image();
  const [w, h] = [/width="([\d.]+)"/, /height="([\d.]+)"/].map(find => Number((find.exec(art) as RegExpExecArray)[1]));
  const size = (k: number) => ` width="${w * k}" height="${h * k}"`;
  img.src = `data:image/svg+xml,${encodeURIComponent(art.replace(size(1), size(2.5)))}`;
  /* x and y: where the middle of its foot goes */
  return (c: CanvasRenderingContext2D, x: number, y: number, size: number, turn = 0) => {
    if (!img.complete) return;
    c.save();
    c.translate(x, y - (h * size) / 2);
    c.rotate(turn);
    c.drawImage(img, (-w * size) / 2, (-h * size) / 2, w * size, h * size);
    c.restore();
  };
}
