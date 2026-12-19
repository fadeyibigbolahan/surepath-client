import { useEffect, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useMemberAuth } from "../../context/MemberAuthContext";
import api from "../../services/api";

export default function AcceptInvitationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");

  const { user, acceptInvitation } = useMemberAuth();

  const [invitation, setInvitation] = useState(null);
  const [checkingInvitation, setCheckingInvitation] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const validateToken = async () => {
      if (!token) {
        setError("This invitation link is missing its token.");
        setCheckingInvitation(false);
        return;
      }

      try {
        const response = await api.get(
          `/member-auth/invitation/${encodeURIComponent(token)}`,
        );

        if (active) {
          setInvitation(response.data.invitation || response.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              "This invitation is invalid, expired, or has already been used.",
          );
        }
      } finally {
        if (active) {
          setCheckingInvitation(false);
        }
      }
    };

    validateToken();

    return () => {
      active = false;
    };
  }, [token]);

  if (user) {
    return <Navigate to="/member/dashboard" replace />;
  }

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

    if (!form.password || !form.confirmPassword) {
      setError("Enter and confirm your password.");
      return;
    }

    if (form.password.length < 12) {
      setError("Your password must contain at least 12 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    try {
      setSubmitting(true);

      await acceptInvitation({
        token,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      navigate("/member/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to activate your account. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const member = invitation?.member || {};

  const memberName =
    [member.firstName, member.lastName].filter(Boolean).join(" ") ||
    invitation?.name ||
    "Member";

  const memberEmail = invitation?.email || member.email || "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
            Sure Path Benefits
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
            PATH
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Member Consultation Portal
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
          {checkingInvitation ? (
            <div className="py-8 text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />

              <p className="mt-4 text-sm text-slate-500">
                Validating your invitation...
              </p>
            </div>
          ) : error && !invitation ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600">
                !
              </div>

              <h2 className="mt-4 text-xl font-bold text-slate-950">
                Invitation unavailable
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">{error}</p>

              <button
                type="button"
                onClick={() => navigate("/member/login")}
                className="primary-button mt-6 w-full"
              >
                Go to member login
              </button>
            </div>
          ) : (
            <>
              <div className="mb-7">
                <h2 className="text-xl font-bold text-slate-950">
                  Activate your account
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Your PATH advocate has invited you to the member portal.
                  Create a password to activate your account.
                </p>
              </div>

              <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  Invitation details
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {memberName}
                </p>

                <p className="mt-1 text-sm text-slate-600">{memberEmail}</p>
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
                <div>
                  <label
                    htmlFor="member-new-password"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Create password
                  </label>

                  <div className="relative">
                    <input
                      id="member-new-password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Create a secure password"
                      autoComplete="new-password"
                      minLength={12}
                      required
                      disabled={submitting}
                      className="field-input pr-20"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-3 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">
                    Use at least 12 characters.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="member-confirm-password"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Confirm password
                  </label>

                  <div className="relative">
                    <input
                      id="member-confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="Enter your password again"
                      autoComplete="new-password"
                      minLength={12}
                      required
                      disabled={submitting}
                      className="field-input pr-20"
                    />

                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-3 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="primary-button w-full"
                >
                  {submitting ? "Activating account..." : "Activate account"}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Sure Path Benefits · PATH Consultation Engine
        </p>
      </div>
    </div>
  );
}
