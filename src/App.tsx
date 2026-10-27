import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import type { Role } from "./types";
import { Spinner } from "./ui";
import Audit from "./pages/Audit";
import Customers from "./pages/Customers";
import Dashboard from "./pages/Dashboard";
import Finance from "./pages/Finance";
import Inventory from "./pages/Inventory";
import Login from "./pages/Login";
import Orders from "./pages/Orders";
import Staff from "./pages/Staff";

const NAV: { to: string; label: string; icon: string; roles: Role[] }[] = [
  { to: "/", label: "Панель", icon: "▦", roles: ["owner", "manager"] },
  { to: "/orders", label: "Заказы", icon: "✿", roles: ["owner", "manager", "florist", "courier"] },
  { to: "/inventory", label: "Склад", icon: "▤", roles: ["owner", "manager", "florist"] },
  { to: "/finance", label: "Финансы", icon: "₸", roles: ["owner", "manager"] },
  { to: "/customers", label: "Клиенты", icon: "☺", roles: ["owner", "manager", "florist"] },
  { to: "/staff", label: "Сотрудники", icon: "⚑", roles: ["owner", "manager"] },
  { to: "/audit", label: "Журнал", icon: "☰", roles: ["owner", "manager"] },
];
const HOME: Record<Role, string> = { owner: "/", manager: "/", florist: "/orders", courier: "/orders" };

function Shell() {
  const { me, logout } = useAuth();
  const { pathname } = useLocation();
  if (!me) return <Navigate to="/login" replace />;
  const items = NAV.filter((n) => n.roles.includes(me.role));
  const current = items.find((n) => (n.to === "/" ? pathname === "/" : pathname.startsWith(n.to)));
  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><div className="logo">F</div><span>FloraOS</span></div>
        <nav className="nav">
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} title={n.label}>
              <span>{n.icon}</span><span className="t">{n.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main">
        <header className="top">
          <div className="crumbs">FloraOS / <b>{current?.label ?? "—"}</b></div>
          <div style={{ flex: 1 }} />
          <div className="shop"><span className="dot" />{me.shop.name}</div>
          <div className="avatar" title={`${me.full_name} (${me.role})`}>{me.full_name.slice(0, 1).toUpperCase()}</div>
          <button className="btn sm" onClick={logout}>Выйти</button>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}

function Guard({ roles, children }: { roles: Role[]; children: JSX.Element }) {
  const { me } = useAuth();
  return me && roles.includes(me.role) ? children : <Navigate to={me ? HOME[me.role] : "/login"} replace />;
}

export default function App() {
  const { me, loading } = useAuth();
  if (loading) return <Spinner />;
  const mgmt: Role[] = ["owner", "manager"];
  return (
    <Routes>
      <Route path="/login" element={me ? <Navigate to={HOME[me.role]} replace /> : <Login />} />
      <Route element={<Shell />}>
        <Route index element={<Guard roles={mgmt}><Dashboard /></Guard>} />
        <Route path="orders" element={<Orders />} />
        <Route path="inventory" element={<Guard roles={[...mgmt, "florist"]}><Inventory /></Guard>} />
        <Route path="finance" element={<Guard roles={mgmt}><Finance /></Guard>} />
        <Route path="customers" element={<Guard roles={[...mgmt, "florist"]}><Customers /></Guard>} />
        <Route path="staff" element={<Guard roles={mgmt}><Staff /></Guard>} />
        <Route path="audit" element={<Guard roles={mgmt}><Audit /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
