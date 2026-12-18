import { LogOut, Menu, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const Navbar = ({ pageTitle, onToggleSidebar }) => {
  const { logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <span className="navbar-context">{pageTitle}</span>
      </div>

      <div className="navbar-right">
        <Link to="/plans" className="btn btn-secondary btn-sm">
          <Plus size={15} />
          Study Plans
        </Link>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={logout}
          title="Sign out"
        >
          <LogOut size={15} />
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navbar;
