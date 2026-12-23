import { Suspense } from "react";
import VehicleDetail from "@/components/VehicleDetail";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VehicleDetail id={id} />;
}

export default function VehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="min-h-screen w-full bg-slate-50">
      <Suspense fallback={<p className="p-6 text-slate-600">Loading...</p>}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}
