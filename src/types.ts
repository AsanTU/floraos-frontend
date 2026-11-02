export type Role = "owner" | "manager" | "florist" | "courier";
export type OrderStatus = "new" | "in_progress" | "ready" | "delivering" | "completed" | "cancelled";

export interface Page<T> { items: T[]; total: number; page: number; page_size: number }
export interface Shop { id: number; name: string; currency: string; timezone: string }
export interface User { id: number; email: string; full_name: string; role: Role; commission_pct: string; is_active: boolean }
export interface Me extends User { shop: Shop }
/** GET /staff/directory: what an order assignee pick-list needs (no email, commission or flags). Owner, manager and florist only. */
export interface StaffMember { id: number; full_name: string; role: Role }
export interface Customer { id: number; name: string; phone: string | null; notes: string | null; orders_count?: number; total_spent?: string; last_order_at?: string | null }
export interface Product { id: number; name: string; unit: string; stock_qty: string; min_qty: string; cost_price: string | null; sale_price: string; is_active: boolean; low_stock: boolean }
export interface Movement { id: number; product_name: string; type: string; qty_delta: string; qty_after: string; unit_cost: string | null; order_id: number | null; note: string | null; created_at: string }
export interface OrderRow {
  id: number; number: number; status: OrderStatus; customer: Customer | null;
  florist: { id: number; full_name: string } | null; courier: { id: number; full_name: string } | null;
  delivery_at: string | null; total: string; paid: string; balance: string; created_at: string;
}
export interface OrderItem { id: number; product_id: number | null; name: string; qty: string; unit_price: string; unit_cost: string | null; line_total: string }
export interface Payment { id: number; amount: string; method: string; note: string | null; paid_at: string }
export interface Order extends OrderRow {
  delivery_address: string | null; delivery_fee: string; discount: string; notes: string | null;
  items: OrderItem[]; payments: Payment[]; completed_at: string | null;
}
export interface Expense { id: number; category: string; description: string | null; amount: string; spent_on: string }
export interface Summary {
  period: { from: string; to: string }; orders_completed: number; revenue: string; cogs: string; gross_profit: string;
  commissions: string; writeoff_loss: string; operating_expenses: string; profit: string; avg_check: string;
  cash_received: string; cash_by_method: Record<string, string>; receivables: string;
  expenses_by_category: { category: string; amount: string }[];
}
export interface Dashboard {
  currency: string; today: Summary; month: Summary;
  revenue_last_14_days: { date: string; revenue: string }[];
  orders_by_status: Record<OrderStatus, number>; recent_orders: OrderRow[]; low_stock: Product[];
}
export interface AuditEntry { id: number; user_name: string | null; entity: string; entity_id: number | null; action: string; changes: Record<string, unknown> | null; created_at: string }
