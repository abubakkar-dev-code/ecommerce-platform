import PasswordInput from "../../componenets/UI/PasswordInput";
import { useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/api";
import apiError from "../../services/apiError";
import { forgotPasswordSchema, resetPasswordSchema } from "../../services/accountValidation";

function RecoveryForm({ token }: { token?: string }) {
  const reset = token !== undefined;
  const valid = !reset || /^[a-f\d]{64}$/i.test(token);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const successMessage = reset ? "Your password was updated." : "If the email belongs to an account, a reset link will be sent.";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid || pending.current) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const result = (reset ? resetPasswordSchema : forgotPasswordSchema).safeParse(fields);
    if (!result.success) {
      const { message, path } = result.error.issues[0];
      const field = String(path[0] ?? "");
      setError(message);
      setInvalidField(field);
      const control = form.elements.namedItem(field);
      if (control instanceof HTMLElement) control.focus();
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    setInvalidField("");
    try {
      if (reset) {
        await api.put("/users/reset-password", result.data, { params: { token } });
      } else {
        await api.post("/users/forgot-password", result.data);
      }
      form.reset();
      setDone(true);
      toast.success(successMessage, { id: "password-recovery-form" });
    } catch (failure) {
      const message = apiError(failure, "Could not complete your password request.");
      setError(message);
      toast.error(message, { id: "password-recovery-form" });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const fieldError = (field: string) => invalidField === field
    ? { "aria-invalid": true, "aria-describedby": "recovery-error" }
    : {};
  return <section className="auth-form">
    <div className="grid gap-5">
      <h1>{reset ? "Set a new password" : "Reset your password"}</h1>
      {error && <p id="recovery-error" role="alert" className="store-alert">{error}</p>}
      {!valid ? <p role="alert">This reset link is incomplete. <Link to="/auth/forgot-password" className="text-primary">Request a new link</Link>.</p>
        : done ? <p role="status" className="store-empty">{successMessage}</p>
        : <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4" onChange={() => {
          if (invalidField) { setError(""); setInvalidField(""); }
        }}>
          {reset ? <>
            <div className="grid gap-1 text-sm font-semibold">
              <label htmlFor="recovery-new-password">New password</label>
              <PasswordInput id="recovery-new-password" name="newPassword" minLength={8} autoComplete="new-password" required {...fieldError("newPassword")} />
            </div>
            <div className="grid gap-1 text-sm font-semibold">
              <label htmlFor="recovery-confirm-password">Confirm password</label>
              <PasswordInput id="recovery-confirm-password" name="confirmPassword" minLength={8} autoComplete="new-password" required {...fieldError("confirmPassword")} />
            </div>
          </> : <label className="grid gap-1 text-sm font-semibold">Email
            <input name="email" type="email" autoComplete="email" maxLength={254} required className="store-input" {...fieldError("email")} />
          </label>}
          <button disabled={busy} className="store-button">
            {busy ? "Submitting..." : reset ? "Update password" : "Send reset link"}
          </button>
        </form>}
      {done && <Link to="/auth/login" className="store-link">Sign in</Link>}
    </div>
  </section>;
}

export function ForgotPassword() { return <RecoveryForm />; }

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  return <RecoveryForm key={token} token={token} />;
}
