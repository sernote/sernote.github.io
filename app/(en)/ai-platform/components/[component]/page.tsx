import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsBody } from "fumadocs-ui/page";

import { HandbookListItem } from "@/components/handbook/checklist";
import { ReaderTable } from "@/components/editorial/reader-table";
import { ReaderCode } from "@/components/editorial/reader-code";
import { getMDXComponents } from "@/components/mdx";
import {
  AiPlatformMdxLink as EditorialMdxLink,
  AiPlatformReferencePage as ReferenceDetailPage
} from "@/components/pages/v31-ai-platform-pages";
import { JsonLd } from "@/components/seo/json-ld";
import { v3Source } from "@/lib/content-v3/source";
import { getReferenceDetailViewModel } from "@/lib/content-v3/view-models";
import { referenceMetadata } from "@/lib/metadata";
import { buildReferenceStructuredData } from "@/lib/seo/structured-data";

export const dynamicParams = false;

export function generateStaticParams() {
  return v3Source
    .generateParams("platform-component", "ru")
    .map(({ slug }) => ({ component: slug }));
}

function getComponent(slug: string) {
  const record = v3Source.getBySlug("platform-component", slug, "ru");
  if (record === null || record.type !== "platform-component") notFound();
  return record;
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ component: string }>;
}): Promise<Metadata> {
  const { component } = await params;
  return referenceMetadata(getComponent(component));
}

export default async function PlatformComponentPage({
  params
}: {
  params: Promise<{ component: string }>;
}) {
  const { component } = await params;
  const record = getComponent(component);
  const model = getReferenceDetailViewModel(v3Source, "platform-component", component);
  if (model === null) notFound();
  const MDX = record.body;

  return (
    <>
      <JsonLd data={buildReferenceStructuredData(record, model)} />
      <ReferenceDetailPage model={model}>
        <DocsBody>
          <MDX components={getMDXComponents({ a: EditorialMdxLink, pre: ReaderCode, table: ReaderTable, li: HandbookListItem })} />
        </DocsBody>
      </ReferenceDetailPage>
    </>
  );
}
