import { html } from "jsx-async-runtime";
import { POSTS } from "./data";

const SITE = "https://expo.jeasx.dev";

/**
 * A real RSS feed, rendered with XML mode.
 * Without this.jsxXML, <link> would be a void HTML tag and lose its URL.
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ reply }) {
  this.jsxXML = true;
  reply.type("application/rss+xml; charset=utf-8");
  return (
    <>
      {html(`<?xml version="1.0" encoding="UTF-8"?>`)}
      <rss version="2.0">
        <channel>
          <title>Jeasx Expo</title>
          <link>{SITE}/xml-mode</link>
          <description>Demo feed rendered with this.jsxXML = true</description>
          {POSTS.map(({ slug, title, date, summary }) => (
            <item>
              <title>{title}</title>
              <link>{`${SITE}/xml-mode#${slug}`}</link>
              <guid isPermaLink="true">{`${SITE}/xml-mode#${slug}`}</guid>
              <pubDate>{new Date(date).toUTCString()}</pubDate>
              <description>
                {html(`<![CDATA[${summary.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`)}
              </description>
            </item>
          ))}
        </channel>
      </rss>
    </>
  );
}
