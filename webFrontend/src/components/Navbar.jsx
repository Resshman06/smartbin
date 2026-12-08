import { NavLink, useNavigate } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();

  // Handle Logout
  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    navigate("/login", { replace: true });
  };

  return (
    <header className="navbar">

      {/* Logo / System Name */}
      <div className="navbar-brand">
        <span className="brand-icon"><i className="fas fa-recycle"></i></span>
        <span>SmartBin</span>
      </div>

      {/* Navigation Links */}
      <nav className="nav-links">
        <NavLink to="/" end>Dashboard</NavLink>
        <NavLink to="/alerts">Alerts & Collection</NavLink>
      </nav>

      {/* Account and Logout */}
      <div className="navbar-actions">
        <NavLink to="/account" className="account-link">
          <i className="fa-regular fa-user"></i>Account
        </NavLink>

        <button className="logout-button" onClick={handleLogout}>
          <i className="fa-solid fa-right-from-bracket"></i>Logout
        </button>
      </div>
    </header>
  );
}

export default Navbar;
