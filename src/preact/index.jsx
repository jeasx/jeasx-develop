/** @jsxImportSource preact */
import { render } from "preact";
import COMPONENTS from "./$components";

document.querySelectorAll("[data-component]").forEach((target) => {
  if (target instanceof HTMLElement) {
    const name = target.dataset.component;
    // Only own keys, so names like "toString" don't pick up inherited functions.
    if (Object.hasOwn(COMPONENTS, name)) {
      const Component = COMPONENTS[name];
      const props = target.dataset.props ? JSON.parse(target.dataset.props) : {};
      // Using render instead of hydrate to avoid hydration mismatches.
      // For single components it is fast and avoids lots of headaches.
      render(<Component {...props} />, target);
    }
  }
});
