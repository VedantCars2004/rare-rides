import { legacyRedirect, type LegacySearch } from "@/lib/legacyRedirect";
export default async function LegacyPage({
  searchParams,
}: {
  searchParams: LegacySearch;
}) {
  return legacyRedirect("driver", searchParams);
}
