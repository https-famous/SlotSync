import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";

const DAYS = [
  { d: 1, label: "Monday" },
  { d: 2, label: "Tuesday" },
  { d: 3, label: "Wednesday" },
  { d: 4, label: "Thursday" },
  { d: 5, label: "Friday" },
  { d: 6, label: "Saturday" },
  { d: 0, label: "Sunday" },
];

const emptyWeek = DAYS.map(({ d }) => ({
  dayOfWeek: d,
  enabled: false,
  startTime: "09:00",
  endTime: "17:00",
}));

const timeInput =
  "rounded-lg border border-slate-300 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-100 disabled:text-slate-400";

export default function Availability() {
  const queryClient = useQueryClient();
  const [days, setDays] = useState(emptyWeek);

  const { data: rules, isLoading } = useQuery({
    queryKey: ["myAvailability"],
    queryFn: async () => (await api.get("/availability/mine")).data,
  });

  useEffect(() => {
    if (!rules) return;
    setDays(
      emptyWeek.map((day) => {
        const rule = rules.find((r) => r.dayOfWeek === day.dayOfWeek);
        return rule
          ? {
              dayOfWeek: day.dayOfWeek,
              enabled: true,
              startTime: rule.startTime,
              endTime: rule.endTime,
            }
          : day;
      })
    );
  }, [rules]);

  const save = useMutation({
    mutationFn: (body) => api.put("/availability", body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["myAvailability"] }),
  });

  function updateDay(dayOfWeek, changes) {
    save.reset();
    setDays((prev) =>
      prev.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, ...changes } : day
      )
    );
  }

  function handleSave() {
    const rulesToSave = days
      .filter((day) => day.enabled)
      .map(({ dayOfWeek, startTime, endTime }) => ({
        dayOfWeek,
        startTime,
        endTime,
      }));
    save.mutate({ rules: rulesToSave });
  }

  const error = save.error?.response?.data?.error;

  if (isLoading) return <p className="text-slate-500">Loading…</p>;

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-teal-700">Availability</h1>
        <p className="text-sm text-slate-500">
          Set the hours clients can book you each week, in your business's local time.
        </p>
      </div>

      <ul className="space-y-2">
        {DAYS.map(({ d, label }) => {
          const day = days.find((x) => x.dayOfWeek === d);
          return (
            <li
              key={d}
              className="flex flex-wrap items-center gap-4 rounded-xl bg-white p-4 shadow"
            >
              <label className="flex w-36 items-center gap-2">
                <input
                  type="checkbox"
                  checked={day.enabled}
                  onChange={(e) => updateDay(d, { enabled: e.target.checked })}
                />
                <span className="font-medium text-slate-800">{label}</span>
              </label>

              {day.enabled ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={day.startTime}
                    onChange={(e) => updateDay(d, { startTime: e.target.value })}
                    className={timeInput}
                  />
                  <span className="text-slate-500">to</span>
                  <input
                    type="time"
                    value={day.endTime}
                    onChange={(e) => updateDay(d, { endTime: e.target.value })}
                    className={timeInput}
                  />
                </div>
              ) : (
                <span className="text-sm text-slate-400">Closed</span>
              )}
            </li>
          );
        })}
      </ul>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {save.isSuccess && <p className="text-sm text-teal-700">Saved ✓</p>}

      <button
        onClick={handleSave}
        disabled={save.isPending}
        className="rounded-lg bg-teal-700 px-5 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {save.isPending ? "Saving…" : "Save availability"}
      </button>
    </div>
  );
}