import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { useDebounced, useQuery } from "../hooks";
import type { Movement, Page, Product } from "../types";
import { Empty, ErrorBox, Field, Modal, MOVE_LABEL, Pager, Spinner, dt, num, qty, useMoney, useSubmit } from "../ui";

type Action = { kind: "arrival" | "writeoff"; p: Product } | { kind: "new" } | null;

export default function Inventory() {
  const { can } = useAuth();
  const [tab, setTab] = useState<"stock" | "moves">("stock");
  const [action, setAction] = useState<Action>(null);
  const [reloadKey, setReloadKey] = useState(0);
  return (
    <>
      <div className="head">
        <div className="grow"><h1>Склад</h1><p>Остатки меняются только через операции: приход, списание и заказы. Каждое движение сохраняется.</p></div>
        {can("owner", "manager") && <button className="btn" onClick={() => api.download("/products/export.csv", "inventory.csv")}>Экспорт CSV</button>}
        {can("owner", "manager") && <button className="btn primary" onClick={() => setAction({ kind: "new" })}>+ Товар</button>}
      </div>
      <div className="tabs">
        <button className={`tab ${tab === "stock" ? "on" : ""}`} onClick={() => setTab("stock")}>Остатки</button>
        <button className={`tab ${tab === "moves" ? "on" : ""}`} onClick={() => setTab("moves")}>История движений</button>
      </div>
      {tab === "stock" ? <Stock key={reloadKey} onAction={setAction} /> : <Moves key={reloadKey} />}
      {action && <ActionModal action={action} onClose={() => setAction(null)} onDone={() => { setAction(null); setReloadKey((k) => k + 1); }} />}
    </>
  );
}

function Stock({ onAction }: { onAction: (a: Action) => void }) {
  const money = useMoney();
  const { seesCosts } = useAuth();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const dq = useDebounced(q);
  const { data, loading, error } = useQuery<Page<Product>>("/products", { page, page_size: 20, q: dq, low_only: lowOnly });
  return (
    <>
      <div className="bar">
        <input className="search" placeholder="Поиск товара…" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
        <label style={{ display: "flex", gap: 6, alignItems: "center", margin: 0 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={lowOnly} onChange={(e) => { setPage(1); setLowOnly(e.target.checked); }} /> Только критические
        </label>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <ErrorBox msg={error} />
        {loading && !data ? <Spinner /> : data && data.items.length === 0 ? <Empty title="Товаров нет" hint="Добавьте первый товар кнопкой «+ Товар»." /> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Товар</th><th className="right">Остаток</th><th className="right">Минимум</th>{seesCosts && <th className="right">Себестоимость</th>}<th className="right">Цена</th><th /></tr></thead>
            <tbody>{data?.items.map((p) => (
              <tr key={p.id}>
                <td>{p.name} {p.low_stock && <span className="badge b-warn">Мало</span>}</td>
                <td className="right mono">{qty(p.stock_qty)} {p.unit}</td><td className="right mono muted">{qty(p.min_qty)}</td>
                {seesCosts && <td className="right mono">{money(p.cost_price)}</td>}<td className="right mono">{money(p.sale_price)}</td>
                <td className="right"><span className="row" style={{ justifyContent: "flex-end", gap: 6 }}>
                  {/* arrival carries the purchase price and moves the average cost: owner/manager only (API returns 403 otherwise) */}
                  {seesCosts && <button className="btn sm auto" onClick={() => onAction({ kind: "arrival", p })}>Приход</button>}
                  <button className="btn sm danger auto" onClick={() => onAction({ kind: "writeoff", p })}>Списать</button>
                </span></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {data && <Pager page={page} size={20} total={data.total} onPage={setPage} />}
    </>
  );
}

function Moves() {
  const money = useMoney();
  const { seesCosts } = useAuth();
  const [page, setPage] = useState(1);
  const { data, loading, error } = useQuery<Page<Movement>>("/stock-movements", { page, page_size: 25 });
  return (
    <>
      <div className="card" style={{ padding: 0 }}>
        <ErrorBox msg={error} />
        {loading && !data ? <Spinner /> : data && data.items.length === 0 ? <Empty title="Движений пока нет" /> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Дата</th><th>Товар</th><th>Тип</th><th className="right">Изменение</th><th className="right">Остаток после</th>{seesCosts && <th className="right">Цена за ед.</th>}<th>Комментарий</th></tr></thead>
            <tbody>{data?.items.map((m) => (
              <tr key={m.id}>
                <td className="muted">{dt(m.created_at)}</td><td>{m.product_name}</td><td>{MOVE_LABEL[m.type] ?? m.type}</td>
                <td className={`right mono ${num(m.qty_delta) < 0 ? "neg" : "pos"}`}>{num(m.qty_delta) > 0 ? "+" : ""}{qty(m.qty_delta)}</td>
                <td className="right mono">{qty(m.qty_after)}</td>{seesCosts && <td className="right mono">{money(m.unit_cost)}</td>}<td className="muted">{m.note}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {data && <Pager page={page} size={25} total={data.total} onPage={setPage} />}
    </>
  );
}

function ActionModal({ action, onClose, onDone }: { action: NonNullable<Action>; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ name: "", unit: "шт", min_qty: "0", cost_price: "0", sale_price: "0", initial_qty: "0", qty: "", unit_cost: "", note: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const { busy, error, submit } = useSubmit(async () => {
    if (action.kind === "new") {
      await api.post("/products", { name: f.name, unit: f.unit, min_qty: f.min_qty, cost_price: f.cost_price, sale_price: f.sale_price, initial_qty: f.initial_qty });
    } else if (action.kind === "arrival") {
      await api.post(`/products/${action.p.id}/arrival`, { qty: f.qty, unit_cost: f.unit_cost, note: f.note || null });
    } else {
      await api.post(`/products/${action.p.id}/writeoff`, { qty: f.qty, reason: f.note });
    }
    onDone();
  });
  const title = action.kind === "new" ? "Новый товар" : action.kind === "arrival" ? `Приход: ${action.p.name}` : `Списание: ${action.p.name}`;
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorBox msg={error} />
        {action.kind === "new" ? <>
          <Field label="Название"><input required value={f.name} onChange={set("name")} /></Field>
          <div className="row">
            <Field label="Единица"><input value={f.unit} onChange={set("unit")} /></Field>
            <Field label="Минимум"><input type="number" min="0" step="any" value={f.min_qty} onChange={set("min_qty")} /></Field>
            <Field label="Начальный остаток"><input type="number" min="0" step="any" value={f.initial_qty} onChange={set("initial_qty")} /></Field>
          </div>
          <div className="row">
            <Field label="Себестоимость"><input type="number" min="0" step="0.01" value={f.cost_price} onChange={set("cost_price")} /></Field>
            <Field label="Цена продажи"><input type="number" min="0" step="0.01" value={f.sale_price} onChange={set("sale_price")} /></Field>
          </div>
        </> : <>
          <div className="row">
            <Field label={`Количество (${action.p.unit})`}><input required type="number" min="0.001" step="any" value={f.qty} onChange={set("qty")} autoFocus /></Field>
            {action.kind === "arrival" && <Field label="Закупочная цена за ед."><input required type="number" min="0" step="0.01" value={f.unit_cost} onChange={set("unit_cost")} /></Field>}
          </div>
          <Field label={action.kind === "writeoff" ? "Причина списания" : "Комментарий (поставщик, накладная)"}>
            <input required={action.kind === "writeoff"} minLength={action.kind === "writeoff" ? 2 : undefined} value={f.note} onChange={set("note")} />
          </Field>
          {action.kind === "writeoff" && <p className="muted" style={{ fontSize: 12.5 }}>Сейчас на складе: {qty(action.p.stock_qty)} {action.p.unit}. Списание уменьшает прибыль на себестоимость.</p>}
        </>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Отмена</button>
          <button className={`btn ${action.kind === "writeoff" ? "danger" : "primary"}`} disabled={busy}>{busy ? "Сохранение…" : action.kind === "writeoff" ? "Списать" : "Сохранить"}</button>
        </div>
      </form>
    </Modal>
  );
}
