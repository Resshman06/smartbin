
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AlertsCollection from "./pages/AlertsCollection";
import Account from "./pages/Account";

// Layout for pages that require login
function MainLayout() {
  return (
    <>
      <Navbar />
      <main className="page-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/alerts" element={<AlertsCollection />} />
          <Route path="/account" element={<Account />} />
        </Routes>
      </main>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Login Page - No login required */}
        <Route path="/login" element={<Login />} />

        {/* All other pages require login */}
        <Route path="/*" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;