import { PageHeader } from "../../components/AdminLayout";
import { Tabs } from "../../components/Tabs";
import type { Tab } from "../../components/Tabs";
import { ErrorState, PageLoader } from "../../components/ui";
import { useApi } from "../../lib/useApi";
import type { HomeData } from "./AdminHome";
import Attendance from "./Attendance";
import DemoDayAdmin from "./DemoDayAdmin";
import Feedback from "./Feedback";
import Groups from "./Groups";
import Progress from "./Progress";
import Results from "./Results";
import { AtRisk, Explanations, Questions, Sessions } from "./Support";

export default function Learners() {
  const { data, error } = useApi<HomeData>("/admin/home");
  if (error && !data) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;
  const count = (key: string) => data.todos.find((t) => t.key === key)?.count;
  const week = Math.min(12, Math.max(1, data.current_week));
  const ending = data.stage === "finish" || data.stage === "after" || data.current_week >= 9;
  const tabs: Tab[] = [
    { key: "progress", label: "Progress", content: () => <Progress /> },
    { key: "risk", label: "Needs a message", count: count("risk"), content: () => <AtRisk /> },
    { key: "help", label: "Questions", count: count("help"), content: () => <Questions /> },
    { key: "reflections", label: "Reflections", count: count("reflections"), content: () => <Feedback /> },
    { key: "attendance", label: "Attendance", content: () => <Attendance start={week} /> },
    { key: "sessions", label: "Recordings", content: () => <Sessions current={week} /> },
    { key: "groups", label: "Groups", count: count("groups"), content: () => <Groups /> },
    { key: "explanations", label: "Explanations", count: count("explain"), content: () => <Explanations /> },
    { key: "demo-day", label: "Demo day", content: () => <DemoDayAdmin /> },
    { key: "results", label: "Results", content: () => <Results /> },
  ];
  // The last three only matter from week 9, but an old link to one still opens it
  const asked = new URLSearchParams(window.location.search).get("tab");
  const shown = tabs.filter((t) => ending || !["explanations", "demo-day", "results"].includes(t.key) || t.key === asked);
  return (
    <>
      <PageHeader title="Learners" />
      <Tabs label="Learners" tabs={shown} />
    </>
  );
}
