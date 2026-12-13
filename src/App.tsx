import { BrowserRouter, Route, Routes } from "react-router-dom";
import PodcastDashboard from "./pages/PodcastDashboard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/podcast/dashboard" element={<PodcastDashboard />} />
        <Route path="*" element={<PodcastDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}
