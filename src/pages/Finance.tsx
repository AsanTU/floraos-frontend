import { useState } from "react";
import { api } from "../api";
import { useQuery } from "../hooks";
import type { Expense, Page, Summary } from "../types";
import { Confirm, Empty, ErrorBox, Field, Modal, Pager, Spinner, num, useMoney, useSubmit, ymd } from "../ui";

export default function Finance() {
  const money = useMoney();
  const now = new Date();
  const [from, setFrom] = useState(ymd(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(ymd(now));
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState<Expense | null>(null);
  const range = { date_from: from, date_to: to };
  const sum = useQuery<Summary>("/finance/summary", range);
  const exp = useQuery<Page<Expense>>("/expenses", { ...range, page, page_size: 15 });
  const refresh = () => { sum.reload(); exp.reload(); };
  const s = sum.data;

  const Row = ({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) => (
    <div className="kv"><span className={strong ? "" : "muted"}>{strong ? <b>{label}</b> : label}</span><span className={`mono ${tone ?? ""}`}>{strong ? <b>{value}</b> : value}</span></div>
  );

  return (
    <>
      <div className="head">
        <div className="grow"><h1>Финансы</h1><p>Выручка признаётся при выполнении заказа. Деньги, долги и расходы считаются отдельно.</p></div>
        <button className="btn" onClick={() => api.download("/expenses/export.csv", "expenses.csv", range)}>Экспорт расходов</button>
        <button className="btn primary" onClick={() => setAdding(true)}>+ Расход</button>
      </div>
      <div className="bar">
        <input type="date" value={from} max={to} onChange={(e) => { setPage(1); setFrom(e.target.value); }} aria-label="С даты" />
        <span className="muted">—</span>
        <input type="date" value={to} min={from} onChange={(e) => { setPage(1); setTo(e.target.value); }} aria-label="По дату" />
      </div>
      <ErrorBox msg={sum.error} />
      {sum.loading && !s ? <Spinner /> : s && (
        <div className="grid g3">
          <div className="card">
            <h2>Прибыль и убытки</h2>
            <Row label="Выручка" value={money(s.revenue)} />
            <Row label="Себестоимость" value={`−${money(s.cogs)}`} />
            <Row label="Валовая прибыль" value={money(s.gross_profit)} />
            <Row label="Комиссии флористов" value={`−${money(s.commissions)}`} />
            <Row label="Списания (порча)" value={`−${money(s.writeoff_loss)}`} />
            <Row label="Операционные расходы" value={`−${money(s.operating_expenses)}`} />
            <Row label="Чистая прибыль" value={money(s.profit)} strong tone={num(s.profit) < 0 ? "neg" : "pos"} />
          </div>
          <div className="card">
            <h2>Деньги</h2>
            <Row label="Получено оплат" value={money(s.cash_received)} strong />
            {Object.entries(s.cash_by_method).map(([m, v]) => <Row key={m} label={{ cash: "Наличные", card: "Карта", transfer: "Перевод" }[m] ?? m} value={money(v)} />)}
            <Row label="Долги клиентов" value={money(s.receivables)} tone={num(s.receivables) > 0 ? "neg" : ""} />
            <Row label="Выполнено заказов" value={String(s.orders_completed)} />
            <Row label="Средний чек" value={money(s.avg_check)} />
          </div>
          <div className="card">
            <h2>Расходы по категориям</h2>
            {s.expenses_by_category.length === 0 ? <Empty title="Расходов нет" /> : s.expenses_by_category.map((c) => <Row key={c.category} label={c.category} value={money(c.amount)} />)}
          </div>
        </div>
      )}
      <h2 style={{ marginTop: 22 }}>Расходы</h2>
      <div className="card" style={{ padding: 0 }}>
        <ErrorBox msg={exp.error} />
        {exp.loading && !exp.data ? <Spinner /> : exp.data && exp.data.items.length === 0 ? <Empty title="Расходов за период нет" /> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Дата</th><th>Категория</th><th>Описание</th><th className="right">Сумма</th><th /></tr></thead>
            <tbody>{exp.data?.items.map((e) => (
              <tr key={e.id}><td>{e.spent_on}</td><td>{e.category}</td><td className="muted">{e.description}</td><td className="right mono">{money(e.amount)}</td>
                <td className="right"><button className="btn sm danger" onClick={() => setDel(e)}>Удалить</button></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {exp.data && <Pager page={page} size={15} total={exp.data.total} onPage={setPage} />}
      {adding && <AddExpense onClose={() => setAdding(false)} onDone={() => { setAdding(false); refresh(); }} />}
      {del && <Confirm title="Удалить расход?" text={`${del.category}: ${money(del.amount)} за ${del.spent_on}. Действие попадёт в журнал изменений.`} confirmLabel="Удалить"
        onConfirm={async () => { await api.del(`/expenses/${del.id}`); refresh(); }} onClose={() => setDel(null)} />}
    </>
  );
}

const CATEGORIES = ["Аренда", "Зарплата", "Закупка", "Реклама", "Доставка", "Коммунальные", "Прочее"];

function AddExpense({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ category: CATEGORIES[0], amount: "", spent_on: ymd(new Date()), description: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const { busy, error, submit } = useSubmit(async () => { await api.post("/expenses", { ...f, description: f.description || null }); onDone(); });
  return (
    <Modal title="Новый расход" onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorBox msg={error} />
        <div className="row">
          <Field label="Категория"><select value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Дата"><input type="date" required value={f.spent_on} onChange={set("spent_on")} /></Field>
        </div>
        <Field label="Сумма"><input type="number" required min="0.01" step="0.01" value={f.amount} onChange={set("amount")} autoFocus /></Field>
        <Field label="Описание"><input value={f.description} onChange={set("description")} /></Field>
        <div className="actions"><button type="button" className="btn" onClick={onClose}>Отмена</button><button className="btn primary" disabled={busy}>{busy ? "Сохранение…" : "Сохранить"}</button></div>
      </form>
    </Modal>
  );
}
