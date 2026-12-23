import { useState } from "react";
import { Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/AdminLayout";
import { AButton, Badge, Button, Card, EmptyState, ErrorState, PageLoader, useToast } from "../../components/ui";
import { ApiError, api } from "../../lib/api";
import { longDay, naira } from "../../lib/fee";
import { OCCUPATIONS, formatDate, label, learnerLink } from "../../lib/labels";
import type { Payment } from "../../lib/types";
import { useApi } from "../../lib/useApi";
import { whatsappLink } from "../../lib/whatsapp";

type Action = "paid" | "not_received" | "waive" | "decline" | "undo" | "release";
const ASK: Partial<Record<Action, (p: Payment) => string>> = {
  decline: (p) => `Decline ${p.name}'s request? They'll get more days to pay, and can't ask again on the site.`,
  release: (p) => `Give up ${p.name}'s place? Their link stops working, and running selection offers the place to the next person.`,
  undo: (p) => `Reopen ${p.name}'s payment? Their labs lock until it's confirmed again. Nothing they've done is lost.`,
};

export default function Payments() {
  const { data, error, reload } = useApi<{ on: boolean; rows: Payment[]; totals: { paid: number; received: number; waived: number } }>("/admin/payments");
  const [busy, setBusy] = useState("");
  const toast = useToast();
  if (error && !data) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;

  async function act(p: Payment, action: Action) {
    const question = ASK[action];
    if (question && !confirm(question(p))) return;
    setBusy(`${p.id}${action}`);
    try { toast((await api.post<{ message: string }>(`/admin/payments/${p.id}`, { action })).message); }
    catch (e) { toast((e as ApiError).message, "error"); }
    finally { setBusy(""); reload(); }
  }
  const button = (p: Payment, action: Action, text: string, variant: "primary" | "secondary" | "ghost" = "secondary") => (
    <Button size="sm" variant={variant} disabled={!!busy} loading={busy === `${p.id}${action}`} onClick={() => act(p, action)}>{text}</Button>
  );
  const chat = (p: Payment) => {
    const first = p.name.split(" ")[0];
    const text = `Hi ${first}, you have a place at Akada Labs. Please confirm it by ${longDay(p.due_on)}. How to pay, or ask for a waiver: ${learnerLink(p.token)}`;
    return whatsappLink(p.whatsapp, text) && <AButton size="sm" variant="secondary" href={whatsappLink(p.whatsapp, text)} target="_blank" rel="noopener noreferrer">WhatsApp</AButton>;
  };
  const of = (...statuses: Payment["status"][]) => data.rows.filter((p) => statuses.includes(p.status));
  const waiting = of("due", "declined").sort((a, b) => a.due_on.localeCompare(b.due_on));

  return (
    <>
      <PageHeader title="Payments" description="Accepted people pay the commitment fee, or get a waiver, before their labs open." />
      {!data.on && (
        <p className="mb-5 rounded-2xl bg-sun-100 px-4 py-3.5 text-[15px] text-[#6b4a00]">
          The fee is off, so nobody has to pay. To turn it on, add your bank details in <Link to="/admin/settings" className="font-semibold underline">Settings</Link>.
        </p>
      )}
      {data.rows.length === 0 ? (
        <Card><EmptyState icon={<Wallet className="h-6 w-6" />} title="No payments yet">People show here once they're accepted with the fee on.</EmptyState></Card>
      ) : (
        <div className="space-y-6">
          <p className="text-[15px]"><b className="font-semibold">{naira(data.totals.received)}</b> received from {data.totals.paid} {data.totals.paid === 1 ? "person" : "people"}. {data.totals.waived} waived.</p>
          <Group title="Payments to check" note="Find each one in your bank account before you confirm it." rows={of("sent")}
            detail={(p) => <>Paid from <b className="font-medium text-ink">{p.payer}</b>, {formatDate(p.updated_at, true)}</>}
            actions={(p) => <>{button(p, "paid", "Money received", "primary")}{button(p, "not_received", "Can't find it")}</>} />
          <Group title="Waiver requests" note="Reasons are private to admins, and deleted once you decide." rows={of("asked")}
            detail={(p) => <span className="mt-2 block whitespace-pre-wrap rounded-xl bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]">{p.reason}</span>}
            actions={(p) => <>{button(p, "waive", "Approve waiver", "primary")}{button(p, "decline", "Decline")}</>} />
          <Group title="Waiting for them" rows={waiting}
            detail={(p) => <>{p.overdue ? <span className="font-medium text-clay-700">Was due {longDay(p.due_on)}</span> : <>Due {longDay(p.due_on)}</>}{p.status === "declined" && " · waiver declined"}{!p.told && " · not emailed yet"}</>}
            actions={(p) => <>{chat(p)}{button(p, "paid", "Money received")}{button(p, "waive", "Waive")}{p.overdue && button(p, "release", "Give up place", "ghost")}</>} />
          <Group title="Confirmed" rows={of("paid", "waived")}
            detail={(p) => <Badge tone="good">{p.status === "paid" ? "Paid" : "Waived"}</Badge>}
            actions={(p) => button(p, "undo", "Undo", "ghost")} />
        </div>
      )}
    </>
  );
}

function Group({ title, note, rows, detail, actions }: { title: string; note?: string; rows: Payment[]; detail: (p: Payment) => React.ReactNode; actions: (p: Payment) => React.ReactNode }) {
  if (!rows.length) return null;
  return (
    <section aria-label={title}>
      <h3 className="text-lg font-semibold">{title} <span className="font-normal text-ink-faint">({rows.length})</span></h3>
      {note && <p className="text-sm text-ink-soft">{note}</p>}
      <Card className="mt-3"><ul className="divide-y divide-line">
        {rows.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
            <div className="min-w-0 flex-1">
              <p><Link to={`/admin/learners/${p.id}`} className="font-semibold hover:underline">{p.name}</Link> <span className="text-ink-soft">· {naira(p.amount)} · {label(OCCUPATIONS, p.occupation)}</span></p>
              <div className="mt-0.5 text-sm text-ink-soft">{detail(p)}</div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">{actions(p)}</div>
          </li>
        ))}
      </ul></Card>
    </section>
  );
}
