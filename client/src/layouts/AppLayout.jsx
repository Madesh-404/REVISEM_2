import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

const ROUTE_TITLES = [
  { prefix: '/dashboard', title: 'Dashboard' },
  { prefix: '/plans/', title: 'Study Plan Details' },
  { prefix: '/plans', title: 'Study Plans' },
  { prefix: '/revisions', title: 'Revisions' },
  { prefix: '/settings', title: 'Settings' },
];

const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  const matched = ROUTE_TITLES.find((item) => pathname.startsWith(item.prefix));
  const pageTitle = matched ? matched.title : 'REVISEM';

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="app-main-wrap">
        <Navbar pageTitle={pageTitle} onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
