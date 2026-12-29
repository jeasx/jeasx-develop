/**
 * Shows who answers the page: the server, or the service worker if the server is out of reach.
 * It only illustrates the status text next to it, so it is hidden from screen readers.
 *
 * The outbox has a "view-transition-name". When a page with the outbox at the service worker is
 * followed by one with the outbox at the server, the browser moves it there. No script needed.
 *
 * @param {{ worker: boolean, waiting: number }} props
 *   - worker: the service worker renders the page
 *   - waiting: number of changes the server doesn't know yet
 */
export default function NetworkMap({ worker, waiting }) {
  const outbox = (
    <span class="on-outbox" style="view-transition-name: outbox">
      <Icon>
        <path d="M3 6h18v12H3zM3 7l9 6 9-6" />
      </Icon>
      {waiting || (worker ? 0 : "✓")}
    </span>
  );

  return (
    <div class="on-map" aria-hidden="true">
      <Station label="This page">
        <path d="M3 4h18v16H3zM3 9h18M6 6.5h.01M9 6.5h.01" />
      </Station>
      <span class="on-line" />
      <Station label="Service worker" active={worker} badge={worker && outbox}>
        <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
      </Station>
      <span class={worker ? "on-line on-cut" : "on-line"} />
      <Station label="Server" active={!worker} offline={worker} badge={!worker && outbox}>
        <path d="M4 3h16v7H4zM4 14h16v7H4zM8 6.5h.01M8 17.5h.01M12 6.5h4M12 17.5h4" />
      </Station>
    </div>
  );
}

function Station({ label, active = false, offline = false, badge = undefined, children }) {
  return (
    <div class={`on-station ${active ? "on-active" : ""} ${offline ? "on-down" : ""}`}>
      <span class="on-icon">
        <Icon>{children}</Icon>
        {badge}
      </span>
      {label}
    </div>
  );
}

function Icon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {children}
    </svg>
  );
}
