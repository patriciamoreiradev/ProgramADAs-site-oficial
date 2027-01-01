import { HashRouter, Route, Routes } from "react-router-dom";
import { AdminPage } from "./pages/AdminPage";
import { LandingPage } from "./pages/LandingPage";

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
