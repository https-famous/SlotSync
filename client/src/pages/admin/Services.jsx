import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";

const CATEGORIES = ["haircuts", "massage", "coaching", "consulting", "other"];

const money = (cents) => `$${(cents / 100).toFixed(2)}`;

const input =
  "w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-600";

function ServiceForm({ service, onDone }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: service?.name ?? "",
    description: service?.description ?? "",
    category: service?.category ?? "haircuts",
    durationMin: service?.durationMin ?? 30,
    price: service ? (service.priceCents / 100).toString() : "",
    deposit: service ? (service.depositCents / 100).toString() : "",
  });

  const save = useMutation({
    mutationFn: (body) =>
      service
        ? api.patch(`/services/${service.id}`, body)
        : api.post("/services", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myServices"] });
      onDone();
    },
  });

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function onSubmit(e) {
    e.preventDefault();
    save.mutate({
      name: form.name,
      description: form.description || undefined,
      category: form.category,
      durationMin: Number(form.durationMin),
      priceCents: Math.round(Number(form.price) * 100),
      depositCents: Math.round(Number(form.deposit) * 100),
    });
  }

  const error = save.error?.response?.data?.error;

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-xl bg-white p-4 shadow">
      <h2 className="font-semibold text-slate-800">
        {service ? "Edit service" : "New service"}
      </h2>

      <input
        name="name"
        placeholder="Service name"
        value={form.name}
        onChange={onChange}
        className={input}
      />
      <textarea
        name="description"
        rows={2}
        placeholder="Description (optional)"
        value={form.description}
        onChange={onChange}
        className={input}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-slate-500">Category</label>
          <select
            name="category"
            value={form.category}
            onChange={onChange}
            className={input}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">Duration (minutes)</label>
          <input
            name="durationMin"
            type="number"
            min="5"
            value={form.durationMin}
            onChange={onChange}
            className={input}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">Price ($)</label>
          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={onChange}
            className={input}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">Deposit ($)</label>
          <input
            name="deposit"
            type="number"
            min="0"
            step="0.01"
            value={form.deposit}
            onChange={onChange}
            className={input}
          />
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={save.isPending}
          className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function Services() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null); // null | "new" | service object

  const { data: services = [], isLoading } = useQuery({
    queryKey: ["myServices"],
    queryFn: async () => (await api.get("/services/mine")).data,
  });

  const toggle = useMutation({
    mutationFn: (s) => api.patch(`/services/${s.id}`, { active: !s.active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["myServices"] }),
  });

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-teal-700">Services</h1>
        {!editing && (
          <button
            onClick={() => setEditing("new")}
            className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
          >
            Add service
          </button>
        )}
      </div>

      {editing && (
        <ServiceForm
          key={editing === "new" ? "new" : editing.id}
          service={editing === "new" ? null : editing}
          onDone={() => setEditing(null)}
        />
      )}

      {isLoading && <p className="text-slate-500">Loading…</p>}

      {!isLoading && services.length === 0 && !editing && (
        <p className="text-slate-500">
          No services yet. Add your first one so clients can book you.
        </p>
      )}

      <ul className="space-y-3">
        {services.map((s) => (
          <li
            key={s.id}
            className={`flex items-center justify-between rounded-xl bg-white p-4 shadow ${
              s.active ? "" : "opacity-60"
            }`}
          >
            <div>
              <p className="font-semibold text-slate-800">
                {s.name}
                {!s.active && (
                  <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-xs text-slate-600">
                    Inactive
                  </span>
                )}
              </p>
              <p className="text-sm text-slate-500">
                {s.category} · {s.durationMin} min · {money(s.priceCents)} (deposit{" "}
                {money(s.depositCents)})
              </p>
            </div>
            <div className="flex gap-2 text-sm">
              <button
                onClick={() => setEditing(s)}
                className="rounded-lg border border-slate-300 px-3 py-1 hover:bg-slate-100"
              >
                Edit
              </button>
              <button
                onClick={() => toggle.mutate(s)}
                className="rounded-lg border border-slate-300 px-3 py-1 hover:bg-slate-100"
              >
                {s.active ? "Deactivate" : "Activate"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}