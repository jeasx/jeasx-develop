import jsonScript from "../@helpers/jsonScript";

/**
 * The document of the preview. The page passes it to the "srcdoc" of a sandboxed iframe, never
 * to a URL: opened directly, it would run with all rights of this site.
 *
 * The iframe has the attribute sandbox="allow-scripts", which gives the document an origin of its
 * own: it can't read the cookies or the storage of this site, nor touch the page around it.
 * Never add "allow-same-origin", as both together lift the restrictions. On top of that, the
 * policy blocks all requests, except for the two scripts of the playground.
 *
 * Two things are still possible: scripts in the markup can load another page into the iframe, or
 * block it with an endless loop. That's fine for code visitors write themselves. Code of somebody
 * else, e.g. from a shared link, should never run without asking first.
 *
 * @param {{ frame: string, worker: string, code: string }} props
 *   - frame, worker: absolute URLs of the scripts
 *   - code: compiled code of the visitor
 */
export default function Sandbox({ frame, worker, code }) {
  const policy = [
    "default-src 'none'",
    // The code comes from the visitor, so it needs eval and may write inline scripts itself.
    `script-src ${frame} ${worker} 'unsafe-inline' 'unsafe-eval'`,
    "worker-src blob:",
    "style-src 'unsafe-inline'",
    "img-src data:",
    "font-src data:",
    "media-src data:",
    "base-uri 'none'",
    "form-action 'none'",
  ];
  return (
    <>
      <meta charset="utf-8" />
      <meta http-equiv="Content-Security-Policy" content={policy.join("; ")} />
      <script type="application/json" id="config">
        {jsonScript({ worker, code })}
      </script>
      <script src={frame}></script>
    </>
  );
}
