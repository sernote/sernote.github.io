import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

import images from "@/config/share-images.json";
import { createPageMetadata } from "@/lib/metadata";
import { publicFileUrl } from "@/lib/seo/urls";

it("points both metadata formats to existing static covers", () => {
  for (const [path, name] of Object.entries(images)) {
    const metadata = createPageMetadata({ path, locale: "ru", title: name, description: name });
    const local = `/media/share/${name}.jpg`;
    const url = publicFileUrl(local);
    expect(existsSync("public" + local)).toBe(true);
    expect(metadata.openGraph).toMatchObject({ images: [{ url, width: 1200, height: 630, alt: name }] });
    expect(metadata.twitter).toMatchObject({ images: [url] });
  }
});

it("uses the site image for new pages until they have dedicated artwork", () => {
  const png = readFileSync("public/media/share/notevskii-v2.png");
  expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  const metadata = createPageMetadata({ path: "/blog/new", locale: "ru", title: "New", description: "New" });
  expect(metadata.openGraph).toMatchObject({ images: [{ url: publicFileUrl("/media/share/notevskii-v2.png") }] });
});
