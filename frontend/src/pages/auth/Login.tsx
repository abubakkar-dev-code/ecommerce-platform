import PasswordInput from "../../componenets/UI/PasswordInput";
import { FcGoogle } from "react-icons/fc";
import { useState } from "react";
import authService from "../../services/authService";
import toast from "react-hot-toast";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { isAxiosError } from "axios";
import { setCredentials } from "../../redux/slices/authSlice";
import { loginSchema } from "../../services/accountValidation";

interface LoginResponse {
  data?: {
    user?: {
      _id?: string;
      id?: string;
      name: string;
      email: string;
      role: string;
    };
  };
}

interface LoginErrorResponse {
  message?: string;
}

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setErrors("");
    setInvalidField("");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    const result = loginSchema.safeParse(formData);
    if (!result.success) {
      const message = result.error.issues[0].message;
      setErrors(message);
      const field = String(result.error.issues[0].path[0] ?? "");
      setInvalidField(field);
      e.currentTarget.querySelector<HTMLInputElement>("input[name='" + field + "']")?.focus();
      return;
    }
    setLoading(true);
    setErrors("");
    setInvalidField("");
    try {
      const response: LoginResponse = await authService.login(result.data);
      const { user } = response.data ?? {};
      if (!user) {
        throw new Error("The login response was incomplete. Please try again.");
      }

      dispatch(setCredentials({ user }));
      toast.success("Login successful", { id: "login-form" });
      const from = location.state?.from;
      navigate(typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && !from.startsWith("/auth") ? from : "/", { replace: true });
    } catch (error) {
      const message = isAxiosError<LoginErrorResponse>(error)
        ? (error.response?.data?.message ?? "Login failed. Please try again.")
        : error instanceof Error
          ? error.message
          : "Login failed. Please try again.";
      toast.error(message, { id: "login-form" });
      setErrors(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-form">
      <div>
        <div className="mb-3">
          <h1>Sign in</h1>
          <p className="mt-2 text-sm text-muted">
            Access your account and orders.
          </p>
        </div>
        <div className="mt-6">
          <form noValidate onSubmit={handleSubmit}>
            <div className="flex flex-col">
              <label htmlFor="email" className="mb-2 font-bold text-sm">
                Email
              </label>
              <input
                id="email"
                name="email"
                aria-invalid={invalidField === "email" || undefined}
                aria-describedby={invalidField === "email" ? "auth-error" : undefined}
                className="store-input"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email address"
              />
            </div>
            <div className="flex flex-col mt-5">
              <label htmlFor="password" className="mb-2 font-bold text-sm">
                Password
              </label>
              <PasswordInput
                id="password"
                className="store-input"

                name="password"
                aria-invalid={invalidField === "password" || undefined}
                aria-describedby={invalidField === "password" ? "auth-error" : undefined}
                autoComplete="current-password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
              />
            </div>
            {errors && <p role="alert" id="auth-error" className="store-alert mt-4">{errors}</p>}
            <div className="mt-5 flex flex-col gap-5">
              <button
                type="submit"
                disabled={loading}
                className="store-button w-full"
              >
                {loading ? (
                  <>
                    {" "}
                    <span className="inline-block mr-2 h-4 w-4 rounded-full border-2 border-white border-t-transparent motion-safe:animate-spin"></span>
                    Signing in
                  </>
                ) : (
                  "Sign in"
                )}
              </button>

            </div>
            {import.meta.env.VITE_GOOGLE_OAUTH_ENABLED === "true" && <>
              <div className="my-4 flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</div>
              <a className="store-secondary w-full" href={`${(import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "")}/users/google`}>
                <FcGoogle className="size-5" aria-hidden="true" /> Continue with Google
              </a>
            </>}
            <div className="mt-5 text-center">
              <p className="mb-2 text-muted font-bold text-sm">
                Don't have an account?
                <span className="text-primary font-bold text-sm ml-2">
                  <Link to="/auth/register"> Register</Link>
                </span>
              </p>
              <p className="mt-2 text-muted font-bold text-sm">
                Forgot your password?
                <span className="text-primary font-bold text-sm ml-2">
                  <Link to="/auth/forgot-password">Reset password</Link>
                </span>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
