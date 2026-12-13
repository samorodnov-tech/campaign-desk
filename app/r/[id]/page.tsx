import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Confirm({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await db.campaign.findUnique({ where: { id }, select: { destination: true, active: true } });
  if (!campaign?.active) notFound();
  return <main className="confirm">
    <h1>Переход на внешний сайт</h1>
    <p>{new URL(campaign.destination).hostname}</p>
    <form method="post" action={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/r/${id}/go`}>
      <button>Перейти · Continue</button>
    </form>
  </main>;
}
