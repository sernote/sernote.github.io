import { v3Content } from "collections/server";
import { getHandbook } from "./handbook";
import { metricDestinations } from "./handbook-metrics";
import type { MetricLinks } from "./search-results";
import { v3Source } from "./source";

export const handbook = getHandbook(v3Source);
export const destinations = metricDestinations(handbook, v3Content);
export const metricLinks: MetricLinks = Object.fromEntries(
  Object.entries(destinations).map(([term, { href, chapter }]) => [term, { href, number: chapter.number }])
);
