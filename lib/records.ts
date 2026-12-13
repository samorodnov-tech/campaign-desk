import { z } from "zod";
import { db } from "./db";

const tag = z.string().trim().min(1).max(80);
const input = z.union([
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
  if ("id" in data) {
    const updated = await db.campaign.updateMany({ where: { id: data.id, owner }, data: { active: data.active } });
    return updated.count === 1;
  }
  const { url, name, medium, source } = data;
  const target = new URL(url);
  target.searchParams.set("utm_campaign", name);
  target.searchParams.set("utm_medium", medium);
  target.searchParams.set("utm_source", source);
  await db.campaign.create({ data: { owner, name, source, medium, destination: target.href } });
  return true;
}

export function list(owner: string) {
  return db.campaign.findMany({
    where: { owner }, orderBy: { createdAt: "desc" },
    select: { id: true, name: true, source: true, medium: true, destination: true, active: true,
      _count: { select: { clicks: true } } },
  });
}
