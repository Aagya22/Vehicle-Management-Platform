import Link from "next/link";
import { Vehicle, formatPrice, getMainImage, typeLabel } from "@/lib/vehicles";

export default function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const image = getMainImage(vehicle.images);

  return (
    <Link
      href={`/vehicles/${vehicle.id}`}
      className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-[16/10] w-full bg-slate-200">
        {image ? (
                    <img
            src={image}
            alt={vehicle.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-500">
            No image
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold uppercase text-white">
          {typeLabel(vehicle.vehicleType)}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-800">
          {vehicle.year}
        </span>
      </div>

      <div className="space-y-2 p-4">
        <h2 className="text-lg font-bold text-slate-900">{vehicle.name}</h2>
        <p className="text-sm text-slate-500">
          {vehicle.brand} • {vehicle.model}
        </p>
        <div className="flex items-center justify-between pt-2">
          <p className="text-lg font-bold text-blue-700">
            {formatPrice(vehicle.price)}<span className="text-sm font-medium text-slate-500"> / day</span>
          </p>
          <span className="text-sm font-medium text-blue-600 group-hover:underline">
            View Details →
          </span>
        </div>
      </div>
    </Link>
  );
}
