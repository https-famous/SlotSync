import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

const money = (cents) => `$${(cents / 100).toFixed(2)}`;

// "2026-12-28" for a given moment, as seen in the business's timezone
function dateKey(date, tz) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(date);
}

function nextDays(tz, count = 14) {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now + i * 24 * 60 * 60 * 1000);
    return {
      key: dateKey(d, tz),
      weekday: d.toLocaleDateString("en-US", { timeZone: tz, weekday: "short" }),
      day: d.toLocaleDateString("en-US", { timeZone: tz, day: "numeric" }),
      month: d.toLocaleDateString("en-US", { timeZone: tz, month: "short" }),
    };
  });
}

function timeLabel(iso, tz) {
  return new Date(iso).toLocaleTimeString("en-US", {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function SlotPicker() {
  const { businessSlug, serviceId } = useParams();
  const navigate = useNavigate();
  const [date, setDate] = useState(null);
  const [slot, setSlot] = useState(null);

  const { data: business, isLoading, isError } = useQuery({
    queryKey: ["business", businessSlug],
    queryFn: async () => (await api.get(`/businesses/${businessSlug}`)).data,
    retry: false,
  });

  const service = business?.services.find((s) => s.id === serviceId);
  const tz = business?.timezone;
  const days = useMemo(() => (tz ? nextDays(tz) : []), [tz]);
  const selectedDate = date ?? days[0]?.key;

  const slotsQuery = useQuery({
    queryKey: ["slots", serviceId, selectedDate],
    queryFn: async () =>
      (await api.get(`/services/${serviceId}/slots`, { params: { date: selectedDate } }))
        .data,
    enabled: !!service && !!selectedDate,
  });

  if (isLoading) return <p className="text-slate-500">Loading…</p>;

  if (isError || !service) {
    return (
      <div className="space-y-2">
        <p className="text-slate-700">We couldn't find that service.</p>
        <Link to="/" className="text-teal-700 hover:underline">
          ← Back to all services
        </Link>
      </div>
    );
  }

  function chooseDate(key) {
    setDate(key);
    setSlot(null);
  }

  function goToCheckout() {
    navigate(
      `/${businessSlug}/book/${serviceId}/checkout?start=${encodeURIComponent(slot)}`
    );
  }

  const slots = slotsQuery.data?.slots ?? [];

  return (
    <div className="max-w-2xl space-y-5">
      <Link to={`/${businessSlug}`} className="text-sm text-teal-700 hover:underline">
        ← {business.name}
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-teal-700">{service.name}</h1>
        <p className="text-slate-600">
          {service.durationMin} min · {money(service.priceCents)} ·{" "}
          {money(service.depositCents)} deposit
        </p>
      </div>

      <div>
        <h2 className="mb-2 font-semibold text-slate-800">Choose a day</h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {days.map((d) => (
            <button
              key={d.key}
              onClick={() => chooseDate(d.key)}
              className={`min-w-16 rounded-lg border px-3 py-2 text-center text-sm ${
                selectedDate === d.key
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-slate-300 bg-white hover:bg-slate-100"
              }`}
            >
              <div>{d.weekday}</div>
              <div className="text-lg font-semibold">{d.day}</div>
              <div className="text-xs">{d.month}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-2 font-semibold text-slate-800">Choose a time</h2>
        <p className="mb-2 text-xs text-slate-400">Times shown in {tz}</p>

        {slotsQuery.isLoading && <p className="text-slate-500">Loading times…</p>}
        {slotsQuery.isError && (
          <p className="text-red-600">Could not load times. Try another day.</p>
        )}
        {slotsQuery.isSuccess && slots.length === 0 && (
          <p className="text-slate-500">No times available on this day.</p>
        )}

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {slots.map((iso) => (
            <button
              key={iso}
              onClick={() => setSlot(iso)}
              className={`rounded-lg border px-2 py-2 text-sm ${
                slot === iso
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-slate-300 bg-white hover:bg-slate-100"
              }`}
            >
              {timeLabel(iso, tz)}
            </button>
          ))}
        </div>
      </div>

      {slot && (
        <div className="flex items-center justify-between rounded-xl bg-white p-4 shadow">
          <p className="text-slate-700">
            {new Date(slot).toLocaleDateString("en-US", {
              timeZone: tz,
              weekday: "long",
              month: "long",
              day: "numeric",
            })}{" "}
            at {timeLabel(slot, tz)}
          </p>
          <button
            onClick={goToCheckout}
            className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
          >
            Continue
          </button>
        </div>
      )}
    </div>
  );
}