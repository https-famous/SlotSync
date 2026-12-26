import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import ClientLayout from "./components/ClientLayout";
import AdminLayout from "./components/AdminLayout";
import Login from "./pages/Login";
import Home from "./pages/Home";
import ListBusiness from "./pages/ListBusiness";
import Dashboard from "./pages/admin/Dashboard";
import Services from "./pages/admin/Services";
import Availability from "./pages/admin/Availability";
import BusinessProfile from "./pages/BusinessProfile";
import SlotPicker from "./pages/SlotPicker";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<ClientLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/list-your-business" element={<ListBusiness />} />
          <Route path="/:businessSlug" element={<BusinessProfile />} />
          <Route path="/:businessSlug/book/:serviceId" element={<SlotPicker />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute requireBusiness />}>
        <Route element={<AdminLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/services" element={<Services />} />
          <Route path="/dashboard/availability" element={<Availability />} />
       </Route>
      </Route>
    </Routes>
  );
}