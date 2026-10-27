import { useNavigate } from "react-router-dom";
import { useQuery } from "../hooks";
import type { Dashboard as D, OrderStatus } from "../types";
import { Empty, ErrorBox, qty, Spinner, StatusBadge, STATUS_LABEL, num, useMoney, dt } from "../ui";

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "pos" | "neg" }) {
  return <div className="card kpi"><div className="label">{label}</div><div className={`value ${tone ?? ""}`}>{value}</div>{sub && <div className="sub">{sub}</div>}</div>;
}

export default function Dashboard() {
  const { data, loading, error, reload } = useQuery<D>("/dashboard");
  const money = useMoney();
  const nav = useNavigate();
  if (loading && !data) return <Spinner />;
  if (error && !data) return <><ErrorBox msg={error} /><button className="btn" onClick={reload}>Повторить</button></>;
  if (!data) return null;
  const { today, month } = data;
  const max = Math.max(1, ...data.revenue_last_14_days.map((d) => num(d.revenue)));
  const active = (["new", "in_progress", "ready", "delivering"] as OrderStatus[]).reduce((s, k) => s + data.orders_by_status[k], 0);

  return (
    <>
      <div className="head"><div className="grow"><h1>Панель</h1><p>Показатели считаются по завершённым заказам, оплатам, складу и расходам.</p></div></div>
      <div className="grid g4">
        <Kpi label="Выручка сегодня" value={money(today.revenue)} sub={`Выполнено заказов: ${today.orders_completed}`} />
        <Kpi label="Прибыль за месяц" value={money(month.profit)} tone={num(month.profit) < 0 ? "neg" : "pos"} sub={`Выручка ${money(month.revenue)}`} />
        <Kpi label="Заказов в работе" value={String(active)} sub={`Новых: ${data.orders_by_status.new}`} />
        <Kpi label="Долги клиентов" value={money(month.receivables)} tone={num(month.receivables) > 0 ? "neg" : undefined} sub="Неоплаченные заказы" />
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card">
          <h2>Выручка за 14 дней</h2>
          <div className="chart">
            {data.revenue_last_14_days.map((d) => (
              <div className="col" key={d.date} title={`${d.date}: ${money(d.revenue)}`}>
                <div className="b" style={{ height: `${(num(d.revenue) / max) * 100}%` }} />
                <small>{d.date.slice(8)}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2>Заказы по статусам</h2>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => (
            <div className="kv" key={s}><StatusBadge s={s} /><b>{data.orders_by_status[s]}</b></div>
          ))}
        </div>
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card">
          <h2>Последние заказы</h2>
          {data.recent_orders.length === 0 ? <Empty title="Заказов пока нет" hint="Создайте первый заказ в разделе «Заказы»." /> : (
            <div className="tablewrap"><table><tbody>
              {data.recent_orders.map((o) => (
                <tr key={o.id} className="click" onClick={() => nav("/orders")}>
                  <td>#{o.number}</td><td>{o.customer?.name ?? "—"}</td><td><StatusBadge s={o.status} /></td>
                  <td className="right mono">{money(o.total)}</td><td className="muted">{dt(o.created_at)}</td>
                </tr>
              ))}
            </tbody></table></div>
          )}
        </div>
        <div className="card">
          <h2>Критические остатки</h2>
          {data.low_stock.length === 0 ? <Empty title="Всё в норме" hint="Позиций ниже минимума нет." /> : data.low_stock.map((p) => (
            <div className="kv" key={p.id}><span>{p.name}</span><span className="neg">{qty(p.stock_qty)} / {qty(p.min_qty)} {p.unit}</span></div>
          ))}
        </div>
      </div>
    </>
  );
}
