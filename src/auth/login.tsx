import { useState } from "react";
import { useNavigate } from "react-router";
import { SIcon } from "../components/ui";
import { apiFetch, ApiError } from "../lib/api-client";
// aliased: this component already has a local `setEmail` state setter for the input field.
import { setEmail as persistEmail, setToken } from "../lib/auth-storage";
import LoginShowcase from "./login-showcase";
import "./login.css";

const googleLogo =
  "https://shipguard.nyc3.cdn.digitaloceanspaces.com/ShipGuard-Widget-Assets/assets/Logo-google-icon-PNG.png";
const appLogo =
  "https://shipguard.nyc3.cdn.digitaloceanspaces.com/ShipGuard-Widget-Assets/app-logo/Inhouse-Shipping-Protection.png";

const labelClass = "block text-[13px] leading-5 font-semibold text-brand-ink";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [error, setError] = useState("");

  type LoginResponse = {
    success: string;
    redirect: boolean;
    email: string;
    token: string;
    expiresIn: string;
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.append("email", email);
    formData.append("password", password);

    try {
      const data = await apiFetch<LoginResponse>("admin/api/login", {
        method: "POST",
        body: formData,
      });

      // The token is what the backend actually trusts; the email is only for display.
      setToken(data.token);
      persistEmail(data.email);
      navigate("/");
    } catch (err) {
      // The backend returns a real 401 with a deliberately generic message (it never reveals
      // whether the email or the password was wrong), plus 429 once the login rate limit trips.
      if (err instanceof ApiError && err.status === 429) {
        setError("Too many attempts. Please wait a few minutes and try again.");
      } else {
        setError("Login failed. Please check your credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-scene flex min-h-dvh">
      {/* Left: the form. On small screens it is a white card on the green backdrop. */}
      <main className="flex w-full flex-col items-center justify-center px-5 py-10 lg:w-[46%] lg:bg-white lg:bg-[radial-gradient(640px_440px_at_4%_2%,rgb(22_163_74/0.06),transparent_70%)]">
        <div className="login-rise w-full max-w-[400px]">
          <div className="mb-7 flex items-center justify-center gap-3">
            <img
              src={appLogo}
              alt=""
              className="size-11 rounded-xl shadow-lg shadow-green-600/25"
            />
            <h1 className="flex items-center gap-2.5 font-display text-[22px] leading-8 font-bold tracking-tight text-white lg:text-brand-ink">
              ShipGuard
              <span className="rounded-full bg-brand-glow/20 px-2.5 py-0.5 font-pui text-xs leading-5 font-semibold tracking-normal text-brand-glow lg:bg-green-100 lg:text-brand">
                Admin
              </span>
            </h1>
          </div>

          <form
            className="flex flex-col gap-4 rounded-2xl bg-white p-6 lg:rounded-none lg:bg-transparent lg:p-0"
            onSubmit={handleSubmit}
          >
            <div>
              <label htmlFor="email" className={labelClass}>
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="you@company.com"
                required
                className="login-input mt-1.5"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>
                <button
                  type="button"
                  aria-expanded={showResetHelp}
                  aria-controls="reset-help"
                  className={`rounded-sm text-[13px] leading-5 font-medium text-brand hover:underline ${focusRing}`}
                  onClick={() => setShowResetHelp(!showResetHelp)}
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  className="login-input pr-13"
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={`absolute inset-y-1.5 right-1.5 flex w-9.5 items-center justify-center rounded-lg opacity-70 hover:bg-brand-canvas hover:opacity-100 ${focusRing}`}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <SIcon type={showPassword ? "hide" : "view"} />
                </button>
              </div>
              <p
                id="reset-help"
                hidden={!showResetHelp}
                className="mt-2 rounded-xl bg-brand-tint px-3 py-2 text-[13px] leading-5 text-brand-ink"
              >
                Passwords can’t be reset from this page yet. Please ask your
                ShipGuard developer team.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] leading-5 font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <button
              disabled={loading}
              type="submit"
              className={`login-submit mt-1 h-[50px] w-full rounded-[13px] text-[15px] font-semibold text-white disabled:opacity-70 ${focusRing}`}
            >
              {loading ? "Logging in…" : "Log in"}
            </button>

            <div className="flex items-center gap-4 text-[13px] text-pui-text-subdued">
              <span className="h-px flex-1 bg-brand-border" />
              or
              <span className="h-px flex-1 bg-brand-border" />
            </div>

            {/* Google sign-in has no backend yet. */}
            <button
              type="button"
              disabled
              className="flex h-12 w-full items-center justify-center gap-2.5 rounded-[13px] border border-brand-border text-sm font-semibold text-pui-text-subdued"
            >
              <img className="size-4 opacity-60" src={googleLogo} alt="" />
              Sign in with Google
              <span className="rounded-full bg-brand-canvas px-2 py-0.5 text-[11px] leading-4 font-medium">
                Coming soon
              </span>
            </button>
          </form>
        </div>
      </main>

      {/* Right: what the team does here. */}
      <aside className="relative hidden flex-1 items-center justify-center overflow-hidden px-10 py-10 lg:flex">
        <div className="login-grid absolute inset-0" aria-hidden="true" />
        <LoginShowcase />
      </aside>
    </div>
  );
};

export default Login;
