import { db } from "@/lib/db";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 });
  const { id } = await params;
  const destination = await db.$transaction(async tx => {
    const [row] = await tx.$queryRaw<{ destination: string }[]>
      `SELECT destination FROM "Campaign" WHERE id = ${id} AND active FOR SHARE`;
    if (!row) return null;
    await tx.click.create({ data: { campaignId: id } });
    return row.destination;
  });
  if (!destination) return new Response(null, { status: 410 });
  return new Response(null, {
    status: 303, headers: { Location: destination, "Referrer-Policy": "no-referrer", "Cache-Control": "no-store" },
  });
}
