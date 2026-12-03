import PasswordInput from "../../componenets/UI/PasswordInput";
import { useState } from "react";
import { isAxiosError } from "axios";
import authService from "../../services/authService";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { registrationSchema } from "../../services/accountValidation";

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [loading, setLoading] = useState(false);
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
    const result = registrationSchema.safeParse(formData);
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
      const response = await authService.register(result.data);
      if (response) {
        toast.success("Registered successfully", { id: "registration-form" });
        navigate("/auth/login", { replace: true });
      }
    } catch (error) {
      const message = isAxiosError<{ message?: unknown }>(error)
        ? error.response?.data?.message
        : undefined;
      const feedback = typeof message === "string" ? message : "Registration failed";
      setErrors(feedback);
      toast.error(feedback, { id: "registration-form" });
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-form">
      <div>
        <div className="mb-3">
          <h1>Create your account</h1>
          <p className="mt-2 text-sm text-muted">
            Save items and track your orders.
          </p>
        </div>
        <div className="mt-6">
          <form noValidate onSubmit={handleSubmit}>
            <div className="flex flex-col">
              <label htmlFor="name" className="mb-2 font-bold text-sm">Name</label>
              <input
                className="store-input"
                type="text"
                name="name"
                aria-invalid={invalidField === "name" || undefined}
                aria-describedby={invalidField === "name" ? "auth-error" : undefined}
                id="name"
                autoComplete="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
              />
            </div>
            <div className="flex flex-col mt-5">
              <label htmlFor="email" className="mb-2 font-bold text-sm">Email</label>
              <input
                className="store-input"
                type="email"
                name="email"
                aria-invalid={invalidField === "email" || undefined}
                aria-describedby={invalidField === "email" ? "auth-error" : undefined}
                id="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email address"
              />
            </div>
            <div className="flex flex-col mt-5">
              <label htmlFor="password" className="mb-2 font-bold text-sm">Password</label>
              <PasswordInput
                className="store-input"

                name="password"
                aria-invalid={invalidField === "password" || undefined}
                aria-describedby={invalidField === "password" ? "auth-error" : undefined}
                id="password"
                autoComplete="new-password"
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
                    Registering
                  </>
                ) : (
                  "Register"
                )}
              </button>

            </div>
            <div className="mt-5 text-center">
              <p className="mb-2 text-muted font-bold text-sm">
                Already have an account?
                <span className="text-primary font-bold text-sm ml-2">
                  <Link to="/auth/login"> Login</Link>
                </span>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;
