import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ConnectionStatusBadge } from "./ConnectionStatusBadge";
import "./Navbar.css";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <span className="navbar-brand-dot" />
        Fluxora
      </div>
      <div className="navbar-right">
        <ConnectionStatusBadge />
        {user && (
          <>
            <span className="navbar-role">{user.role}</span>
            <span className="navbar-username">{user.username}</span>
            <button className="navbar-logout" onClick={handleLogout}>
              Sign out
            </button>
          </>
        )}
      </div>
    </header>
  );
}
