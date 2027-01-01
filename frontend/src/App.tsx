import { HashRouter, Link, Route, Routes } from "react-router-dom";
import { LandingPage } from "./pages/LandingPage";

function AdminPlaceholder() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-blush p-6 text-center">
      <h1 className="font-display text-3xl font-bold text-brand-plum">Área Admin</h1>
      <p className="mt-2 max-w-md text-sm text-brand-muted">
        O painel administrativo protegido por JWT será implementado na branch feat/frontend-admin (Issue #6).
      </p>
      <Link
        to="/"
        className="mt-6 rounded-full bg-brand-magenta px-6 py-2.5 text-sm font-bold text-white"
      >
        Voltar ao site
      </Link>
    </div>
  );
}

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/admin" element={<AdminPlaceholder />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
