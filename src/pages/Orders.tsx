import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { useDebounced, useQuery } from "../hooks";
import type { Order, OrderRow, OrderStatus, Page, Product, StaffMember } from "../types";
import {
  Confirm, Empty, ErrorBox, Field, METHOD_LABEL, Modal, NEXT_STATUS, num, Pager, Spinner, StatusBadge, STATUS_LABEL, dt, qty, useMoney, useSubmit,
} from "../ui";

export default function Orders() {
  const { can } = useAuth();
  const money = useMoney();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [unpaid, setUnpaid] = useState(false);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useQuery<Page<OrderRow>>("/orders", { page, page_size: 20, q: dq, status, unpaid });
  const reset = <T,>(set: (v: T) => void) => (v: T) => { setPage(1); set(v); };

  return (
    <>
      <div className="head">
        <div className="grow"><h1>Заказы</h1><p>От создания до доставки: состав, оплата, флорист и курьер.</p></div>
        {can("owner", "manager") && <button className="btn" onClick={() => api.download("/orders/export.csv", "orders.csv", { status })}>Экспорт CSV</button>}
        {can("owner", "manager", "florist") && <button className="btn primary" onClick={() => setCreating(true)}>+ Новый заказ</button>}
      </div>
      <div className="bar">
        <input className="search" placeholder="Поиск: №, клиент, телефон…" value={q} onChange={(e) => reset(setQ)(e.target.value)} />
        <div className="chips">
          <button className={`chip ${status === "" ? "on" : ""}`} onClick={() => reset(setStatus)("")}>Все</button>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => (
            <button key={s} className={`chip ${status === s ? "on" : ""}`} onClick={() => reset(setStatus)(s)}>{STATUS_LABEL[s]}</button>
          ))}
        </div>
        <label style={{ display: "flex", gap: 6, alignItems: "center", margin: 0 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={unpaid} onChange={(e) => reset(setUnpaid)(e.target.checked)} /> Неоплаченные
        </label>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <ErrorBox msg={error} />
        {loading && !data ? <Spinner /> : data && data.items.length === 0 ? (
          <Empty title="Заказов не найдено" hint={q || status || unpaid ? "Измените фильтры." : "Создайте первый заказ кнопкой выше."} />
        ) : (
          <div className="tablewrap"><table>
            <thead><tr><th>№</th><th>Клиент</th><th>Статус</th><th>Флорист</th><th>Курьер</th><th>Доставка</th><th className="right">Сумма</th><th className="right">Долг</th></tr></thead>
            <tbody>
              {data?.items.map((o) => (
                <tr key={o.id} className="click" onClick={() => setOpenId(o.id)}>
                  <td><b>#{o.number}</b></td>
                  <td>{o.customer?.name ?? "—"}<div className="muted" style={{ fontSize: 12 }}>{o.customer?.phone}</div></td>
                  <td><StatusBadge s={o.status} /></td>
                  <td>{o.florist?.full_name ?? "—"}</td><td>{o.courier?.full_name ?? "—"}</td><td>{dt(o.delivery_at)}</td>
                  <td className="right mono">{money(o.total)}</td>
                  <td className={`right mono ${num(o.balance) > 0 && o.status !== "cancelled" ? "neg" : "muted"}`}>{o.status === "cancelled" ? "—" : money(o.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      {data && <Pager page={page} size={20} total={data.total} onPage={setPage} />}
      {creating && <CreateOrder onClose={() => setCreating(false)} onDone={(id) => { setCreating(false); reload(); setOpenId(id); }} />}
      {openId !== null && <OrderDrawer id={openId} onClose={() => setOpenId(null)} onChange={reload} />}
    </>
  );
}

/** Florist/courier pick-lists. Uses /staff/directory (id, name, role of active people) for every role that can create
 * orders: /staff is owner/manager only and carries emails and commissions the form does not need. A failed load leaves
 * the lists empty; the form still works without an assignee. */
function useStaff() {
  const { can } = useAuth();
  const { data, error } = useQuery<StaffMember[]>(can("owner", "manager", "florist") ? "/staff/directory" : null);
  return { staff: (role: string) => (data ?? []).filter((u) => u.role === role), error };
}

interface Line { product_id: string; name: string; qty: string; unit_price: string }

function CreateOrder({ onClose, onDone }: { onClose: () => void; onDone: (id: number) => void }) {
  const money = useMoney();
  const { staff, error: staffError } = useStaff();
  const { data: products } = useQuery<Page<Product>>("/products", { page_size: 200 });
  const [f, setF] = useState({ customer_name: "", customer_phone: "", delivery_address: "", delivery_at: "", delivery_fee: "0", discount: "0", notes: "", florist_id: "", courier_id: "" });
  const [lines, setLines] = useState<Line[]>([{ product_id: "", name: "", qty: "1", unit_price: "" }]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const setLine = (i: number, patch: Partial<Line>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const total = lines.reduce((s, l) => s + num(l.qty) * num(l.unit_price), 0) + num(f.delivery_fee) - num(f.discount);

  const { busy, error, submit } = useSubmit(async () => {
    const o = await api.post<Order>("/orders", {
      customer_name: f.customer_name || null, customer_phone: f.customer_phone || null,
      delivery_address: f.delivery_address || null, delivery_at: f.delivery_at ? new Date(f.delivery_at).toISOString() : null,
      delivery_fee: f.delivery_fee || "0", discount: f.discount || "0", notes: f.notes || null,
      florist_id: f.florist_id ? Number(f.florist_id) : null, courier_id: f.courier_id ? Number(f.courier_id) : null,
      items: lines.map((l) => ({
        product_id: l.product_id ? Number(l.product_id) : null, name: l.product_id ? null : l.name, qty: l.qty,
        unit_price: l.unit_price === "" ? null : l.unit_price,
      })),
    });
    onDone(o.id);
  });

  return (
    <Modal title="Новый заказ" onClose={onClose} wide>
      <form onSubmit={submit}>
        <ErrorBox msg={error} />
        <div className="row">
          <Field label="Клиент"><input value={f.customer_name} onChange={set("customer_name")} placeholder="Имя" /></Field>
          <Field label="Телефон"><input value={f.customer_phone} onChange={set("customer_phone")} placeholder="+996…" /></Field>
        </div>
        <label>Состав букета</label>
        {lines.map((l, i) => (
          <div className="row" key={i} style={{ marginBottom: 8 }}>
            <select value={l.product_id} onChange={(e) => {
              const p = products?.items.find((x) => String(x.id) === e.target.value);
              setLine(i, { product_id: e.target.value, unit_price: p ? p.sale_price : l.unit_price });
            }}>
              <option value="">Другое (вручную)</option>
              {products?.items.map((p) => <option key={p.id} value={p.id}>{p.name} — {qty(p.stock_qty)} {p.unit}</option>)}
            </select>
            {!l.product_id && <input required placeholder="Название" value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} />}
            <input className="auto" style={{ width: 80 }} type="number" min="0.001" step="any" required value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} aria-label="Количество" />
            <input className="auto" style={{ width: 100 }} type="number" min="0" step="0.01" required placeholder="Цена" value={l.unit_price} onChange={(e) => setLine(i, { unit_price: e.target.value })} aria-label="Цена" />
            <button type="button" className="btn sm auto" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className="btn sm" onClick={() => setLines([...lines, { product_id: "", name: "", qty: "1", unit_price: "" }])}>+ Позиция</button>
        <div className="row" style={{ marginTop: 14 }}>
          <Field label="Адрес доставки"><input value={f.delivery_address} onChange={set("delivery_address")} /></Field>
          <Field label="Время доставки"><input type="datetime-local" value={f.delivery_at} onChange={set("delivery_at")} /></Field>
        </div>
        <div className="row">
          <Field label="Доставка"><input type="number" min="0" step="0.01" value={f.delivery_fee} onChange={set("delivery_fee")} /></Field>
          <Field label="Скидка"><input type="number" min="0" step="0.01" value={f.discount} onChange={set("discount")} /></Field>
          <Field label="Флорист"><select value={f.florist_id} onChange={set("florist_id")}><option value="">—</option>{staff("florist").map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select></Field>
          <Field label="Курьер"><select value={f.courier_id} onChange={set("courier_id")}><option value="">—</option>{staff("courier").map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select></Field>
        </div>
        {staffError && <p className="muted" role="status" style={{ fontSize: 12.5 }}>Список сотрудников не загрузился ({staffError}). Заказ можно создать без флориста и курьера.</p>}
        <Field label="Комментарий"><textarea rows={2} value={f.notes} onChange={set("notes")} /></Field>
        <div className="actions" style={{ alignItems: "center" }}>
          <b style={{ marginRight: "auto", fontSize: 16 }}>Итого: {money(total)}</b>
          <button type="button" className="btn" onClick={onClose}>Отмена</button>
          <button className="btn primary" disabled={busy}>{busy ? "Сохранение…" : "Создать заказ"}</button>
        </div>
      </form>
    </Modal>
  );
}

function OrderDrawer({ id, onClose, onChange }: { id: number; onClose: () => void; onChange: () => void }) {
  const { can, me } = useAuth();
  const money = useMoney();
  const { data: o, loading, error, reload } = useQuery<Order>(`/orders/${id}`);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [pay, setPay] = useState({ amount: "", method: "cash" });
  const done = () => { reload(); onChange(); };
  const move = useSubmit(async () => {});
  const payForm = useSubmit(async () => {
    await api.post(`/orders/${id}/payments`, { amount: pay.amount, method: pay.method });
    setPay({ ...pay, amount: "" });
    done();
  });

  const go = async (s: OrderStatus) => {
    move.setError(null);
    try { await api.post(`/orders/${id}/status`, { status: s }); done(); } catch (e) { move.setError((e as Error).message); }
  };
  const courierOnly = me?.role === "courier";

  return (
    <Modal title={o ? `Заказ #${o.number}` : "Заказ"} onClose={onClose} drawer>
      {loading && !o ? <Spinner /> : <ErrorBox msg={error} />}
      {o && (
        <>
          <div className="row" style={{ marginBottom: 12 }}><StatusBadge s={o.status} /><span className="muted right">{dt(o.created_at)}</span></div>
          <div className="kv"><span className="muted">Клиент</span><span>{o.customer ? `${o.customer.name} ${o.customer.phone ?? ""}` : "—"}</span></div>
          <div className="kv"><span className="muted">Флорист / курьер</span><span>{o.florist?.full_name ?? "—"} / {o.courier?.full_name ?? "—"}</span></div>
          <div className="kv"><span className="muted">Доставка</span><span>{o.delivery_address ?? "—"} · {dt(o.delivery_at)}</span></div>
          {o.notes && <div className="kv"><span className="muted">Комментарий</span><span>{o.notes}</span></div>}

          <h2 style={{ marginTop: 18 }}>Состав</h2>
          {o.items.map((i) => (
            <div className="kv" key={i.id}><span>{i.name} × {qty(i.qty)}</span><span className="mono">{money(i.line_total)}</span></div>
          ))}
          {num(o.delivery_fee) > 0 && <div className="kv"><span className="muted">Доставка</span><span className="mono">{money(o.delivery_fee)}</span></div>}
          {num(o.discount) > 0 && <div className="kv"><span className="muted">Скидка</span><span className="mono">−{money(o.discount)}</span></div>}
          <div className="kv"><b>Итого</b><b className="mono">{money(o.total)}</b></div>
          <div className="kv"><span className="muted">Оплачено</span><span className="mono">{money(o.paid)}</span></div>
          <div className="kv"><span className="muted">Остаток</span><b className={`mono ${num(o.balance) > 0 ? "neg" : ""}`}>{money(o.balance)}</b></div>

          {o.payments.length > 0 && <>
            <h2 style={{ marginTop: 18 }}>Платежи</h2>
            {o.payments.map((p) => <div className="kv" key={p.id}><span>{METHOD_LABEL[p.method]} · {dt(p.paid_at)}</span><span className="mono">{money(p.amount)}</span></div>)}
          </>}

          {!courierOnly && o.status !== "cancelled" && num(o.balance) > 0 && (
            <form onSubmit={payForm.submit} style={{ marginTop: 14 }}>
              <ErrorBox msg={payForm.error} />
              <div className="row">
                <input type="number" step="0.01" min="0.01" max={o.balance} required placeholder={`Сумма (до ${o.balance})`} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} aria-label="Сумма оплаты" />
                <select className="auto" style={{ width: 130 }} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                  {Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <button className="btn primary auto" disabled={payForm.busy}>Принять оплату</button>
              </div>
            </form>
          )}

          <ErrorBox msg={move.error} />
          <div className="actions" style={{ justifyContent: "flex-start", marginTop: 18 }}>
            {NEXT_STATUS[o.status].filter((s) => !courierOnly || (o.status === "ready" && s === "delivering") || (o.status === "delivering" && s === "completed")).map((s) => (
              <button key={s} className="btn primary" onClick={() => go(s)}>→ {STATUS_LABEL[s]}</button>
            ))}
            {!courierOnly && can("owner", "manager", "florist") && !["completed", "cancelled"].includes(o.status) && (
              <button className="btn danger" onClick={() => setConfirmCancel(true)}>Отменить заказ</button>
            )}
          </div>
          {confirmCancel && (
            <Confirm title={`Отменить заказ #${o.number}?`} confirmLabel="Отменить заказ"
              text={o.status === "new" ? "Заказ будет отменён." : "Заказ будет отменён, а списанные со склада товары вернутся на остатки."}
              onConfirm={async () => { await api.post(`/orders/${id}/status`, { status: "cancelled" }); done(); }}
              onClose={() => setConfirmCancel(false)} />
          )}
        </>
      )}
      <div className="actions"><button className="btn" onClick={onClose}>Закрыть</button></div>
    </Modal>
  );
}
