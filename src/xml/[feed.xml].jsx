import { html } from "jsx-async-runtime";
import { POSTS } from "./data";

const SITE = "https://expo.jeasx.dev";

/**
 * A real RSS feed, rendered with the same JSX as HTML pages.
 * <link> is a void HTML tag, but keeps its URL as it has children.
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ reply }) {
  reply.type("application/rss+xml; charset=utf-8");
  return (
    <>
      {html(`<?xml version="1.0" encoding="UTF-8"?>`)}
      <rss version="2.0">
        <channel>
          <title>Jeasx Expo</title>
          <link>{SITE}/xml</link>
          <description>Demo feed rendered with JSX</description>
          {POSTS.map(({ slug, title, date, summary }) => (
            <item>
              <title>{title}</title>
              <link>{`${SITE}/xml#${slug}`}</link>
              <guid isPermaLink="true">{`${SITE}/xml#${slug}`}</guid>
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
