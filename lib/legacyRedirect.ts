import { redirect } from "next/navigation";
export type LegacySearch = Promise<
  Record<string, string | string[] | undefined>
>;
export async function legacyRedirect(panel: string, search: LegacySearch) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await search)) {
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else if (typeof value === "string") query.set(key, value);
  }
  query.set("open", panel);
  redirect(`/?${query.toString()}`);
}
