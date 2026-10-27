import { useState } from "react";
import { useQuery } from "../hooks";
import type { AuditEntry, Page } from "../types";
import { Empty, ErrorBox, Pager, Spinner, dt } from "../ui";

const ENTITIES = ["", "order", "payment", "product", "expense", "customer", "user"];

export default function Audit() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const { data, loading, error } = useQuery<Page<AuditEntry>>("/audit", { page, page_size: 30, entity });
  return (
    <>
      <div className="head"><div className="grow"><h1>Журнал изменений</h1><p>Кто, когда и что изменил.</p></div></div>
      <div className="bar"><select value={entity} onChange={(e) => { setPage(1); setEntity(e.target.value); }}>
        {ENTITIES.map((e) => <option key={e} value={e}>{e || "Все объекты"}</option>)}</select></div>
      <div className="card" style={{ padding: 0 }}>
        <ErrorBox msg={error} />
        {loading && !data ? <Spinner /> : data && data.items.length === 0 ? <Empty title="Записей нет" /> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Время</th><th>Кто</th><th>Объект</th><th>Действие</th><th>Детали</th></tr></thead>
            <tbody>{data?.items.map((a) => (
              <tr key={a.id}><td className="muted">{dt(a.created_at)}</td><td>{a.user_name ?? "—"}</td><td>{a.entity} #{a.entity_id}</td><td>{a.action}</td>
                <td className="muted" style={{ fontSize: 12.5 }}>{a.changes ? JSON.stringify(a.changes) : ""}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {data && <Pager page={page} size={30} total={data.total} onPage={setPage} />}
    </>
  );
}
