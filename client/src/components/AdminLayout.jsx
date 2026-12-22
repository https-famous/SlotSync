import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { clearToken, useMe } from "../lib/auth";

const links = [
  { to: "/dashboard", label: "Overview", end: true },
  { to: "/dashboard/services", label: "Services" },
  { to: "/dashboard/availability", label: "Availability" },
];

export default function AdminLayout() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  function logout() {
    clearToken();
    queryClient.clear();
    navigate("/login", { replace: true });
  }

  const linkClass = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm ${
      isActive ? "bg-teal-700 text-white" : "text-slate-700 hover:bg-slate-100"
    }`;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-56 flex-col border-r bg-white p-4">
        <p className="mb-6 text-lg font-bold text-teal-700">
          {me?.business?.name}
        </p>
        <nav className="flex-1 space-y-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 border-t pt-4 text-sm">
          <Link to="/" className="block text-teal-700 hover:underline">
            Browse as a client
          </Link>
          <button onClick={logout} className="text-slate-600 hover:underline">
            Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}