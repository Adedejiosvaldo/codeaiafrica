import { useState } from "react";
import { Users } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/AdminLayout";
import { Button, Card, EmptyState, ErrorState, PageLoader, useToast } from "../../components/ui";
import { ApiError, api } from "../../lib/api";
import type { LearnerRow } from "../../lib/types";
import { useApi } from "../../lib/useApi";

export default function Groups() {
  const { data, error, reload } = useApi<{ learners: LearnerRow[] }>("/admin/learners");
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (error) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;
  const numbers = [...new Set(data.learners.map((l) => l.group_no).filter((n): n is number => n !== null))].sort((a, b) => a - b);
  const waiting = data.learners.filter((l) => l.group_no === null);
  const next = (numbers[numbers.length - 1] ?? 0) + 1;

  async function auto() {
    setBusy(true);
    try { toast((await api.post<{ message: string }>("/admin/groups/auto")).message); reload(); } catch (e) { toast((e as ApiError).message, "error"); } finally { setBusy(false); }
  }
  async function move(l: LearnerRow, to: number) {
    try { await api.patch(`/admin/learners/${l.id}`, { group_no: to }); reload(); } catch (e) { toast((e as ApiError).message, "error"); }
  }
  const person = (l: LearnerRow) => (
    <li key={l.id} className="flex items-center justify-between gap-3 py-2">
      <Link to={`/admin/learners/${l.id}`} className="min-w-0 truncate hover:underline">{l.name}</Link>
      <select aria-label={`Group for ${l.name}`} value={l.group_no ?? 0} onChange={(e) => move(l, Number(e.target.value))} className="h-9 shrink-0 rounded-lg border border-line-strong bg-card px-2 text-sm">
        <option value={0}>No group</option>
        {numbers.map((n) => <option key={n} value={n}>Group {n}</option>)}
        <option value={next}>New group {next}</option>
      </select>
    </li>
  );
  return (
    <>
      <PageHeader title="Groups" description="Groups of about 5 who help each other first. Learners see their group's names and how many finished the week."
        actions={waiting.length > 0 && <Button loading={busy} onClick={auto}><Users className="h-4 w-4" aria-hidden /> Put {waiting.length} {waiting.length === 1 ? "person" : "people"} in groups</Button>} />
      {data.learners.length === 0 ? <Card><EmptyState icon={<Users className="h-6 w-6" />} title="No learners yet">Accept applicants first.</EmptyState></Card> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {waiting.length > 0 && <Card className="p-5"><h3 className="font-semibold">No group yet</h3><ul className="mt-2 divide-y divide-line">{waiting.map(person)}</ul></Card>}
          {numbers.map((n) => {
            const members = data.learners.filter((l) => l.group_no === n);
            return <Card key={n} className="p-5"><h3 className="font-semibold">Group {n} <span className="font-normal text-ink-soft">({members.length})</span></h3><ul className="mt-2 divide-y divide-line">{members.map(person)}</ul></Card>;
          })}
        </div>
      )}
    </>
  );
}
