import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Copy } from "lucide-react";
import { Button, Card, ErrorState, Field, Logo, PageLoader, TextArea, TextInput, useToast } from "../../components/ui";
import { ApiError, api } from "../../lib/api";
import { copyText } from "../../lib/copy";
import { longDay, naira } from "../../lib/fee";
import type { Place } from "../../lib/types";
import { useApi } from "../../lib/useApi";

/** What an accepted learner sees until their place is confirmed: how to pay, or how to ask for a waiver. */
export default function PlacePage({ token, onConfirmed }: { token: string; onConfirmed: () => void }) {
  const { data, setData, error, reload } = useApi<Place>(`/learner/${token}/place`);
  if (error && !data) return <Shell><ErrorState message={error.message} action={<Button onClick={reload}>Try again</Button>} /></Shell>;
  if (!data) return <Shell><PageLoader /></Shell>;
  const check = <Button variant="secondary" className="mt-6" onClick={() => { reload(); onConfirmed(); }}>Check again</Button>;
  const help = data.contact_email && <p className="mt-8 text-[15px] text-ink-soft">Something wrong? Email <a className="font-medium text-ink underline underline-offset-2" href={`mailto:${data.contact_email}`}>{data.contact_email}</a>.</p>;

  if (data.confirmed) return <Shell><Title>Your place is confirmed.</Title><Button className="mt-6" onClick={onConfirmed}>Open my dashboard</Button></Shell>;
  if (data.status === "sent") {
    return <Shell><Title>Thanks, {data.first_name}. We're checking your payment.</Title>
      <Lead>A person on the team checks each one. When we've confirmed it, we'll email you and your dashboard will open at this same link. Keep your receipt until then.</Lead>{check}{help}</Shell>;
  }
  if (data.status === "asked") {
    return <Shell><Title>We've got your request, {data.first_name}.</Title>
      <Lead>A person will read your reason and decide. We'll email you either way. Your place is held while you wait, so there's nothing to pay now.</Lead>{check}{help}</Shell>;
  }
  return (
    <Shell>
      <p className="text-[15px] text-ink-soft">{data.cohort_name}</p>
      <Title>You have a place, {data.first_name}.</Title>
      <Lead>Pay a one-time commitment fee of <b className="font-medium text-ink">{naira(data.amount)}</b> to confirm it. {data.use}</Lead>
      {data.status === "declined" && <p className="mt-5 rounded-xl bg-sun-100 px-4 py-3 text-[15px] text-[#6b4a00]">We read your waiver request, but we can't waive the fee this time. We've given you more time to pay.</p>}
      <p className="mt-5 text-[15px] font-medium">{data.overdue ? `The deadline was ${longDay(data.due_on)}. Your place is still open for now, so pay today to keep it.` : `Pay by ${longDay(data.due_on)}.`}</p>
      <Bank place={data} />
      <Paid token={token} onDone={setData} />
      {data.status !== "declined" && <Waiver token={token} onDone={setData} />}
      {help}
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="akada-ui min-h-dvh">
      <header className="flex h-16 items-center border-b border-line px-4 sm:px-6"><Logo /></header>
      <main className="mx-auto max-w-xl px-4 pb-24 pt-10 sm:px-6 sm:pt-16">{children}</main>
    </div>
  );
}
const Title = ({ children }: { children: ReactNode }) => <h1 className="mt-1 text-[34px] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[44px]">{children}</h1>;
const Lead = ({ children }: { children: ReactNode }) => <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">{children}</p>;

function Bank({ place }: { place: Place }) {
  const toast = useToast();
  return (
    <Card className="mt-6 p-5 sm:p-6">
      <h2 className="text-lg font-medium">1. Send the money</h2>
      <dl className="mt-3 divide-y divide-line">
        <div className="flex items-center justify-between gap-4 py-3">
          <div><dt className="text-sm text-ink-soft">Account number</dt><dd className="text-[24px] font-semibold tabular-nums tracking-wide">{place.bank.number}</dd></div>
          <Button size="sm" variant="secondary" onClick={async () => toast(await copyText(place.bank.number) ? "Account number copied" : "Couldn't copy. Press and hold the number instead.")}><Copy className="h-4 w-4" aria-hidden /> Copy</Button>
        </div>
        {([["Bank", place.bank.name], ["Account name", place.bank.holder], ["Amount", naira(place.amount)]] as const).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-ink-soft">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-ink-soft">Check that your bank app shows the same account name before you send. We'll never ask for your PIN, password or card details.</p>
    </Card>
  );
}

/** Send a form to one of the place endpoints, keeping the error beside the field. */
function useSend(path: string, onDone: (p: Place) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(body: Record<string, string>) {
    setBusy(true); setError("");
    try { onDone(await api.post<Place>(path, body)); window.scrollTo({ top: 0 }); }
    catch (e) { const err = e as ApiError; setError(Object.values(err.errors)[0] ?? err.message); }
    finally { setBusy(false); }
  }
  return { busy, error, setError, send };
}

function Paid({ token, onDone }: { token: string; onDone: (p: Place) => void }) {
  const [payer, setPayer] = useState("");
  const { busy, error, setError, send } = useSend(`/learner/${token}/place/paid`, onDone);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (payer.trim().length < 2) return setError("Enter the name on the account you paid from.");
    send({ payer });
  }
  return (
    <Card className="mt-4 p-5 sm:p-6">
      <h2 className="text-lg font-medium">2. Tell us you've paid</h2>
      <form onSubmit={submit} className="mt-3 space-y-4" noValidate>
        <Field label="Name on the account you paid from" htmlFor="payer" hint="So we can find your payment. It's fine if someone paid for you." error={error}>
          <TextInput id="payer" maxLength={120} value={payer} invalid={!!error} onChange={(e) => { setPayer(e.target.value); setError(""); }} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>I've paid</Button>
      </form>
    </Card>
  );
}

function Waiver({ token, onDone }: { token: string; onDone: (p: Place) => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { busy, error, setError, send } = useSend(`/learner/${token}/place/waiver`, onDone);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 40) return setError("Tell us a bit more, at least a sentence or two, so we can decide fairly.");
    send({ reason });
  }
  return (
    <section className="mt-10 border-t border-line pt-8">
      <h2 className="text-lg font-medium">Can't afford the fee?</h2>
      <p className="mt-1 text-ink-soft">You can ask us to waive it. Write to us and explain why. A person reads every request, and it isn't automatic.</p>
      {!open ? <Button variant="secondary" className="mt-4" onClick={() => setOpen(true)}>Ask for a waiver</Button> : (
        <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
          <Field label="Why can't you pay the fee?" htmlFor="reason" hint="Tell us about your situation, and what you'd do to finish the course." error={error}>
            <TextArea id="reason" rows={5} maxLength={1000} autoFocus value={reason} invalid={!!error} onChange={(e) => { setReason(e.target.value); setError(""); }} />
          </Field>
          <p className="text-sm text-ink-soft">Only the people who decide can read this. We delete it once we've decided.</p>
          <Button type="submit" loading={busy}>Send my request</Button>
        </form>
      )}
    </section>
  );
}
