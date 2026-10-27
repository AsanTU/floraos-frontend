import { useState } from "react";
import { api } from "../api";
import { useDebounced, useQuery } from "../hooks";
import type { Customer, Page } from "../types";
import { Empty, ErrorBox, Field, Modal, Pager, Spinner, dt, useMoney, useSubmit } from "../ui";

export default function Customers() {
  const money = useMoney();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useQuery<Page<Customer>>("/customers", { page, page_size: 20, q: dq });
  return (
    <>
      <div className="head"><div className="grow"><h1>Клиенты</h1><p>Контакты и история заказов. Клиенты создаются автоматически при оформлении заказа.</p></div>
        <button className="btn primary" onClick={() => setAdding(true)}>+ Клиент</button></div>
      <div className="bar"><input className="search" placeholder="Поиск по имени или телефону…" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} /></div>
      <div className="card" style={{ padding: 0 }}>
        <ErrorBox msg={error} />
        {loading && !data ? <Spinner /> : data && data.items.length === 0 ? <Empty title="Клиентов не найдено" /> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Имя</th><th>Телефон</th><th className="right">Заказов</th><th className="right">Выручка</th><th>Последний заказ</th></tr></thead>
            <tbody>{data?.items.map((c) => (
              <tr key={c.id}><td>{c.name}</td><td>{c.phone ?? "—"}</td><td className="right">{c.orders_count}</td><td className="right mono">{money(c.total_spent)}</td><td className="muted">{dt(c.last_order_at ?? null)}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {data && <Pager page={page} size={20} total={data.total} onPage={setPage} />}
      {adding && <Add onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload(); }} />}
    </>
  );
}

function Add({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ name: "", phone: "", notes: "" });
  const { busy, error, submit } = useSubmit(async () => { await api.post("/customers", { name: f.name, phone: f.phone || null, notes: f.notes || null }); onDone(); });
  return (
    <Modal title="Новый клиент" onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorBox msg={error} />
        <Field label="Имя"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></Field>
        <Field label="Телефон"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Заметки"><input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        <div className="actions"><button type="button" className="btn" onClick={onClose}>Отмена</button><button className="btn primary" disabled={busy}>Сохранить</button></div>
      </form>
    </Modal>
  );
}
