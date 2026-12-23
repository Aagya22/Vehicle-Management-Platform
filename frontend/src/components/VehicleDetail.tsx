"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Vehicle, formatPrice, getVehicleById, typeLabel } from "@/lib/vehicles";

export default function VehicleDetail({ id }: { id: string }) {
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getVehicleById(id)
      .then((v) => {
        if (cancelled) return;
        if (!v) setError("Vehicle not found.");
        setVehicle(v);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Something went wrong");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <p className="p-6 text-slate-600">Loading...</p>;

  if (error || !vehicle) {
    return (
      <div className="mx-auto max-w-7xl p-6">
        <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">
          {error || "Vehicle not found."}
        </p>
        <Link href="/vehicles" className="text-blue-600 underline">
          Back to vehicles
        </Link>
      </div>
    );
  }

  const images = [...vehicle.images].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
  const current = images[selected];

  const specs = [
    ["Brand", vehicle.brand],
    ["Model", vehicle.model],
    ["Body Type", typeLabel(vehicle.vehicleType)],
    ["Year", String(vehicle.year)],
    ["Vehicle Code", vehicle.vehicleCode],
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-6 text-sm text-slate-500">
        <Link href="/vehicles" className="hover:text-blue-600">
          Vehicles
        </Link>
        {" / "}
        <span>{vehicle.brand}</span>
        {" / "}
        <span className="font-medium text-slate-800">{vehicle.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div>
            <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-slate-200">
              {current ? (
                                <img
                  src={current.imageUrl}
                  alt={vehicle.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-slate-500">
                  No image
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    onClick={() => setSelected(i)}
                    className={`h-20 w-28 shrink-0 overflow-hidden rounded-lg border-2 ${
                      i === selected ? "border-blue-600" : "border-transparent"
                    }`}
                  >
                    <img
                      src={img.imageUrl}
                      alt={`${vehicle.name} ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              Specifications
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              {specs.map(([k, v]) => (
                <div key={k} className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-xs uppercase text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {vehicle.description && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="mb-3 text-lg font-bold text-slate-900">
                Description
              </h2>
              <p className="leading-relaxed text-slate-700">
                {vehicle.description}
              </p>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-block rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase text-white">
              {typeLabel(vehicle.vehicleType)}
            </span>
            <h1 className="text-2xl font-bold text-slate-900">
              {vehicle.name}
            </h1>
            <p className="text-3xl font-bold text-blue-700">
              {formatPrice(vehicle.price)}<span className="text-sm font-medium text-slate-500"> / day</span>
            </p>
            <button
              disabled
              className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white opacity-50"
            >
              Book (coming soon)
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
