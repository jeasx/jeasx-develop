/** @jsxImportSource react */
import { hydrateRoot } from "react-dom/client";
import COMPONENTS from "./$components";

document.querySelectorAll("[data-component]").forEach((target) => {
  if (target instanceof HTMLElement) {
    const name = target.dataset.component;
    // Only own keys, so names like "toString" don't pick up inherited functions.
    if (Object.hasOwn(COMPONENTS, name)) {
      const Component = COMPONENTS[name];
      const props = target.dataset.props ? JSON.parse(target.dataset.props) : {};
      // The server rendered the same markup, so React only attaches its event handlers.
      hydrateRoot(target, <Component {...props} />);
    }
  }
});
