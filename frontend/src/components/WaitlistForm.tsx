import { useState } from "react";
import type { FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { ApiError, api } from "../lib/api";
import { Button, TextInput } from "./ui";

/** The waitlist sign-up, used on the homepage's closing band and on /waitlist. */
export default function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<{ status: "idle" | "busy" | "done" | "error"; message?: string }>({ status: "idle" });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ status: "busy" });
    try {
      const r = await api.post<{ message: string }>("/waitlist", { email, website });
      setState({ status: "done", message: r.message });
    } catch (err) {
      setState({ status: "error", message: (err as ApiError).errors?.email ?? (err as ApiError).message });
    }
  }

  if (state.status === "done") {
    return (
      <div className="flex items-center gap-3 rounded-[12px] border border-[#e6e8eb] bg-white p-5">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-[#16a35f]" aria-hidden />
        <p className="font-medium">{state.message}</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="wl-email" className="text-[15px] font-medium text-ink">Email address</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <TextInput id="wl-email" type="email" required placeholder="you@example.com" value={email}
          onChange={(e) => setEmail(e.target.value)} autoComplete="email" invalid={state.status === "error"}
          className="h-12 !rounded-lg border-[#e6e8eb] bg-white sm:flex-1" />
        <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden />
        <Button type="submit" size="lg" className="h-12 !rounded-lg !bg-ink !text-white hover:!bg-[#2a2f2c]" loading={state.status === "busy"}>Notify me</Button>
      </div>
      {state.status === "error" && <p className="mt-3 text-sm font-medium text-[#b42318]" role="alert">{state.message}</p>}
      <p className="mt-3 text-[13px] text-[#5d636c]">We'll only use your email to tell you about Akada Labs. <a href="/privacy" className="underline hover:text-ink">Privacy notice</a></p>
    </form>
  );
}
