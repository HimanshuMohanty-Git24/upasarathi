import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { share } from "@/lib/share";
import { getRun, runIds } from "@/lib/server/data";
import { runContext } from "@/lib/server/runctx";
import { ReplayPage } from "@/components/harness/ReplayPage";

export const dynamicParams = false;
export function generateStaticParams() {
  return runIds().map((id) => ({ id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = getRun(id);
  const title = r?.title ?? "Run";
  return { title, ...share({ title: `${title} · an AI tested against the Upanishads · UpaSārathi`, description: "Replay one recorded run: three answers from the same model, the checks on every quotation, and a blind judge's scores against the thirteen texts.", image: "/og/harness.jpg", alt: "An AI tested against the Upanishads", path: `/harness/run/${id}` }) };
}

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = getRun(id);
  if (!run) notFound();
  return (
    <div className="gutter fab-clear pt-6">
      <div className="capture-hide mb-4 flex items-center justify-between gap-2 text-[13px]">
        <Link href="/harness" className="text-text-3 hover:text-text">← Harness</Link>
        <Link href={`/harness/compare/${id}`} className="btn btn-sm">Compare view</Link>
      </div>
      <h1 className="mb-4 text-[26px] font-semibold tracking-tight">{run.title}</h1>
      <ReplayPage run={run} ctx={runContext(run)} />
    </div>
  );
}
