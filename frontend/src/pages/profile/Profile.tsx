import PasswordInput from "../../componenets/UI/PasswordInput";
import BackButton from "../../componenets/UI/BackButton";
import { useRef, useState, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/api";
import { clearCredentials, setCredentials, type User } from "../../redux/slices/authSlice";
import type { RootState } from "../../redux/store";
import apiError from "../../services/apiError";
import { changePasswordSchema, profileSchema } from "../../services/accountValidation";
import BrowserSessions from "./BrowserSessions";

const input = "store-input";
const button = "store-button";

export default function Profile() {
  const user = useSelector((state: RootState) => state.userInfo.users);
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  const submit = async (event: FormEvent<HTMLFormElement>, mode: "profile" | "password") => {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const result = (mode === "profile" ? profileSchema : changePasswordSchema)
      .safeParse(Object.fromEntries(new FormData(form)));
    if (!result.success) {
      const message = result.error.issues[0].message;
      setError(message);
      toast.error(message, { id: "profile-form" });
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      if (mode === "profile") {
        const { data } = await api.put<{ data: User }>("/users/update-profile", result.data);
        dispatch(setCredentials({ user: data.data }));
        toast.success("Profile saved", { id: "profile-form" });
      } else {
        await api.put("/users/update-password", result.data);
        form.reset();
        toast.success("Password updated. Sign in again.", { id: "profile-form" });
        dispatch(clearCredentials());
      }
    } catch (failure) {
      const message = apiError(failure, "Could not save your changes.");
      setError(message);
      toast.error(message, { id: "profile-form" });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const requestVerification = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await api.post("/users/email-verification");
      toast.success("Check your inbox for the verification link.");
    } catch (failure) {
      setError(apiError(failure, "Could not send the verification email."));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  if (!user) return null;
  return <section className="store-page space-y-6">
    <header className="store-page-header">
      <BackButton fallbackTo="/" />
      <h1 className="store-title">Your account</h1>
      <nav aria-label="Account shortcuts" className="flex flex-wrap gap-2 pt-3">
        <Link className="store-secondary" to="/orders">Orders</Link><Link className="store-secondary" to="/wishlist">Wishlist</Link><Link className="store-secondary" to="/checkout#shipping-addresses">Saved addresses</Link>
      </nav>
    </header>
    {error && <p role="alert" className="store-alert">{error}</p>}
    <div className="grid items-start gap-5 md:grid-cols-2">
      <form noValidate key={JSON.stringify([user._id, user.name, user.email])} onSubmit={(event) => void submit(event, "profile")} className="store-panel grid min-w-0 gap-4">
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Personal information</h2>
        <label className="grid gap-1 text-sm font-semibold">Name
          <input className={input} name="name" autoComplete="name" defaultValue={user.name} required />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Email
          <input className={input} type="email" name="email" autoComplete="email" defaultValue={user.email} required />
        </label>
        {user.emailVerified ? <p className="text-sm text-success">Email verified</p>
          : <button type="button" disabled={busy} onClick={() => void requestVerification()} className="store-link w-fit">Send email verification link</button>}
        <button disabled={busy} className={button}>Save profile</button>
      </form>
      <form noValidate onSubmit={(event) => void submit(event, "password")} className="store-panel grid min-w-0 gap-4">
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Change password</h2>
        <div className="grid gap-1 text-sm font-semibold">
          <label htmlFor="profile-current-password">Current password</label>
          <PasswordInput id="profile-current-password" name="currentPassword" autoComplete="current-password" required />
        </div>
        <div className="grid gap-1 text-sm font-semibold">
          <label htmlFor="profile-new-password">New password</label>
          <PasswordInput id="profile-new-password" name="newPassword" autoComplete="new-password" minLength={8} required />
        </div>
        <button disabled={busy} className={button}>Update password</button>
      </form>
    </div>
    <BrowserSessions />
  </section>;
}
