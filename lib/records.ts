import { z } from "zod";
import { db } from "./db";

const tag = z.string().trim().min(1).max(80);
const input = z.union([
  z.object({ id: z.uuid(), spend: z.int().min(0).max(1000000000).nullable() }),
  z.object({ action: z.literal("portfolio-example") }),
  z.object({ id: z.uuid(), active: z.boolean() }),
  z.object({
    url: z.url({ protocol: /^https?$/ }).max(1500).refine(value => {
      const url = new URL(value);
      return !url.username && !url.password;
    }),
    name: tag, medium: tag, source: tag,
  }),
]);

export async function save(owner: string, body: unknown) {
  const data = input.parse(body);
  if ("action" in data) {
    const name = "portfolio_launch";
    const medium = "social";
    const examples = ["telegram", "instagram"].map(source => ({
      owner, name, source, medium,
      destination: taggedUrl("https://example.org/", { name, medium, source }),
    }));
    await db.campaign.createMany({ data: examples, skipDuplicates: true });
    return true;
  }
  if ("id" in data) {
    const changes = "spend" in data ? { spend: data.spend } : { active: data.active };
    const updated = await db.campaign.updateMany({ where: { id: data.id, owner }, data: changes });
    return updated.count === 1;
  }
  const { url, name, medium, source } = data;
  const destination = taggedUrl(url, { name, medium, source });
  await db.campaign.create({ data: { owner, name, source, medium, destination } });
  return true;
}

function taggedUrl(url: string, { name, medium, source }: { name: string; medium: string; source: string }) {
  const target = new URL(url);
  target.searchParams.set("utm_campaign", name);
  target.searchParams.set("utm_medium", medium);
  target.searchParams.set("utm_source", source);
  return target.href;
}

export function list(owner: string) {
  return db.campaign.findMany({
    where: { owner }, orderBy: { createdAt: "desc" },
    select: { spend: true, id: true, name: true, source: true, medium: true, destination: true, active: true,
      _count: { select: { clicks: true } } },
  });
}
