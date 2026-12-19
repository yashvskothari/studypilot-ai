import { useState } from "react";
import { LogOut, Sun, Moon, Trash2 } from "lucide-react";
import { useTheme } from "../theme";
import api, { errMsg, TOKEN_KEY } from "../services/api";
import { useAuth } from "../auth";
import { Alert, PageHead, PasswordInput, passwordHint } from "../ui";

function DeleteAccount() {
  const { logout } = useAuth();
  const [step, setStep] = useState(0); // 0 = closed, 1 = password, 2 = code
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => { setStep(0); setPassword(""); setOtp(""); setError(""); setInfo(""); };

  const request = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const r = await api.post("/auth/delete-account/request", { password });
      setInfo(r.data.message); setStep(2);
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  const confirm = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      await api.post("/auth/delete-account/confirm", { otp });
      logout(); // account is gone, go back to the login page
    } catch (err) { setError(errMsg(err)); setBusy(false); }
  };

  return (
    <div className="panel danger-zone stack narrow">
      <h2>Delete account</h2>
      <p className="hint">Permanently erases your account and all your subjects, notes, tasks and quizzes. This cannot be undone.</p>
      {step === 0 && (
        <button className="btn danger" style={{ alignSelf: "flex-start" }} onClick={() => setStep(1)}>
          <Trash2 size={16} /> Delete my account
        </button>
      )}
      {step === 1 && (
        <form className="stack" onSubmit={request}>
          <Alert onClose={() => setError("")}>{error}</Alert>
          <label htmlFor="delpw">Type your password to continue</label>
          <PasswordInput id="delpw" value={password} onChange={setPassword} />
          <div className="actions">
            <button className="btn danger" disabled={busy}>Email me a code</button>
            <button type="button" className="btn ghost" onClick={close}>Cancel</button>
          </div>
        </form>
      )}
      {step === 2 && (
        <form className="stack" onSubmit={confirm}>
          <Alert onClose={() => setError("")}>{error}</Alert>
          {info && <p className="note-ok">{info}</p>}
          <label htmlFor="delotp">6-digit code from your email</label>
          <input id="delotp" className="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="••••••" required />
          <div className="actions">
            <button className="btn danger" disabled={busy || otp.length !== 6}>Permanently delete</button>
            <button type="button" className="btn ghost" onClick={close}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function Account() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(""); setOk("");
    if (next !== confirm) return setError("The two new passwords don't match.");
    setBusy(true);
    try {
      const r = await api.post("/auth/change-password", { currentPassword: current, newPassword: next });
      localStorage.setItem(TOKEN_KEY, r.data.token); // keep this device logged in
      setOk("Password updated. We've emailed you a confirmation.");
      setCurrent(""); setNext(""); setConfirm("");
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Account" sub="Your login details." />
      <div className="panel">
        <h2>{user.name}</h2>
        <p className="hint">{user.email}</p>
        <button className="btn ghost" style={{ marginTop: 12 }} onClick={logout}><LogOut size={16} /> Log out</button>
      </div>
      <div className="panel">
        <h2>Appearance</h2>
        <div className="seg" role="group" aria-label="Theme">
          <button type="button" className={theme === "light" ? "on" : ""} onClick={() => setTheme("light")} aria-pressed={theme === "light"}><Sun size={15} /> Light</button>
          <button type="button" className={theme === "dark" ? "on" : ""} onClick={() => setTheme("dark")} aria-pressed={theme === "dark"}><Moon size={15} /> Dark</button>
        </div>
      </div>
      <form className="panel stack narrow" onSubmit={submit}>
        <h2>Change password</h2>
        <Alert onClose={() => setError("")}>{error}</Alert>
        {ok && <p className="note-ok">{ok}</p>}
        <label htmlFor="cur">Current password</label>
        <PasswordInput id="cur" value={current} onChange={setCurrent} />
        <label htmlFor="new">New password</label>
        <PasswordInput id="new" value={next} onChange={setNext} autoComplete="new-password" placeholder="New password" minLength={8} />
        <label htmlFor="conf">Confirm new password</label>
        <PasswordInput id="conf" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Type it again" />
        <p className="hint">{passwordHint}</p>
        <button className="btn" disabled={busy}>Update password</button>
      </form>
      <DeleteAccount />
    </>
  );
}
