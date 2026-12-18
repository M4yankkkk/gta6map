import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { enterDemo } from "../lib/competition/demoAccounts";
import { CompetitionLayout } from "./CompetitionPages";

export function AuthPage({ register = false }: { register?: boolean }) {
  const [join, setJoin] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      await enterDemo(String(fields.get("username")).trim(), String(fields.get("password")),
        register ? { join, crew: String(fields.get("crew")) } : undefined);
      // Restart the app so no map selection or cached team data crosses sessions.
      window.location.replace("/crew");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open this demo account.");
      setPending(false);
    }
  }

  return (
    <CompetitionLayout compact>
      <article className="mission-sheet">
        <img src="/sherlocked.png" alt="SHERLOCKED 3.0" className="mx-auto mb-6 w-60" />
        <h1 className="mission-title text-center text-4xl">{register ? "Register" : "Log in"}</h1>
        <p className="mt-2 text-center text-sm text-slate-300">Local demo · Use a test password only.</p>
        <form className="demo-auth mt-6" onSubmit={submit}>
          <label>Username
            <input required name="username" autoComplete="username" maxLength={32} placeholder="Your callsign" />
          </label>
          <div className="relative">
            <label>Demo password
              <input required name="password" minLength={8} maxLength={128} type={visible ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"} placeholder="At least 8 characters" />
            </label>
            <button type="button" className="absolute right-0 bottom-0 grid size-11 place-items-center text-slate-300"
              aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {register && <>
            <div className="flex border-b border-white/10">
              <button type="button" className="mission-tab flex-1" aria-pressed={!join} onClick={() => setJoin(false)}>Create crew</button>
              <button type="button" className="mission-tab flex-1" aria-pressed={join} onClick={() => setJoin(true)}>Join crew</button>
            </div>
            <label>{join ? "Invite code" : "Crew name"}
              <input key={String(join)} required name="crew" maxLength={join ? 8 : 40}
                placeholder={join ? "From a crew in this browser" : "Name your crew"} />
            </label>
          </>}
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <button disabled={pending} className="mission-action h-11 w-full text-sm disabled:opacity-60">
            {pending ? "Please wait…" : register ? "Create account" : "Log in"} <ArrowRight size={16} />
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-300">
          {register ? "Already registered? " : "New to the campaign? "}
          <Link className="text-pink-200 underline" to={register ? "/login" : "/register"}>{register ? "Log in" : "Register"}</Link>
        </p>
      </article>
    </CompetitionLayout>
  );
}
