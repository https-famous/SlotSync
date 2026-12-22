import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

const CATEGORIES = [
  { value: "", label: "All" },
  { value: "haircuts", label: "Haircuts" },
  { value: "massage", label: "Massage" },
  { value: "coaching", label: "Coaching" },
  { value: "consulting", label: "Consulting" },
  { value: "other", label: "Other" },
];

const money = (cents) => `$${(cents / 100).toFixed(2)}`;

export default function Home() {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");

  // wait 300ms after the last keystroke before searching
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const { data: services = [], isLoading, isError } = useQuery({
    queryKey: ["services", q, category],
    queryFn: async () =>
      (await api.get("/services", { params: { q, category } })).data,
    placeholderData: (previous) => previous,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-teal-700">Find a service</h1>
        <p className="text-slate-500">
          Search by service or business name, or pick a category.
        </p>
      </div>

      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search services or businesses…"
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-600"
      />

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            onClick={() => setCategory(c.value)}
            className={`rounded-full px-4 py-1 text-sm ${
              category === c.value
                ? "bg-teal-700 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-slate-500">Loading…</p>}
      {isError && <p className="text-red-600">Could not load services.</p>}

      {!isLoading && !isError && services.length === 0 && (
        <p className="text-slate-500">No services match your search.</p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {services.map((s) => (
          <li key={s.id}>
            <Link
              to={`/${s.business.slug}`}
              className="block rounded-xl bg-white p-4 shadow transition hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <h2 className="font-semibold text-slate-800">{s.name}</h2>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-700">
                  {s.category}
                </span>
              </div>
              <p className="text-sm text-slate-500">{s.business.name}</p>
              <p className="mt-3 text-sm text-slate-700">
                {s.durationMin} min · {money(s.priceCents)}
              </p>
              <p className="text-xs text-slate-500">
                {money(s.depositCents)} deposit to book
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}