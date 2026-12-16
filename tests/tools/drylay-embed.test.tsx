import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DrylayEmbed } from "@/components/tools/drylay-embed";

describe("DrylayEmbed", () => {
  it("renders the #first-dry-test anchor, drylay.tech embed iframe, and full editor link", () => {
    const html = renderToStaticMarkup(<DrylayEmbed />);

    expect(html).toContain('id="first-dry-test"');
    expect(html).toContain(
      'src="https://drylay.tech/?lang=ru&amp;case=timestamp-in-prompt&amp;embed=1&amp;theme=dark&amp;speed=4"'
    );
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('title="Интерактивный симулятор drylay');
    expect(html).toContain('href="https://drylay.tech/?lang=ru&amp;case=timestamp-in-prompt"');
  });
});
