import { html } from "jsx-async-runtime";
import hashedPath from "../@helpers/hashedPath";

/** The document around the shop. The page with the race has already loaded its stylesheet. */
export default function Document({ script = "", children = null }) {
  return (
    <>
      {html("<!DOCTYPE html>")}
      <html lang="en" class="shop">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width" />
          <meta name="robots" content="noindex" />
          <title>Trailhead</title>
          <link rel="stylesheet" href={hashedPath("/rendering-race/index.css")} />
          {script && <script type="module" src={script}></script>}
        </head>
        <body>{children}</body>
      </html>
    </>
  );
}
