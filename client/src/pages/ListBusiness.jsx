import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const timezones = Intl.supportedValuesOf("timeZone");
const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function ListBusiness() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    timezone: timezones.includes(browserTz) ? browserTz : "UTC",
  });
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function onName(e) {
    const name = e.target.value;
    setForm({ ...form, name, slug: slugTouched ? form.slug : slugify(name) });
  }

  function onSlug(e) {
    setSlugTouched(true);
    setForm({ ...form, slug: e.target.value });
  }

  function onField(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/businesses", form);
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Could not reach the server");
    } finally {
      setLoading(false);
    }
  }

  const input =
    "w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-600";

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-lg space-y-4 rounded-xl bg-white p-6 shadow"
    >
      <h1 className="text-2xl font-bold text-teal-700">List your business</h1>

      <div>
        <label className="mb-1 block text-sm text-slate-600">Business name</label>
        <input value={form.name} onChange={onName} className={input} />
      </div>

      <div>
        <label className="mb-1 block text-sm text-slate-600">Page address</label>
        <input value={form.slug} onChange={onSlug} className={input} />
        <p className="mt-1 text-xs text-slate-500">
          Lowercase letters, numbers and hyphens. Your page will be at /{form.slug || "your-slug"}
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-slate-600">Description (optional)</label>
        <textarea
          name="description"
          rows={3}
          value={form.description}
          onChange={onField}
          className={input}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-slate-600">Timezone</label>
        <select name="timezone" value={form.timezone} onChange={onField} className={input}>
          {timezones.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-teal-700 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {loading ? "Creating…" : "Create business"}
      </button>
    </form>
  );
}