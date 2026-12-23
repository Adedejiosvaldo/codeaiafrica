import { Suspense, lazy } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import PublicLayout from "./components/PublicLayout";
import Home from "./pages/public/Home";
import Try from "./pages/public/Try";
import Apply from "./pages/public/Apply";
import WaitlistPage from "./pages/public/Waitlist";
import NotFound from "./pages/public/NotFound";
import Privacy from "./pages/public/Privacy";
import FindLink from "./pages/public/FindLink";
import LearnerLayout from "./components/LearnerLayout";
import LearnerHome from "./pages/learn/LearnerHome";
import LearnerPath from "./pages/learn/LearnerPath";
import WeekPage from "./pages/learn/WeekPage";
import QuizHub from "./pages/learn/QuizHub";
import CertificatePage from "./pages/learn/CertificatePage";
import Verify from "./pages/public/Verify";
import DemoDay, { Showcase } from "./pages/public/DemoDay";
import { PageLoader } from "./components/ui";

// The lab bundles a code editor; load it only when a learner opens a lab
const LabPage = lazy(() => import("./pages/learn/LabPage"));
const AgentPage = lazy(() => import("./pages/learn/AgentPage"));
import FollowUpPage from "./pages/learn/FollowUpPage";
import QuizPage from "./pages/learn/QuizPage";

// The team's dashboard is a separate download, so learners on mobile data never pay for it
const AdminLayout = lazy(() => import("./components/AdminLayout"));
const Login = lazy(() => import("./pages/admin/Login"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const Admissions = lazy(() => import("./pages/admin/Admissions"));
const Learners = lazy(() => import("./pages/admin/Learners"));
const LearnerPage = lazy(() => import("./pages/admin/LearnerPage"));
const SettingsPage = lazy(() => import("./pages/admin/SettingsPage"));
const Messages = lazy(() => import("./pages/admin/Messages"));

/** Old addresses keep working. */
function Moved({ to, tab }: { to: string; tab?: string }) {
  const params = new URLSearchParams(useLocation().search);
  if (tab) params.set("tab", tab);
  return <Navigate replace to={`${to}${params.size ? `?${params}` : ""}`} />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="try" element={<Try />} />
        <Route path="apply" element={<Apply />} />
        <Route path="waitlist" element={<WaitlistPage />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="find-my-link" element={<FindLink />} />
        <Route path="verify" element={<Verify />} />
        <Route path="demo-day" element={<DemoDay />} />
        <Route path="showcase" element={<Showcase />} />
        <Route path="verify/:code" element={<Verify />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="learn/:token/quiz/:phase" element={<QuizPage />} />
      <Route path="learn/:token/lab/:week" element={<Suspense fallback={<PageLoader />}><LabPage /></Suspense>} />
      <Route path="learn/:token" element={<LearnerLayout />}>
        <Route index element={<LearnerHome />} />
        <Route path="path" element={<LearnerPath />} />
        <Route path="week/:n" element={<WeekPage />} />
        <Route path="quiz" element={<QuizHub />} />
        <Route path="certificate" element={<CertificatePage />} />
        <Route path="agent" element={<Suspense fallback={<PageLoader />}><AgentPage /></Suspense>} />
        <Route path="follow-up" element={<FollowUpPage />} />
      </Route>
      <Route path="admin/login" element={<Suspense fallback={<PageLoader />}><Login /></Suspense>} />
      <Route path="admin" element={<Suspense fallback={<PageLoader />}><AdminLayout /></Suspense>}>
        <Route index element={<AdminHome />} />
        <Route path="admissions" element={<Admissions />} />
        <Route path="learners" element={<Learners />} />
        <Route path="learners/:id" element={<LearnerPage />} />
        <Route path="messages" element={<Messages />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="applications" element={<Moved to="/admin/admissions" />} />
        <Route path="selection" element={<Moved to="/admin/admissions" tab="selection" />} />
        <Route path="waitlist" element={<Moved to="/admin/admissions" tab="waitlist" />} />
        <Route path="feedback" element={<Moved to="/admin/learners" tab="reflections" />} />
        <Route path="attendance" element={<Moved to="/admin/learners" tab="attendance" />} />
        <Route path="demo-day" element={<Moved to="/admin/learners" tab="demo-day" />} />
        <Route path="ai" element={<Moved to="/admin/settings" tab="ai" />} />
      </Route>
    </Routes>
  );
}
