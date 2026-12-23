"use client";

import { useEffect, useMemo, useState } from "react";
import VehicleCard from "@/components/VehicleCard";
import { getAllVehicles, isBike, Vehicle } from "@/lib/vehicles";

const PER_PAGE = 9;
const TABS = [
  { label: "All", value: "ALL" },
  { label: "Cars", value: "CAR" },
  { label: "Bikes", value: "BIKE" },
];

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    getAllVehicles()
      .then((data) => {
        if (!cancelled) setVehicles(data);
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
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = vehicles.filter((v) => {
      if (tab === "CAR" && v.vehicleType.toUpperCase() !== "CAR") return false;
      if (tab === "BIKE" && !isBike(v.vehicleType)) return false;
      if (!q) return true;
      return `${v.name} ${v.brand} ${v.model}`.toLowerCase().includes(q);
    });
    list = [...list];
    if (sort === "low") list.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "high") list.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "newest")
      list.sort(
        (a, b) =>
          new Date((b as unknown as { createdAt: string }).createdAt).getTime() -
          new Date((a as unknown as { createdAt: string }).createdAt).getTime(),
      );
    return list;
  }, [vehicles, search, tab, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const shown = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <div className="min-h-screen w-full bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-3">
          <h1 className="text-3xl font-bold text-slate-900">Vehicles</h1>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
            {filtered.length}
          </span>
        </div>

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-2">
            {TABS.map((t) => (
              <button
                key={t.value}
                onClick={() => {
                  setTab(t.value);
                  setPage(1);
                }}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${
                  tab === t.value
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, brand or model"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 sm:w-72"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900"
            >
              <option value="newest">Newest</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </div>
        </div>

        {error && (
          <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {loading && <p className="text-slate-600">Loading...</p>}
        {!loading && !error && shown.length === 0 && (
          <p className="text-slate-600">No vehicles found.</p>
        )}

        {shown.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, current - 1))}
              disabled={current <= 1}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={`h-10 w-10 rounded-lg border text-sm font-medium ${
                  n === current
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {n}
              </button>
            ))}
            <button
              onClick={() => setPage(Math.min(totalPages, current + 1))}
              disabled={current >= totalPages}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
