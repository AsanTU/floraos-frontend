import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "./auth";
import type { OrderStatus } from "./types";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "Новый", in_progress: "В работе", ready: "Готов", delivering: "В доставке", completed: "Выполнен", cancelled: "Отменён",
};
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  new: ["in_progress"], in_progress: ["ready"], ready: ["delivering", "completed"], delivering: ["completed"], completed: [], cancelled: [],
};
export const MOVE_LABEL: Record<string, string> = {
  arrival: "Приход", writeoff: "Списание", order: "Заказ", order_return: "Возврат из заказа", adjustment: "Корректировка",
};
export const METHOD_LABEL: Record<string, string> = { cash: "Наличные", card: "Карта", transfer: "Перевод" };

export const num = (v: string | number | null | undefined) => Number(v ?? 0);
export function useMoney() {
  const cur = useAuth().me?.shop.currency ?? "KGS";
  return (v: string | number | null | undefined) =>
    `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(num(v))} ${cur}`;
}
export const qty = (v: string) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 }).format(num(v));
export const dt = (v: string | null) =>
  v ? new Date(v).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const StatusBadge = ({ s }: { s: OrderStatus }) => <span className={`badge b-${s}`}>{STATUS_LABEL[s]}</span>;
export const Spinner = () => <div className="spin" role="status" aria-label="Загрузка" />;
export const ErrorBox = ({ msg }: { msg: string | null }) => (msg ? <div className="err" role="alert">{msg}</div> : null);
export const Empty = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="empty"><b>{title}</b>{hint}</div>
);

export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div className="pager">
      <span>Всего: {total}</span>
      <span className="row" style={{ gap: 8 }}>
        <button className="btn sm auto" disabled={page <= 1} onClick={() => onPage(page - 1)}>←</button>
        <span className="auto">{page} / {pages}</span>
        <button className="btn sm auto" disabled={page >= pages} onClick={() => onPage(page + 1)}>→</button>
      </span>
    </div>
  );
}

export function Modal({ title, onClose, children, wide, drawer }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; drawer?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className={`overlay ${drawer ? "drawer" : ""}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}

/** Dangerous actions go through this instead of window.confirm. */
export function Confirm({ title, text, confirmLabel, onConfirm, onClose }: { title: string; text: string; confirmLabel: string; onConfirm: () => Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Modal title={title} onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>{text}</p>
      <ErrorBox msg={err} />
      <div className="actions">
        <button className="btn" onClick={onClose}>Назад</button>
        <button className="btn danger" disabled={busy} onClick={async () => {
          setBusy(true);
          try { await onConfirm(); onClose(); } catch (e) { setErr((e as Error).message); setBusy(false); }
        }}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

/** Wraps a submit handler with busy + error state. */
export function useSubmit(fn: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return {
    busy, error, setError,
    submit: async (e?: { preventDefault: () => void }) => {
      e?.preventDefault();
      setBusy(true); setError(null);
      try { await fn(); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
    },
  };
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="field"><label>{label}</label>{children}</div>
);
