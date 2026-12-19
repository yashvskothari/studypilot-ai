import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import api, { errMsg } from "../services/api";
import { useAuth } from "../auth";
import { Alert, PasswordInput, passwordHint } from "../ui";

function AuthLayout({ title, sub, children, foot }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand dark"><span className="mark" aria-hidden="true" /><span className="brand-text">StudyPilot</span></div>
        <h1>{title}</h1>
        {sub && <p className="hint">{sub}</p>}
        {children}
        {foot && <p className="auth-foot">{foot}</p>}
      </div>
    </div>
  );
}

const Submit = ({ busy, children }) => (
  <button className="btn hi wide-btn" disabled={busy}>
    {busy && <Loader2 size={16} className="spin" />} {children}
  </button>
);

// Shared "enter the 6-digit code" box + resend button with a 60s countdown
function OtpField({ email, purpose, value, onChange, setError, setInfo }) {
  const [wait, setWait] = useState(60);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const resend = async () => {
    setError(""); setInfo("");
    try {
      const r = await api.post("/auth/resend-otp", { email, purpose });
      setInfo(r.data.message); setWait(60);
    } catch (e) { setError(errMsg(e)); }
  };

  return (
    <>
      <label htmlFor="otp">6-digit code</label>
      <input id="otp" className="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
        placeholder="••••••" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} required />
      <button type="button" className="link small-link" onClick={resend} disabled={wait > 0}>
        {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
      </button>
    </>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await api.post("/auth/login", { email, password });
      login(r.data.token, r.data.user);
      nav("/");
    } catch (err) {
      if (err?.response?.data?.needsVerification) return nav("/verify", { state: { email, info: err.response.data.message } });
      setError(errMsg(err, "Could not log in."));
    } finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Welcome back" sub="Log in to your study space."
      foot={<>New here? <Link to="/register">Create an account</Link></>}>
      <Alert onClose={() => setError("")}>{error}</Alert>
      {state?.notice && <p className="note-ok">{state.notice}</p>}
      <form className="stack" onSubmit={submit}>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" required />
        <label htmlFor="password">Password</label>
        <PasswordInput id="password" value={password} onChange={setPassword} />
        <Link to="/forgot" className="small-link">Forgot password?</Link>
        <Submit busy={busy}>Log in</Submit>
      </form>
    </AuthLayout>
  );
}

export function Register() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError("");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      const r = await api.post("/auth/register", { name, email, password });
      nav("/verify", { state: { email: r.data.email, info: r.data.message } });
    } catch (err) { setError(errMsg(err, "Could not create the account.")); }
    finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Create your account" sub="Free. We'll email you a code to confirm your address."
      foot={<>Already have an account? <Link to="/login">Log in</Link></>}>
      <Alert onClose={() => setError("")}>{error}</Alert>
      <form className="stack" onSubmit={submit}>
        <label htmlFor="name">Your name</label>
        <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" required />
        <label htmlFor="password">Password</label>
        <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" minLength={8} />
        <label htmlFor="confirm">Confirm password</label>
        <PasswordInput id="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Type it again" />
        <p className="hint">{passwordHint}</p>
        <Submit busy={busy}>Create account</Submit>
      </form>
    </AuthLayout>
  );
}

export function VerifyEmail() {
  const { state } = useLocation();
  const { login } = useAuth();
  const nav = useNavigate();
  const email = state?.email;
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState(state?.info || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!email) nav("/login", { replace: true }); }, [email, nav]);
  if (!email) return null;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(""); setInfo("");
    try {
      const r = await api.post("/auth/verify-email", { email, otp });
      login(r.data.token, r.data.user);
      nav("/");
    } catch (err) { setError(errMsg(err, "Could not verify the code.")); }
    finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Check your email" sub={`We sent a 6-digit code to ${email}. It expires in 10 minutes.`}
      foot={<Link to="/login">Back to log in</Link>}>
      <Alert onClose={() => setError("")}>{error}</Alert>
      {info && <p className="note-ok">{info}</p>}
      <form className="stack" onSubmit={submit}>
        <OtpField email={email} purpose="verify" value={otp} onChange={setOtp} setError={setError} setInfo={setInfo} />
        <Submit busy={busy}>Verify and continue</Submit>
      </form>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const sendCode = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await api.post("/auth/forgot-password", { email });
      setInfo(r.data.message); setStep(2);
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  const reset = async (e) => {
    e.preventDefault(); setError(""); setInfo("");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { email, otp, newPassword: password });
      nav("/login", { replace: true, state: { notice: "Password updated. Please log in with your new password." } });
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Reset your password"
      sub={step === 1 ? "Enter your email and we'll send you a 6-digit code." : `Enter the code we sent to ${email} and choose a new password.`}
      foot={<Link to="/login">Back to log in</Link>}>
      <Alert onClose={() => setError("")}>{error}</Alert>
      {info && <p className="note-ok">{info}</p>}
      {step === 1 ? (
        <form className="stack" onSubmit={sendCode}>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" required />
          <Submit busy={busy}>Send code</Submit>
        </form>
      ) : (
        <form className="stack" onSubmit={reset}>
          <OtpField email={email} purpose="reset" value={otp} onChange={setOtp} setError={setError} setInfo={setInfo} />
          <label htmlFor="password">New password</label>
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="New password" minLength={8} />
          <label htmlFor="confirm">Confirm new password</label>
          <PasswordInput id="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Type it again" />
          <p className="hint">{passwordHint}</p>
          <Submit busy={busy}>Update password</Submit>
        </form>
      )}
    </AuthLayout>
  );
}
