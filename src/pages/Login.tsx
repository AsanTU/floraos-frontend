import { useState } from "react";
import { useAuth } from "../auth";
import { ErrorBox, useSubmit } from "../ui";

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [f, setF] = useState({ shop_name: "", full_name: "", email: "", password: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const { busy, error, submit } = useSubmit(() => (mode === "login" ? login(f.email, f.password) : register(f)));

  return (
    <div className="auth">
      <form className="card" onSubmit={submit}>
        <div className="brand"><div className="logo">F</div><span>FloraOS</span></div>
        <h2 style={{ fontSize: 20 }}>{mode === "login" ? "Вход в панель" : "Регистрация магазина"}</h2>
        <ErrorBox msg={error} />
        {mode === "register" && (
          <>
            <div className="field"><label>Название магазина</label><input required minLength={2} value={f.shop_name} onChange={set("shop_name")} /></div>
            <div className="field"><label>Ваше имя</label><input required minLength={2} value={f.full_name} onChange={set("full_name")} /></div>
          </>
        )}
        <div className="field"><label>Email</label><input type="email" required autoComplete="username" value={f.email} onChange={set("email")} /></div>
        <div className="field"><label>Пароль</label><input type="password" required minLength={mode === "register" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} value={f.password} onChange={set("password")} />
          {mode === "register" && <small className="muted">Минимум 8 символов</small>}
        </div>
        <button className="btn primary" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>{busy ? "Подождите…" : mode === "login" ? "Войти" : "Создать магазин"}</button>
        <p className="muted" style={{ textAlign: "center", marginBottom: 0 }}>
          {mode === "login" ? "Новый магазин? " : "Уже есть аккаунт? "}
          <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === "login" ? "register" : "login"); }}>{mode === "login" ? "Зарегистрироваться" : "Войти"}</a>
        </p>
      </form>
    </div>
  );
}
