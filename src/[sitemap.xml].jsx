import { html } from "jsx-async-runtime";
import sitemap from "./sitemap.json";

/**
 * @param {import("./types").RouteProps} props
 */
export default function ({ reply }) {
  this.jsxXML = true;
  reply.type("text/xml; charset=utf-8");
  return (
    <>
      {html(/* xml */ `<?xml version="1.0" encoding="UTF-8"?>`)}
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        {/* The overview page isn't part of sitemap.json, as it lists the examples. */}
        <url>
          <loc>https://expo.jeasx.dev/</loc>
        </url>
        {sitemap
          .flatMap(({ topics }) => topics)
          .map(({ links }) =>
            links
              .filter(({ path }) => path !== "/sitemap.xml")
              .map(({ path }) => (
                <url>
                  <loc>https://expo.jeasx.dev{path}</loc>
                </url>
              )),
          )}
      </urlset>
    </>
  );
}
