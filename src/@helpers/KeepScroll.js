import { html } from "jsx-async-runtime";

/**
 * Keeps the scroll position when a link or a form loads the same page again, e.g. with another
 * query. Reloads and the back button need no help, as browsers restore the position themselves.
 *
 * Place it inside or after the element with the links and forms, as early as possible: the
 * position is restored as soon as the browser gets there, even while the page is streaming.
 *
 * Inline on purpose: a module script only runs once the whole page has arrived, so the page
 * would show up at the top first, and a view transition would start there. Safari ignores a
 * position set before its first layout, and a streaming document may still be too short for it.
 * So the height is reserved and the position applied on every frame until the page is loaded,
 * unless the visitor starts scrolling.
 *
 * Without JavaScript, the page opens at the top. A link or the action of a form can name an
 * anchor like "?page=2#list" for this case: the script removes it, so the browser doesn't
 * scroll there.
 *
 * @param {{ within: string }} props Selector of the element with the links and forms. All of its
 *   links and forms have to lead to the same page, except for those which open in a new tab.
 */
export default function KeepScroll({ within }) {
  return html(/*js*/ `<script>
(() => {
  const within = ${JSON.stringify(within)};
  const key = "keep-scroll " + within;
  const element = document.querySelector(within);
  const save = () => {
    try {
      sessionStorage.setItem(key, String(scrollY));
    } catch {
      // Storage can be blocked, e.g. in private windows: then the page opens at the top.
    }
  };
  element.addEventListener("submit", (event) => {
    const form = event.target;
    if (form.getAttribute("target") !== "_blank") {
      if (form.hasAttribute("action")) {
        form.setAttribute("action", form.getAttribute("action").split("#")[0]);
      }
      save();
    }
  });
  element.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    const newTab = event.metaKey || event.ctrlKey || event.shiftKey || link?.target === "_blank";
    if (link && !newTab) {
      link.hash = "";
      save();
    }
  });

  let y = null;
  try {
    y = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
  } catch {}
  if (y === null) {
    return;
  }
  y = Number(y);
  const root = document.documentElement;
  root.style.minHeight = y + innerHeight + "px";
  let active = true;
  const events = ["wheel", "touchstart", "keydown"];
  const stop = () => {
    active = false;
    root.style.minHeight = "";
    events.forEach((type) => removeEventListener(type, stop));
  };
  events.forEach((type) => addEventListener(type, stop, { passive: true }));
  const apply = () => {
    if (!active) {
      return;
    }
    if (Math.abs(scrollY - y) > 1) {
      scrollTo({ top: y, behavior: "instant" });
    }
    requestAnimationFrame(apply);
  };
  apply();
  // Keep it a moment after loading, Safari may reset the position once more.
  addEventListener("load", () => setTimeout(() => active && stop(), 100));
})();
</script>`);
}
