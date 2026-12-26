/**
 * Where the owner signs in. There is no public sign-up.
 *
 * @module auth
 */

import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useSiteSettings } from "@/hooks/usePortfolioData";
import { plainText } from "@/lib/homeContent";
import logoMark from "@/assets/logo-mark.png";

export function Auth() {
  useDocumentMeta("Sign in | Dileep Adari");
  const navigate = useNavigate();
  const { signIn, user } = useAuth();
  const { settings } = useSiteSettings();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) navigate("/");
  }, [user, navigate]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const { error } = await signIn(form.get("username") as string, form.get("password") as string);
    setBusy(false);
    if (error) setError(error.message);
    else navigate("/");
  };

  return (
    <main className="pf pf-contact pf-fill">
      <div className="pf-wrap pf-page pf-signin">
        <form className="pf-form" onSubmit={submit}>
          <img src={logoMark} alt="" />
          <h1>{plainText(settings.auth_title) || "Owner sign in"}</h1>
          {settings.auth_description && <p>{plainText(settings.auth_description)}</p>}
          <label className="pf-field"><span className="pf-label">Username</span><input name="username" required autoComplete="username" /></label>
          <label className="pf-field"><span className="pf-label">Password</span><input name="password" type="password" required autoComplete="current-password" /></label>
          <p role="alert" className="pf-form-error">{error}</p>
          <button type="submit" className="pf-cta" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
        </form>
      </div>
    </main>
  );
}
