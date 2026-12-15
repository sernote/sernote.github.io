import { destinations, handbook } from "@/lib/content-v3/handbook-source";
import { AiPlatformPageContent } from "@/components/pages/v31-ai-platform-pages";
import { v3Source } from "@/lib/content-v3/source";
import { getPlatformLandingViewModel } from "@/lib/content-v3/view-models";
import { v3MarketingMetadata } from "@/lib/metadata";

export const metadata = v3MarketingMetadata("aiPlatform");

export default function AiPlatformPage() {
  return (
    <AiPlatformPageContent
      book={handbook}
      destinations={destinations}
      model={getPlatformLandingViewModel(v3Source)}
    />
  );
}
