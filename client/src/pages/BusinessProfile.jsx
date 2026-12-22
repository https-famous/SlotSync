import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

const money = (cents) => `$${(cents / 100).toFixed(2)}`;

export default function BusinessProfile() {
  const { businessSlug } = useParams();

  const { data: business, isLoading, isError, error } = useQuery({
    queryKey: ["business", businessSlug],
    queryFn: async () => (await api.get(`/businesses/${businessSlug}`)).data,
    retry: false,
  });

  if (isLoading) return <p className="text-slate-500">Loading…</p>;

  if (isError) {
    const notFound = error.response?.status === 404;
    return (
      <div className="space-y-2">
        <p className="text-slate-700">
          {notFound ? "We couldn't find that business." : "Could not load this page."}
        </p>
        <Link to="/" className="text-teal-700 hover:underline">
          ← Back to all services
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link to="/" className="text-sm text-teal-700 hover:underline">
        ← All services
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-teal-700">{business.name}</h1>
        {business.description && (
          <p className="mt-1 text-slate-600">{business.description}</p>
        )}
        <p className="mt-1 text-xs text-slate-400">
          Times shown in {business.timezone}
        </p>
      </div>

      {business.services.length === 0 ? (
        <p className="text-slate-500">
          This business has no services available yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {business.services.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between rounded-xl bg-white p-4 shadow"
            >
              <div>
                <p className="font-semibold text-slate-800">{s.name}</p>
                {s.description && (
                  <p className="text-sm text-slate-500">{s.description}</p>
                )}
                <p className="mt-1 text-sm text-slate-600">
                  {s.durationMin} min · {money(s.priceCents)} ·{" "}
                  {money(s.depositCents)} deposit
                </p>
              </div>
              <Link
                to={`/${business.slug}/book/${s.id}`}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
              >
                Book
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}