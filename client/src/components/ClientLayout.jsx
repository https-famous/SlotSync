import { Link, Outlet, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { clearToken, useMe } from "../lib/auth";

export default function ClientLayout() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  function logout() {
    clearToken();
    queryClient.clear();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-xl font-bold text-teal-700">
            SlotSync
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {me?.business ? (
              <Link to="/dashboard" className="text-teal-700 hover:underline">
                Dashboard
              </Link>
            ) : (
              <Link to="/list-your-business" className="text-teal-700 hover:underline">
                List your business
              </Link>
            )}
            <span className="text-slate-500">{me?.name}</span>
            <button
              onClick={logout}
              className="rounded-lg border border-slate-300 px-3 py-1 hover:bg-slate-100"
            >
              Log out
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}