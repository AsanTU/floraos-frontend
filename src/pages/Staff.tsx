import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { useQuery } from "../hooks";
import type { Role, User } from "../types";
import { Confirm, ErrorBox, Field, Modal, Spinner, useSubmit } from "../ui";

const ROLE: Record<Role, string> = { owner: "Владелец", manager: "Менеджер", florist: "Флорист", courier: "Курьер" };

export default function Staff() {
  const { me, can } = useAuth();
  const { data, loading, error, reload } = useQuery<User[]>("/staff");
  const [adding, setAdding] = useState(false);
  const [toggle, setToggle] = useState<User | null>(null);
  return (
    <>
      <div className="head"><div className="grow"><h1>Сотрудники</h1><p>Роли определяют, что видит и делает каждый человек.</p></div>
        <button className="btn primary" onClick={() => setAdding(true)}>+ Сотрудник</button></div>
      <div className="card" style={{ padding: 0 }}>
        <ErrorBox msg={error} />
        {loading && !data ? <Spinner /> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Имя</th><th>Email</th><th>Роль</th><th className="right">Комиссия</th><th>Статус</th><th /></tr></thead>
            <tbody>{data?.map((u) => (
              <tr key={u.id}><td>{u.full_name}</td><td className="muted">{u.email}</td><td>{ROLE[u.role]}</td><td className="right">{u.commission_pct}%</td>
                <td><span className={`badge ${u.is_active ? "b-ok" : "b-cancelled"}`}>{u.is_active ? "Активен" : "Отключён"}</span></td>
                <td className="right">{can("owner") && u.id !== me?.id && <button className={`btn sm ${u.is_active ? "danger" : ""}`} onClick={() => setToggle(u)}>{u.is_active ? "Отключить" : "Включить"}</button>}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {adding && <Add onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload(); }} />}
      {toggle && <Confirm title={toggle.is_active ? "Отключить сотрудника?" : "Включить сотрудника?"} confirmLabel={toggle.is_active ? "Отключить" : "Включить"}
        text={toggle.is_active ? `${toggle.full_name} потеряет доступ к панели. История его действий сохранится.` : `${toggle.full_name} снова сможет войти.`}
        onConfirm={async () => { await api.patch(`/staff/${toggle.id}`, { is_active: !toggle.is_active }); reload(); }} onClose={() => setToggle(null)} />}
    </>
  );
}

function Add({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { can } = useAuth();
  const [f, setF] = useState({ full_name: "", email: "", password: "", role: "florist", commission_pct: "0" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const { busy, error, submit } = useSubmit(async () => { await api.post("/staff", f); onDone(); });
  return (
    <Modal title="Новый сотрудник" onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorBox msg={error} />
        <Field label="Имя"><input required minLength={2} value={f.full_name} onChange={set("full_name")} autoFocus /></Field>
        <Field label="Email (логин)"><input required type="email" value={f.email} onChange={set("email")} /></Field>
        <Field label="Временный пароль"><input required type="password" minLength={8} autoComplete="new-password" value={f.password} onChange={set("password")} /></Field>
        <div className="row">
          <Field label="Роль"><select value={f.role} onChange={set("role")}>{(Object.keys(ROLE) as Role[]).filter((r) => r !== "owner" || can("owner")).map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select></Field>
          <Field label="Комиссия, %"><input type="number" min="0" max="100" step="0.01" value={f.commission_pct} onChange={set("commission_pct")} /></Field>
        </div>
        <div className="actions"><button type="button" className="btn" onClick={onClose}>Отмена</button><button className="btn primary" disabled={busy}>Создать</button></div>
      </form>
    </Modal>
  );
}
