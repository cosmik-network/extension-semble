/**
 * Paints annotation strokes through the CSS Custom Highlight API: nothing is
 * added to the page's DOM, the browser draws them under the text, and they
 * follow reflows and scrolling on their own. `::highlight()` rules only
 * apply from the page's own stylesheets, so a `<style>` in its head carries
 * them: unlike an adopted sheet it works from Firefox's content-script
 * sandbox (margin's extension does the same), and a page resetting
 * `adoptedStyleSheets` can't drop it.
 *
 * A highlight can only set colours and text decorations, not the reader's
 * gradient bar, so the low marker stroke is a thick underline just under the
 * baseline, clear of the letters (descenders cross it, painted over it).
 */

const MINE = "semble-mine";
const OTHERS = "semble-others";
const MINE_ACTIVE = "semble-mine-active";
const OTHERS_ACTIVE = "semble-others-active";

// The reader's colours: yours, then only other people's, light then dark
const COLORS = {
  light: {
    mine: { stroke: "#ffe066", fill: "#fff3bf" },
    others: { stroke: "#bfe4fa", fill: "#d0ebff" },
  },
  dark: {
    mine: { stroke: "rgb(255 224 102 / 0.45)", fill: "rgb(255 224 102 / 0.18)" },
    others: {
      stroke: "rgb(116 192 252 / 0.45)",
      fill: "rgb(116 192 252 / 0.18)",
    },
  },
};

const stroke = (color: string) =>
  `text-decoration: underline 0.13em ${color};
   text-underline-offset: 0.08em;
   text-decoration-skip-ink: none;`;

function css(scheme: "light" | "dark") {
  const colors = COLORS[scheme];
  return `
    ::highlight(${MINE}) { ${stroke(colors.mine.stroke)} }
    ::highlight(${OTHERS}) { ${stroke(colors.others.stroke)} }
    ::highlight(${MINE_ACTIVE}) {
      background-color: ${colors.mine.fill};
      ${stroke(colors.mine.stroke)}
    }
    ::highlight(${OTHERS_ACTIVE}) {
      background-color: ${colors.others.fill};
      ${stroke(colors.others.stroke)}
    }
  `;
}

export const canHighlight = () =>
  typeof CSS !== "undefined" &&
  "highlights" in CSS &&
  typeof Highlight !== "undefined";

let style: HTMLStyleElement | undefined;
/** Puts the `<style>` back when the page takes it out, between paints. */
let styleGuard: MutationObserver | undefined;

/** The page's luminance decides the palette, not the OS: pages pick their own. */
function isDarkPage(): boolean {
  for (const element of [document.body, document.documentElement]) {
    if (!element) continue;
    const match = getComputedStyle(element).backgroundColor.match(
      /rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/,
    );
    if (!match) continue;
    const alpha = match[4] === undefined ? 1 : Number(match[4]);
    if (alpha < 0.5) continue; // transparent: the element behind decides
    const [r = 255, g = 255, b = 255] = [match[1], match[2], match[3]].map(
      Number,
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
  }
  return false;
}

/** The rules' `<style>`, put back on each paint if the page removed it. */
function ensureStyle(): void {
  const text = css(isDarkPage() ? "dark" : "light");
  style ??= document.createElement("style");
  if (style.textContent !== text) style.textContent = text;
  if (style.isConnected) return;
  const parent = document.head ?? document.documentElement;
  parent.append(style);
  styleGuard?.disconnect();
  styleGuard = new MutationObserver(() => {
    if (style && !style.isConnected) parent.append(style);
  });
  styleGuard.observe(parent, { childList: true });
}

export interface PaintedGroup {
  id: string;
  isMine: boolean;
  range: Range;
}

/**
 * Paints every group's stroke; the active ones (hovered, or with their card
 * open) also get a light fill, like a hovered link in the reader.
 */
export function paintHighlights(
  groups: PaintedGroup[],
  activeIds: readonly string[],
): void {
  if (!canHighlight()) return;
  ensureStyle();
  const sets = {
    [MINE]: new Highlight(),
    [OTHERS]: new Highlight(),
    [MINE_ACTIVE]: new Highlight(),
    [OTHERS_ACTIVE]: new Highlight(),
  };
  // Overlaps were merged into one group, but an active stroke must still
  // win over a plain one wherever the two touch
  sets[MINE_ACTIVE].priority = 1;
  sets[OTHERS_ACTIVE].priority = 1;
  for (const group of groups) {
    const isActive = activeIds.includes(group.id);
    const name = group.isMine
      ? isActive
        ? MINE_ACTIVE
        : MINE
      : isActive
        ? OTHERS_ACTIVE
        : OTHERS;
    sets[name].add(group.range);
  }
  for (const [name, highlight] of Object.entries(sets)) {
    CSS.highlights.set(name, highlight);
  }
}

export function clearHighlights(): void {
  if (!canHighlight()) return;
  for (const name of [MINE, OTHERS, MINE_ACTIVE, OTHERS_ACTIVE]) {
    CSS.highlights.delete(name);
  }
  styleGuard?.disconnect();
  styleGuard = undefined;
  style?.remove();
}
