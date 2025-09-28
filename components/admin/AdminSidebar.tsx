'use client'

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';
import { signOut } from 'next-auth/react';
import { LayoutDashboard, Users, CheckCircle, XCircle, Clock, Bell, ToggleLeft, ToggleRight } from 'lucide-react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { useProfileStore } from '@/store/profileStore';
import { toast } from 'react-hot-toast';

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { pendingCount, fetchPendingCount } = useProfileStore();
  const [pendingReceipts, setPendingReceipts] = useState<number>(0);
  const [showActiveProfiles, setShowActiveProfiles] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load Bootstrap JS
    if (typeof window !== 'undefined') {
      require('bootstrap/dist/js/bootstrap.bundle.min.js');
    }

    const fetchPendingReceipts = async () => {
      try {
        const response = await fetch('/api/receipts/pending', { 
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `HTTP error ${response.status}`);
        }
        const data = await response.json();
        setPendingReceipts(data.count || 0);
      } catch (error: any) {
        console.error('Error fetching pending receipts:', error.message);
        // Don't show error for receipts if endpoint doesn't exist
        setPendingReceipts(0);
      }
    };

    const fetchData = async () => {
      if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
        try {
          await Promise.all([fetchPendingReceipts(), fetchPendingCount()]);
        } catch (error: any) {
          console.error('Error fetching data:', error.message);
          setError(`Error fetching data: ${error.message}`);
        }
      } else if (status === 'unauthenticated') {
        setError('Please sign in as an admin');
        toast.error('Please sign in as an admin');
      }
    };

    fetchData();

    if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      const interval = setInterval(fetchData, 30000); // Poll every 30 seconds
      return () => clearInterval(interval);
    }
  }, [session, status, fetchPendingCount]);

  const handleSignOut = async () => {
    try {
      const dropdowns = document.querySelectorAll('.dropdown-menu.show');
      dropdowns.forEach((dropdown) => dropdown.classList.remove('show'));

      await signOut({
        callbackUrl: '/login',
        redirect: true,
      });

      if (typeof window !== 'undefined') {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
      }
    } catch (error) {
      console.error('Error during sign out:', error);
      toast.error('Error signing out');
      window.location.href = '/login';
    }
  };

  const toggleActiveProfiles = () => {
    setShowActiveProfiles((prev) => !prev);
  };

  const handlePendingApprovalsClick = () => {
    router.push('/admin/users/approvals');
  };

  const navItems = [
    {
      href: '/admin',
      label: 'Dashboard',
      icon: <LayoutDashboard className="me-2" size={18} />,
    },
    {
      href: '/admin/users',
      label: 'All Users',
      icon: <Users className="me-2" size={18} />,
    },
    {
      href: '/admin/payments/verify',
      label: 'Verify Payments',
      icon: (
        <Bell
          className={`me-2 ${pendingReceipts > 0 ? 'animate-shake' : ''}`}
          size={18}
        />
      ),
      badge: pendingReceipts > 0 ? pendingReceipts : null,
    },
    {
      href: '/admin/profiles/active',
      label: 'Active Profiles',
      icon: showActiveProfiles ? <ToggleRight className="me-2" size={18} /> : <ToggleLeft className="me-2" size={18} />,
      toggle: true,
    },
    {
      href: '/admin/profiles/inactive',
      label: 'Inactive Profiles',
      icon: <Users className="me-2" size={18} />,
    },
    {
      href: '/admin/users/approvals',
      label: 'Pending Approvals',
      icon: (
        <Clock
          className={`me-2 ${pendingCount > 0 ? 'animate-shake text-warning' : ''}`}
          size={18}
        />
      ),
      badge: pendingCount > 0 ? pendingCount : null,
      onClick: handlePendingApprovalsClick,
    },
    {
      href: '/admin/users/approved',
      label: 'Approved Profiles',
      icon: <CheckCircle className="me-2" size={18} />,
    },
    {
      href: '/admin/users/refused',
      label: 'Refused Profiles',
      icon: <XCircle className="me-2" size={18} />,
    },
  ];

  return (
    <>
      <style jsx>{`
        @keyframes shake {
          0% { transform: rotate(0deg); }
          10% { transform: rotate(15deg); }
          20% { transform: rotate(-15deg); }
          30% { transform: rotate(10deg); }
          40% { transform: rotate(-10deg); }
          50% { transform: rotate(5deg); }
          60% { transform: rotate(-5deg); }
          70% { transform: rotate(3deg); }
          80% { transform: rotate(-3deg); }
          90% { transform: rotate(1deg); }
          100% { transform: rotate(0deg); }
        }
        .animate-shake {
          animation: shake 0.8s ease-in-out infinite;
        }
        .nav-link {
          transition: all 0.2s ease-in-out;
        }
        .nav-link:hover {
          background-color: rgba(0, 123, 255, 0.1);
          transform: translateX(5px);
        }
        .nav-link.active {
          background-color: #007bff;
          color: white;
        }
        .badge-notification {
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
      `}</style>
      <div className="d-flex flex-column flex-shrink-0 p-3 bg-light" style={{ width: '280px', height: '100vh' }}>
        {error && (
          <div className="alert alert-danger alert-dismissible fade show mb-3" role="alert">
            {error}
            <button
              type="button"
              className="btn-close"
              onClick={() => setError(null)}
              aria-label="Close"
            ></button>
          </div>
        )}
        
        <Link href="/admin" className="d-flex align-items-center mb-3 mb-md-0 me-md-auto text-decoration-none">
          <span className="fs-4 fw-bold text-primary">Admin Panel</span>
        </Link>

        <hr />

        <ul className="nav nav-pills flex-column mb-auto">
          {navItems.map((item) => (
            <li key={item.href} className="nav-item position-relative mb-1">
              {item.toggle ? (
                <button
                  className="nav-link d-flex align-items-center w-100 border-0 bg-transparent"
                  onClick={toggleActiveProfiles}
                  style={{ textAlign: 'left' }}
                >
                  {item.icon}
                  {item.label}
                </button>
              ) : (
                <Link
                  href={item.href}
                  className={`nav-link d-flex align-items-center position-relative ${
                    pathname === item.href ? 'active' : ''
                  }`}
                  onClick={item.onClick}
                >
                  {item.icon}
                  {item.label}
                  {item.badge && (
                    <span className={`position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger badge-notification ${
                      item.href === '/admin/users/approvals' ? 'animate-shake' : ''
                    }`}>
                      {item.badge}
                      <span className="visually-hidden">pending items</span>
                    </span>
                  )}
                </Link>
              )}
            </li>
          ))}
        </ul>

        <hr />

        <div className="dropdown">
          <a
            href="#"
            className="d-flex align-items-center text-decoration-none dropdown-toggle"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          >
            <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-2" 
                 style={{ width: '32px', height: '32px' }}>
              A
            </div>
            <strong>{session?.user?.name || 'Admin User'}</strong>
          </a>
          <ul className="dropdown-menu dropdown-menu-dark text-small shadow">
            <li>
              <Link href="/admin/profile" className="dropdown-item">
                Profile Settings
              </Link>
            </li>
            <li><hr className="dropdown-divider" /></li>
            <li>
              <button
                className="dropdown-item"
                onClick={handleSignOut}
                aria-label="Sign out"
              >
                Sign out
              </button>
            </li>
          </ul>
        </div>
      </div>
    </>
  );
}