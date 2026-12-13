import { useMe } from "../../lib/auth";

export default function Dashboard() {
  const { data: me } = useMe();
  return (
    <div>
      <h1 className="text-2xl font-bold text-teal-700">Overview</h1>
      <p className="mt-2 text-slate-600">
        Welcome, {me?.name}. Your page: /{me?.business?.slug}
      </p>
    </div>
  );
}