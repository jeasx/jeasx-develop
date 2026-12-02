import { html } from "jsx-async-runtime";

/**
 * Keeps the page where it was when a control is clicked. Without JavaScript, the "#studio"
 * anchor brings the reloaded page back to the image instead.
 *
 * Inline on purpose: it runs while the image is still streaming, unlike a module script,
 * which only runs once the whole page has arrived. Safari ignores a scroll position set
 * before its first layout, and the streaming document may still be too short for it, so the
 * position is reserved and applied on every frame until the page is loaded, unless the user
 * starts scrolling.
 */
export default function KeepScroll() {
  return html(/*js*/ `<script>
(() => {
  const key = "raytracer-scroll";
  document.querySelector(".rt-bar").addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link) {
      return;
    }
    event.preventDefault();
    try {
      sessionStorage.setItem(key, String(scrollY));
    } catch {}
    location.href = link.href.split("#")[0];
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
      scrollTo(0, y);
    }
    requestAnimationFrame(apply);
  };
  apply();
  addEventListener("load", () => setTimeout(() => active && stop(), 100));
})();
</script>`);
}
