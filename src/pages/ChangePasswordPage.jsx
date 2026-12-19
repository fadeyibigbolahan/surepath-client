import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const { changePassword } = useAuth();

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.newPassword.length < 12) {
      setError("Your new password must contain at least 12 characters.");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError("Your new passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await changePassword(form);

      navigate("/login", {
        replace: true,
        state: {
          message: "Your password has been changed. Please sign in again.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to change your password. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
            Sure Path Benefits
          </p>

          <h1 className="mt-4 text-2xl font-bold text-slate-950">
            Secure your account
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Before accessing PATH, replace your initial password with a private
            password known only to you.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {[
            {
              name: "currentPassword",
              label: "Initial password",
              placeholder: "Enter your current password",
            },
            {
              name: "newPassword",
              label: "New password",
              placeholder: "At least 12 characters",
            },
            {
              name: "confirmPassword",
              label: "Confirm new password",
              placeholder: "Enter your new password again",
            },
          ].map((field) => (
            <div key={field.name}>
              <label
                htmlFor={field.name}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                {field.label}
              </label>

              <input
                id={field.name}
                type={showPasswords ? "text" : "password"}
                name={field.name}
                value={form[field.name]}
                onChange={handleChange}
                placeholder={field.placeholder}
                required
                disabled={loading}
                autoComplete="new-password"
                className="field-input"
              />
            </div>
          ))}

          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
              disabled={loading}
              className="rounded border-slate-300"
            />
            Show passwords
          </label>

          <p className="text-xs leading-5 text-slate-400">
            Use a unique password of at least 12 characters. Avoid sharing your
            password with anyone.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="primary-button w-full"
          >
            {loading ? "Updating password..." : "Change password"}
          </button>
        </form>
      </div>
    </div>
  );
}
