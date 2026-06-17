import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Dashboard from "@/pages/Dashboard";
import MeetingListPage from "@/pages/MeetingListPage";
import CreateMeeting from "@/pages/CreateMeeting";
import MeetingDetail from "@/pages/MeetingDetail";
import ActionKanbanPage from "@/pages/ActionKanbanPage";
import MyTasks from "@/pages/MyTasks";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/meetings" element={<MeetingListPage />} />
          <Route path="/meetings/new" element={<CreateMeeting />} />
          <Route path="/meetings/:id" element={<MeetingDetail />} />
          <Route path="/actions" element={<ActionKanbanPage />} />
          <Route path="/my-tasks" element={<MyTasks />} />
        </Route>
      </Routes>
    </Router>
  );
}
