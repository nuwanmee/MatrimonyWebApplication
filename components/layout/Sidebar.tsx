'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { User, Heart, MessageSquare, LogOut, FileHeart, UserPlus, Bell } from 'lucide-react';
import useProposalStore from '@/store/proposalStore';
import useSocialMediaStore from '@/lib/stores/useSocialMediaStore';
import { format, differenceInDays } from 'date-fns';

const primary = '#6a6da7';
const secondary = '#dd90a6';
const white = '#ffffff';

interface SidebarProps {
  isCollapsed?: boolean;
}

interface SubscriptionInfo {
  planName: string;
  status: string;
  endDate: Date | null;
  daysRemaining: number | null;
}

interface Notification {
  id: number;
  type: string;
  content: string;
  isRead: boolean;
  link?: string;
}

interface SocialMediaNotification {
  id: string;
  message: string;
  userId: string;
}

const Sidebar: React.FC<SidebarProps> = ({ isCollapsed = false }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
  const { notifications: socialMediaNotifications, fetchRequests } = useSocialMediaStore();
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [profileActive, setProfileActive] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session?.user?.id) {
      console.log('Session userId:', session.user.id); // Debug session
      fetchUserProposals(Number(session.user.id));
      fetchSubscriptionInfo(Number(session.user.id));
      fetchNotifications(Number(session.user.id));
      fetchRequests(session.user.id);
    }
  }, [session, fetchUserProposals, fetchRequests]);

  const fetchSubscriptionInfo = async (userId: number) => {
    try {
      const response = await fetch(`/api/subscriptions?userId=${userId}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch subscription: ${response.status} ${response.statusText}`);
      }
      const subscription = await response.json();

      let profileActive = false;
      try {
        const profileResponse = await fetch(`/api/profiles?userId=${userId}`);
        if (profileResponse.ok) {
          const profile = await profileResponse.json();
          profileActive = profile?.isActive || false;
        } else {
          console.warn(`Profile fetch failed: ${profileResponse.status} ${profileResponse.statusText}`);
        }
      } catch (profileError: any) {
        console.warn('Error fetching profile:', profileError);
      }

      if (subscription && subscription.plan?.name) {
        const endDate = new Date(subscription.endDate);
        setSubscriptionInfo({
          planName: subscription.plan.name,
          status: subscription.status,
          endDate,
          daysRemaining: subscription.daysRemaining,
        });
        setProfileActive(profileActive);
      } else {
        setSubscriptionInfo(null);
        setProfileActive(false);
        if (subscription && !subscription.plan?.name) {
          setError('Subscription data incomplete: missing plan name');
        }
      }
      setError(null);
    } catch (error: any) {
      console.error('Error fetching subscription:', error);
      setSubscriptionInfo(null);
      setProfileActive(false);
      setError(error.message || 'An error occurred while fetching subscription');
    }
  };

  const fetchNotifications = async (userId: number) => {
    try {
      const response = await fetch(`/api/notifications?userId=${userId}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch notifications: ${response.status} ${response.statusText}`);
      }
      const data = await response.json();
      setNotifications(data || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const markNotificationAsRead = async (notificationId: number) => {
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId, isRead: true }),
      });
      if (!response.ok) {
        throw new Error('Failed to mark notification as read');
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const hasNewProposals = pendingReceivedProposals.length > 0;
  const hasUnreadNotifications = notifications.some((n) => !n.isRead) || socialMediaNotifications.length > 0;

  const handleSubscribeClick = () => {
    router.push('/subscribe');
  };

  return (
    <>
      <link
        href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
        rel="stylesheet"
        integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM"
        crossOrigin="anonymous"
      />
      <div className="d-flex flex-column" style={{ minHeight: '100vh', backgroundColor: white }}>
        {/* Error Display */}
        {error && !isCollapsed && (
          <div className="p-3 text-danger text-center" style={{ fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        {/* Logo */}
        <div className="d-flex align-items-center justify-content-center py-3 border-bottom">
          <Link href="/" className="h5 mb-0 text-decoration-none fw-bold" style={{ color: primary }}>
            {isCollapsed ? 'M' : (
              <>
                <img 
                  src="/title-logo.svg" 
                  alt="Mangala Kirana Logo"
                  style={{
                    height: '30px',
                    width: 'auto',
                    marginRight: '10px',
                    verticalAlign: 'middle'
                  }}
                />
                MatrimonyMatch
              </>
            )}
          </Link>
        </div>

        {/* Navigation Links */}
        <div className="p-3">
          <ul className="nav flex-column">
            <li className="nav-item">
              <Link 
                href="/browse" 
                className="nav-link d-flex align-items-center gap-2" 
                style={{ color: '#495057' }}
                title={isCollapsed ? 'Browse Profiles' : undefined}
              >
                <User size={16} />
                {!isCollapsed && <span>Browse Profiles</span>}
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                href="/proposals" 
                className="nav-link d-flex align-items-center gap-2 position-relative" 
                style={{ color: '#495057' }}
                title={isCollapsed ? 'Proposals' : undefined}
              >
                <FileHeart size={16} />
                {!isCollapsed && <span>Proposals</span>}
                {hasNewProposals && (
                  <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
                    {isCollapsed ? '' : pendingReceivedProposals.length}
                  </span>
                )}
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                href="/messages" 
                className="nav-link d-flex align-items-center gap-2" 
                style={{ color: '#495057' }}
                title={isCollapsed ? 'Messages' : undefined}
              >
                <MessageSquare size={16} />
                {!isCollapsed && <span>Messages</span>}
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                href="/notifications" 
                className="nav-link d-flex align-items-center gap-2 position-relative" 
                style={{ color: '#495057' }}
                title={isCollapsed ? 'Notifications' : undefined}
              >
                <Bell size={16} />
                {!isCollapsed && <span>Notifications</span>}
                {hasUnreadNotifications && (
                  <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
                    {isCollapsed ? '' : notifications.filter(n => !n.isRead).length + socialMediaNotifications.length}
                  </span>
                )}
              </Link>
            </li>
          </ul>
        </div>

        {/* User Actions */}
        {session ? (
          <div className="p-3 border-top">
            {/* Profile and Subscription Info */}
            <div className="mb-2">
              <Link
                href="/profile"
                className="btn btn-light w-100 d-flex align-items-center gap-2"
                style={{ color: '#495057' }}
                title={isCollapsed ? 'My Profile' : undefined}
              >
                {session.user?.image ? (
                  <img
                    src={session.user.image}
                    alt="Profile"
                    className="rounded-circle"
                    style={{ width: '24px', height: '24px', objectFit: 'cover' }}
                  />
                ) : (
                  <User size={16} />
                )}
                {!isCollapsed && (
                  <div className="d-flex flex-column align-items-start">
                    <span>{session.user?.name || 'My Profile'}</span>
                    {subscriptionInfo && subscriptionInfo.status === 'ACTIVE' && profileActive ? (
                      <small className="text-muted">
                        Plan: {subscriptionInfo.planName} (
                        {subscriptionInfo.daysRemaining} days left)
                        <span className="text-success"> • Profile Active</span>
                      </small>
                    ) : subscriptionInfo && subscriptionInfo.status === 'PENDING' ? (
                      <small className="text-muted">
                        Plan: {subscriptionInfo.planName} (Pending Verification)
                        <span className="text-warning" style={{ cursor: 'pointer' }} onClick={handleSubscribeClick}>
                          Awaiting admin verification
                        </span>
                      </small>
                    ) : (
                      <small className="text-muted">
                        No active subscription{' '}
                        <span className="text-danger" style={{ cursor: 'pointer' }} onClick={handleSubscribeClick}>
                          Subscribe to activate profile
                        </span>
                      </small>
                    )}
                  </div>
                )}
              </Link>
            </div>

            <Link
              href="/proposals/sent"
              className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2"
              style={{ color: '#495057' }}
              title={isCollapsed ? 'Sent Proposals' : undefined}
            >
              <Heart size={16} />
              {!isCollapsed && <span>Sent Proposals</span>}
            </Link>
            <Link
              href="/proposals/received"
              className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2 position-relative"
              style={{ color: '#495057' }}
              title={isCollapsed ? 'Received Proposals' : undefined}
            >
              <FileHeart size={16} />
              {!isCollapsed && <span>Received Proposals</span>}
              {hasNewProposals && (
                <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
                  {isCollapsed ? '' : pendingReceivedProposals.length}
                </span>
              )}
            </Link>
            <button
              onClick={() => signOut()}
              className="btn btn-light w-100 d-flex align-items-center gap-2"
              style={{ color: '#495057' }}
              title={isCollapsed ? 'Sign Out' : undefined}
            >
              <LogOut size={16} />
              {!isCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        ) : (
          <div className="p-3 border-top">
            <Link
              href="/login"
              className="btn btn-outline-secondary w-100 mb-2 d-flex align-items-center justify-content-center"
              style={{ color: '#495057', borderColor: '#6c757d' }}
              title={isCollapsed ? 'Login' : undefined}
            >
              {isCollapsed ? <User size={16} /> : 'Login'}
            </Link>
            <Link
              href="/register"
              className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
              style={{ backgroundColor: primary, borderColor: primary }}
              title={isCollapsed ? 'Register' : undefined}
            >
              {isCollapsed ? <UserPlus size={16} /> : 'Register'}
            </Link>
          </div>
        )}
      </div>
    </>
  );
};

export default Sidebar;
// 'use client';

// import React, { useState, useEffect } from 'react';
// import Link from 'next/link';
// import { usePathname } from 'next/navigation';
// import { useSession, signOut } from 'next-auth/react';
// import { User, Heart, MessageSquare, LogOut, FileHeart, UserPlus, Bell } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import useSocialMediaStore from '@/lib/stores/useSocialMediaStore'; // Added: Default import
// import { format, differenceInDays } from 'date-fns';

// const primary = '#6a6da7';
// const secondary = '#dd90a6';
// const white = '#ffffff';

// interface SidebarProps {
//   isCollapsed?: boolean;
// }

// interface SubscriptionInfo {
//   planName: string;
//   status: string;
//   endDate: Date | null;
//   daysRemaining: number | null;
// }

// interface Notification {
//   id: number;
//   type: string;
//   content: string;
//   isRead: boolean;
//   link?: string;
// }

// interface SocialMediaNotification {
//   id: string;
//   message: string;
//   userId: string;
// }

// const Sidebar: React.FC<SidebarProps> = ({ isCollapsed = false }) => {
//   const pathname = usePathname();
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const { notifications: socialMediaNotifications, fetchRequests } = useSocialMediaStore();
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//       fetchNotifications(Number(session.user.id));
//       fetchRequests(session.user.id); // Fetch social media notifications
//     }
//   }, [session, fetchUserProposals, fetchRequests]);

//   const fetchSubscriptionInfo = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/subscriptions?userId=${userId}`);
//       if (!response.ok) {
//         throw new Error('Failed to fetch subscription');
//       }
//       const subscription = await response.json();

//       if (subscription) {
//         const endDate = new Date(subscription.endDate);
//         setSubscriptionInfo({
//           planName: subscription.plan.name,
//           status: subscription.status,
//           endDate,
//           daysRemaining: subscription.daysRemaining,
//         });
//         const profileResponse = await fetch(`/api/profiles?userId=${userId}`);
//         if (!profileResponse.ok) {
//           throw new Error('Failed to fetch profile');
//         }
//         const profile = await profileResponse.json();
//         setProfileActive(profile?.isActive || false);
//       } else {
//         setSubscriptionInfo(null);
//         setProfileActive(false);
//       }
//     } catch (error) {
//       console.error('Error fetching subscription:', error);
//       setSubscriptionInfo(null);
//       setProfileActive(false);
//     }
//   };

//   const fetchNotifications = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/notifications?userId=${userId}`);
//       if (!response.ok) {
//         throw new Error('Failed to fetch notifications');
//       }
//       const data = await response.json();
//       setNotifications(data || []);
//     } catch (error) {
//       console.error('Error fetching notifications:', error);
//     }
//   };

//   const markNotificationAsRead = async (notificationId: number) => {
//     try {
//       const response = await fetch('/api/notifications', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ notificationId, isRead: true }),
//       });
//       if (!response.ok) {
//         throw new Error('Failed to mark notification as read');
//       }
//       setNotifications((prev) =>
//         prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
//       );
//     } catch (error) {
//       console.error('Error marking notification as read:', error);
//     }
//   };

//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead) || socialMediaNotifications.length > 0;

//   return (
//     <>
//       <link
//         href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
//         rel="stylesheet"
//         integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM"
//         crossOrigin="anonymous"
//       />
//       <div className="d-flex flex-column" style={{ minHeight: '100vh', backgroundColor: white }}>
//         {/* Logo */}
//         <div className="d-flex align-items-center justify-content-center py-3 border-bottom">
//           <Link href="/" className="h5 mb-0 text-decoration-none fw-bold" style={{ color: primary }}>
//             {isCollapsed ? 'M' : (
//               <>
//                 <img 
//                   src="/title-logo.svg" 
//                   alt="Mangala Kirana Logo"
//                   style={{
//                     height: '30px',
//                     width: 'auto',
//                     marginRight: '10px',
//                     verticalAlign: 'middle'
//                   }}
//                 />
//                 MatrimonyMatch
//               </>
//             )}
//           </Link>
//         </div>

//         {/* Navigation Links */}
//         <div className="p-3">
//           <ul className="nav flex-column">
//             <li className="nav-item">
//               <Link 
//                 href="/browse" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Browse Profiles' : undefined}
//               >
//                 <User size={16} />
//                 {!isCollapsed && <span>Browse Profiles</span>}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/proposals" 
//                 className="nav-link d-flex align-items-center gap-2 position-relative" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Proposals' : undefined}
//               >
//                 <FileHeart size={16} />
//                 {!isCollapsed && <span>Proposals</span>}
//                 {hasNewProposals && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : pendingReceivedProposals.length}
//                   </span>
//                 )}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/messages" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Messages' : undefined}
//               >
//                 <MessageSquare size={16} />
//                 {!isCollapsed && <span>Messages</span>}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/notifications" 
//                 className="nav-link d-flex align-items-center gap-2 position-relative" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Notifications' : undefined}
//               >
//                 <Bell size={16} />
//                 {!isCollapsed && <span>Notifications</span>}
//                 {hasUnreadNotifications && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : notifications.filter(n => !n.isRead).length + socialMediaNotifications.length}
//                   </span>
//                 )}
//               </Link>
//             </li>
//           </ul>
//         </div>

//         {/* User Actions */}
//         {session ? (
//           <div className="p-3 border-top">
//             {/* Profile and Subscription Info */}
//             <div className="mb-2">
//               <Link
//                 href={`/profile`}
//                 className="btn btn-light w-100 d-flex align-items-center gap-2"
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'My Profile' : undefined}
//               >
//                 {session.user?.image ? (
//                   <img
//                     src={session.user.image}
//                     alt="Profile"
//                     className="rounded-circle"
//                     style={{ width: '24px', height: '24px', objectFit: 'cover' }}
//                   />
//                 ) : (
//                   <User size={16} />
//                 )}
//                 {!isCollapsed && (
//                   <div className="d-flex flex-column align-items-start">
//                     <span>{session.user?.name || 'My Profile'}</span>
//                     {subscriptionInfo ? (
//                       <small className="text-muted">
//                         {subscriptionInfo.status === 'ACTIVE' && profileActive ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (
//                             {subscriptionInfo.daysRemaining} days left)
//                             <span className="text-success"> • Profile Active</span>
//                           </>
//                         ) : subscriptionInfo.status === 'PENDING' ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (Pending Verification)
//                             <Link href="/subscribe" className="text-warning">
//                               Awaiting admin verification
//                             </Link>
//                           </>
//                         ) : (
//                           <>
//                             Plan: Expired{' '}
//                             <Link href="/subscribe" className="text-danger">
//                               Subscribe to activate profile
//                             </Link>
//                           </>
//                         )}
//                       </small>
//                     ) : (
//                       <small className="text-muted">
//                         No active subscription{' '}
//                         <Link href="/subscribe" className="text-danger">
//                           Subscribe to activate profile
//                         </Link>
//                       </small>
//                     )}
//                   </div>
//                 )}
//               </Link>
//             </div>

//             <Link
//               href="/proposals/sent"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sent Proposals' : undefined}
//             >
//               <Heart size={16} />
//               {!isCollapsed && <span>Sent Proposals</span>}
//             </Link>
//             <Link
//               href="/proposals/received"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2 position-relative"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Received Proposals' : undefined}
//             >
//               <FileHeart size={16} />
//               {!isCollapsed && <span>Received Proposals</span>}
//               {hasNewProposals && (
//                 <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                   {isCollapsed ? '' : pendingReceivedProposals.length}
//                 </span>
//               )}
//             </Link>
//             <button
//               onClick={() => signOut()}
//               className="btn btn-light w-100 d-flex align-items-center gap-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sign Out' : undefined}
//             >
//               <LogOut size={16} />
//               {!isCollapsed && <span>Sign Out</span>}
//             </button>
//           </div>
//         ) : (
//           <div className="p-3 border-top">
//             <Link
//               href="/login"
//               className="btn btn-outline-secondary w-100 mb-2 d-flex align-items-center justify-content-center"
//               style={{ color: '#495057', borderColor: '#6c757d' }}
//               title={isCollapsed ? 'Login' : undefined}
//             >
//               {isCollapsed ? <User size={16} /> : 'Login'}
//             </Link>
//             <Link
//               href="/register"
//               className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
//               style={{ backgroundColor: primary, borderColor: primary }}
//               title={isCollapsed ? 'Register' : undefined}
//             >
//               {isCollapsed ? <UserPlus size={16} /> : 'Register'}
//             </Link>
//           </div>
//         )}
//       </div>
//     </>
//   );
// };

// export default Sidebar;





// 'use client'

// import React, { useState, useEffect } from 'react';
// import Link from 'next/link';
// import { usePathname } from 'next/navigation';
// import { useSession, signOut } from 'next-auth/react';
// import { User, Heart, MessageSquare, LogOut, FileHeart, UserPlus } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import { format, differenceInDays } from 'date-fns';

// const primary = '#6a6da7';
// const secondary = '#dd90a6';
// const white = '#ffffff';

// interface SidebarProps {
//   isCollapsed?: boolean;
// }

// interface SubscriptionInfo {
//   planName: string;
//   status: string;
//   endDate: Date | null;
//   daysRemaining: number | null;
// }

// interface Notification {
//   id: number;
//   type: string;
//   content: string;
//   isRead: boolean;
//   link?: string;
// }

// const Sidebar: React.FC<SidebarProps> = ({ isCollapsed = false }) => {
//   const pathname = usePathname();
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//       fetchNotifications(Number(session.user.id));
//     }
//   }, [session, fetchUserProposals]);

//   const fetchSubscriptionInfo = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/subscriptions?userId=${userId}`);
//       const subscription = await response.json();

//       if (subscription) {
//         const endDate = new Date(subscription.endDate);
//         setSubscriptionInfo({
//           planName: subscription.plan.name,
//           status: subscription.status,
//           endDate,
//           daysRemaining: subscription.daysRemaining,
//         });
//         const profileResponse = await fetch(`/api/profiles?userId=${userId}`);
//         const profile = await profileResponse.json();
//         setProfileActive(profile?.isActive || false);
//       } else {
//         setSubscriptionInfo(null);
//         setProfileActive(false);
//       }
//     } catch (error) {
//       console.error('Error fetching subscription:', error);
//       setSubscriptionInfo(null);
//       setProfileActive(false);
//     }
//   };

//   const fetchNotifications = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/notifications?userId=${userId}`);
//       const data = await response.json();
//       setNotifications(data || []);
//     } catch (error) {
//       console.error('Error fetching notifications:', error);
//     }
//   };

//   const markNotificationAsRead = async (notificationId: number) => {
//     try {
//       await fetch('/api/notifications', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ notificationId, isRead: true }),
//       });
//       setNotifications((prev) =>
//         prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
//       );
//     } catch (error) {
//       console.error('Error marking notification as read:', error);
//     }
//   };

//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead);

//   return (
//     <>
//       <link
//         href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
//         rel="stylesheet"
//         integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM"
//         crossOrigin="anonymous"
//       />
//       <div className="d-flex flex-column" style={{ minHeight: '100vh', backgroundColor: white }}>
//         {/* Logo */}
//         <div className="d-flex align-items-center justify-content-center py-3 border-bottom">
//           <Link href="/" className="h5 mb-0 text-decoration-none fw-bold" style={{ color: primary }}>
//             {isCollapsed ? 'M' : (
//               <>
//                 <img 
//                   src="/title-logo.svg" 
//                   alt="Mangala Kirana Logo"
//                   style={{
//                     height: '30px',
//                     width: 'auto',
//                     marginRight: '10px',
//                     verticalAlign: 'middle'
//                   }}
//                 />
//                 MatrimonyMatch
//               </>
//             )}
//           </Link>
//         </div>

//         {/* Navigation Links */}
//         <div className="p-3">
//           <ul className="nav flex-column">
//             <li className="nav-item">
//               <Link 
//                 href="/browse" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Browse Profiles' : undefined}
//               >
//                 <User size={16} />
//                 {!isCollapsed && <span>Browse Profiles</span>}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/proposals" 
//                 className="nav-link d-flex align-items-center gap-2 position-relative" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Proposals' : undefined}
//               >
//                 <FileHeart size={16} />
//                 {!isCollapsed && <span>Proposals</span>}
//                 {hasNewProposals && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : pendingReceivedProposals.length}
//                   </span>
//                 )}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/messages" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Messages' : undefined}
//               >
//                 <MessageSquare size={16} />
//                 {!isCollapsed && <span>Messages</span>}
//               </Link>
//             </li>
//           </ul>
//         </div>

//         {/* User Actions */}
//         {session ? (
//           <div className="p-3 border-top">
//             {/* Profile and Subscription Info */}
//             <div className="mb-2">
//               <Link
//                 href={`/profile`}
//                 className="btn btn-light w-100 d-flex align-items-center gap-2"
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'My Profile' : undefined}
//               >
//                 {session.user?.image ? (
//                   <img
//                     src={session.user.image}
//                     alt="Profile"
//                     className="rounded-circle"
//                     style={{ width: '24px', height: '24px', objectFit: 'cover' }}
//                   />
//                 ) : (
//                   <User size={16} />
//                 )}
//                 {!isCollapsed && (
//                   <div className="d-flex flex-column align-items-start">
//                     <span>{session.user?.name || 'My Profile'}</span>
//                     {subscriptionInfo ? (
//                       <small className="text-muted">
//                         {subscriptionInfo.status === 'ACTIVE' && profileActive ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (
//                             {subscriptionInfo.daysRemaining} days left)
//                             <span className="text-success"> • Profile Active</span>
//                           </>
//                         ) : subscriptionInfo.status === 'PENDING' ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (Pending Verification)
//                             <Link href="/subscribe" className="text-warning">
//                               Awaiting admin verification
//                             </Link>
//                           </>
//                         ) : (
//                           <>
//                             Plan: Expired{' '}
//                             <Link href="/subscribe" className="text-danger">
//                               Subscribe to activate profile
//                             </Link>
//                           </>
//                         )}
//                       </small>
//                     ) : (
//                       <small className="text-muted">
//                         No active subscription{' '}
//                         <Link href="/subscribe" className="text-danger">
//                           Subscribe to activate profile
//                         </Link>
//                       </small>
//                     )}
//                   </div>
//                 )}
//               </Link>
//             </div>

//             <Link
//               href="/proposals/sent"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sent Proposals' : undefined}
//             >
//               <Heart size={16} />
//               {!isCollapsed && <span>Sent Proposals</span>}
//             </Link>
//             <Link
//               href="/proposals/received"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2 position-relative"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Received Proposals' : undefined}
//             >
//               <FileHeart size={16} />
//               {!isCollapsed && <span>Received Proposals</span>}
//               {hasNewProposals && (
//                 <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                   {isCollapsed ? '' : pendingReceivedProposals.length}
//                 </span>
//               )}
//             </Link>
//             <button
//               onClick={() => signOut()}
//               className="btn btn-light w-100 d-flex align-items-center gap-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sign Out' : undefined}
//             >
//               <LogOut size={16} />
//               {!isCollapsed && <span>Sign Out</span>}
//             </button>
//           </div>
//         ) : (
//           <div className="p-3 border-top">
//             <Link
//               href="/login"
//               className="btn btn-outline-secondary w-100 mb-2 d-flex align-items-center justify-content-center"
//               style={{ color: '#495057', borderColor: '#6c757d' }}
//               title={isCollapsed ? 'Login' : undefined}
//             >
//               {isCollapsed ? <User size={16} /> : 'Login'}
//             </Link>
//             <Link
//               href="/register"
//               className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
//               style={{ backgroundColor: primary, borderColor: primary }}
//               title={isCollapsed ? 'Register' : undefined}
//             >
//               {isCollapsed ? <UserPlus size={16} /> : 'Register'}
//             </Link>
//           </div>
//         )}
//       </div>
//     </>
//   );
// };

// export default Sidebar;


// 'use client'

// import React, { useState, useEffect } from 'react';
// import Link from 'next/link';
// import { usePathname } from 'next/navigation';
// import { useSession, signOut } from 'next-auth/react';
// import { Bell, User, Heart, MessageSquare, LogOut, FileHeart, UserPlus } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import { format, differenceInDays } from 'date-fns';

// const primary = '#6a6da7';
// const secondary = '#dd90a6';
// const white = '#ffffff';

// interface SidebarProps {
//   isCollapsed?: boolean;
// }

// interface SubscriptionInfo {
//   planName: string;
//   status: string;
//   endDate: Date | null;
//   daysRemaining: number | null;
// }

// interface Notification {
//   id: number;
//   type: string;
//   content: string;
//   isRead: boolean;
//   link?: string;
// }

// const Sidebar: React.FC<SidebarProps> = ({ isCollapsed = false }) => {
//   const pathname = usePathname();
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//       fetchNotifications(Number(session.user.id));
//     }
//   }, [session, fetchUserProposals]);

//   const fetchSubscriptionInfo = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/subscriptions?userId=${userId}`);
//       const subscription = await response.json();

//       if (subscription) {
//         const endDate = new Date(subscription.endDate);
//         setSubscriptionInfo({
//           planName: subscription.plan.name,
//           status: subscription.status,
//           endDate,
//           daysRemaining: subscription.daysRemaining,
//         });
//         const profileResponse = await fetch(`/api/profiles?userId=${userId}`);
//         const profile = await profileResponse.json();
//         setProfileActive(profile?.isActive || false);
//       } else {
//         setSubscriptionInfo(null);
//         setProfileActive(false);
//       }
//     } catch (error) {
//       console.error('Error fetching subscription:', error);
//       setSubscriptionInfo(null);
//       setProfileActive(false);
//     }
//   };

//   const fetchNotifications = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/notifications?userId=${userId}`);
//       const data = await response.json();
//       setNotifications(data || []);
//     } catch (error) {
//       console.error('Error fetching notifications:', error);
//     }
//   };

//   const markNotificationAsRead = async (notificationId: number) => {
//     try {
//       await fetch('/api/notifications', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ notificationId, isRead: true }),
//       });
//       setNotifications((prev) =>
//         prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
//       );
//     } catch (error) {
//       console.error('Error marking notification as read:', error);
//     }
//   };

//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead);

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <>
//       <link
//         href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
//         rel="stylesheet"
//         integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM"
//         crossOrigin="anonymous"
//       />
//       <div className="d-flex flex-column" style={{ minHeight: '100vh', backgroundColor: white }}>
//         {/* Logo */}
//         <div className="d-flex align-items-center justify-content-center py-3 border-bottom">
//           <Link href="/" className="h5 mb-0 text-decoration-none fw-bold" style={{ color: primary }}>
//             {isCollapsed ? 'M' : (
//               <>
//                 <img 
//                   src="/title-logo.svg" 
//                   alt="Mangala Kirana Logo"
//                   style={{
//                     height: '30px',
//                     width: 'auto',
//                     marginRight: '10px',
//                     verticalAlign: 'middle'
//                   }}
//                 />
//                 MatrimonyMatch
//               </>
//             )}
//           </Link>
//         </div>

//         {/* Navigation Links */}
//         <div className="p-3">
//           <ul className="nav flex-column">
//             <li className="nav-item">
//               <Link 
//                 href="/browse" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Browse Profiles' : undefined}
//               >
//                 <User size={16} />
//                 {!isCollapsed && <span>Browse Profiles</span>}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/proposals" 
//                 className="nav-link d-flex align-items-center gap-2 position-relative" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Proposals' : undefined}
//               >
//                 <FileHeart size={16} />
//                 {!isCollapsed && <span>Proposals</span>}
//                 {hasNewProposals && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : pendingReceivedProposals.length}
//                   </span>
//                 )}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/messages" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Messages' : undefined}
//               >
//                 <MessageSquare size={16} />
//                 {!isCollapsed && <span>Messages</span>}
//               </Link>
//             </li>
//           </ul>
//         </div>

//         {/* User Actions */}
//         {session ? (
//           <div className="p-3 border-top">
//             {/* Profile and Subscription Info */}
//             <div className="mb-2">
//               <Link
//                 href={`/profile`}
//                 className="btn btn-light w-100 d-flex align-items-center gap-2"
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'My Profile' : undefined}
//               >
//                 {session.user?.image ? (
//                   <img
//                     src={session.user.image}
//                     alt="Profile"
//                     className="rounded-circle"
//                     style={{ width: '24px', height: '24px', objectFit: 'cover' }}
//                   />
//                 ) : (
//                   <User size={16} />
//                 )}
//                 {!isCollapsed && (
//                   <div className="d-flex flex-column align-items-start">
//                     <span>{session.user?.name || 'My Profile'}</span>
//                     {subscriptionInfo ? (
//                       <small className="text-muted">
//                         {subscriptionInfo.status === 'ACTIVE' && profileActive ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (
//                             {subscriptionInfo.daysRemaining} days left)
//                             <span className="text-success"> • Profile Active</span>
//                           </>
//                         ) : subscriptionInfo.status === 'PENDING' ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (Pending Verification)
//                             <Link href="/subscribe" className="text-warning">
//                               Awaiting admin verification
//                             </Link>
//                           </>
//                         ) : (
//                           <>
//                             Plan: Expired{' '}
//                             <Link href="/subscribe" className="text-danger">
//                               Subscribe to activate profile
//                             </Link>
//                           </>
//                         )}
//                       </small>
//                     ) : (
//                       <small className="text-muted">
//                         No active subscription{' '}
//                         <Link href="/subscribe" className="text-danger">
//                           Subscribe to activate profile
//                         </Link>
//                       </small>
//                     )}
//                   </div>
//                 )}
//               </Link>
//             </div>

//             <div className="mb-2 position-relative">
//               <button
//                 onClick={toggleNotifications}
//                 className="btn btn-light w-100 d-flex align-items-center gap-2 position-relative"
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Notifications' : undefined}
//               >
//                 <Bell size={16} />
//                 {!isCollapsed && <span>Notifications</span>}
//                 {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending || hasUnreadNotifications) && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : (hasNewProposals ? pendingReceivedProposals.length : notifications.filter(n => !n.isRead).length)}
//                   </span>
//                 )}
//               </button>

//               {isNotificationsOpen && (
//                 <div 
//                   className="position-absolute top-100 start-0 mt-2 bg-white rounded shadow-sm" 
//                   style={{ 
//                     width: isCollapsed ? '200px' : '240px', 
//                     zIndex: 1,
//                     left: isCollapsed ? '80px' : '0'
//                   }}
//                 >
//                   <h6 className="dropdown-header">Notifications</h6>
//                   {hasNewProposals && (
//                     <Link
//                       href="/proposals/received"
//                       className="dropdown-item text-decoration-none"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                     </Link>
//                   )}
//                   {isSubscriptionPending && (
//                     <Link
//                       href="/subscribe"
//                       className="dropdown-item text-decoration-none text-warning"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       Your subscription is pending admin verification.
//                     </Link>
//                   )}
//                   {isSubscriptionExpired && (
//                     <Link
//                       href="/subscribe"
//                       className="dropdown-item text-decoration-none text-danger"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       Your subscription has expired. Subscribe to activate profile.
//                     </Link>
//                   )}
//                   {notifications
//                     .filter((notification) => !notification.isRead)
//                     .map((notification) => (
//                       <Link
//                         key={notification.id}
//                         href={notification.link || '/subscribe'}
//                         className="dropdown-item text-decoration-none text-primary"
//                         onClick={() => {
//                           markNotificationAsRead(notification.id);
//                           setIsNotificationsOpen(false);
//                         }}
//                       >
//                         {notification.content}
//                       </Link>
//                     ))}
//                   {!hasNewProposals && !isSubscriptionExpired && !isSubscriptionPending && notifications.filter(n => !n.isRead).length === 0 && (
//                     <span className="dropdown-item text-muted">No new notifications</span>
//                   )}
//                 </div>
//               )}
//             </div>

//             <Link
//               href="/proposals/sent"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sent Proposals' : undefined}
//             >
//               <Heart size={16} />
//               {!isCollapsed && <span>Sent Proposals</span>}
//             </Link>
//             <Link
//               href="/proposals/received"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2 position-relative"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Received Proposals' : undefined}
//             >
//               <FileHeart size={16} />
//               {!isCollapsed && <span>Received Proposals</span>}
//               {hasNewProposals && (
//                 <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                   {isCollapsed ? '' : pendingReceivedProposals.length}
//                 </span>
//               )}
//             </Link>
//             <button
//               onClick={() => signOut()}
//               className="btn btn-light w-100 d-flex align-items-center gap-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sign Out' : undefined}
//             >
//               <LogOut size={16} />
//               {!isCollapsed && <span>Sign Out</span>}
//             </button>
//           </div>
//         ) : (
//           <div className="p-3 border-top">
//             <Link
//               href="/login"
//               className="btn btn-outline-secondary w-100 mb-2 d-flex align-items-center justify-content-center"
//               style={{ color: '#495057', borderColor: '#6c757d' }}
//               title={isCollapsed ? 'Login' : undefined}
//             >
//               {isCollapsed ? <User size={16} /> : 'Login'}
//             </Link>
//             <Link
//               href="/register"
//               className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
//               style={{ backgroundColor: primary, borderColor: primary }}
//               title={isCollapsed ? 'Register' : undefined}
//             >
//               {isCollapsed ? <UserPlus size={16} /> : 'Register'}
//             </Link>
//           </div>
//         )}
//       </div>
//     </>
//   );
// };

// export default Sidebar;




// 'use client'

// import React, { useState, useEffect } from 'react';
// import Link from 'next/link';
// import { usePathname } from 'next/navigation';
// import { useSession, signOut } from 'next-auth/react';
// import { Bell, User, Heart, MessageSquare, LogOut, FileHeart, UserPlus } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import { format, differenceInDays } from 'date-fns';

// const primary = '#6a6da7';
// const secondary = '#dd90a6';
// const white = '#ffffff';

// interface SidebarProps {
//   isCollapsed?: boolean;
// }

// interface SubscriptionInfo {
//   planName: string;
//   status: string;
//   endDate: Date | null;
//   daysRemaining: number | null;
// }

// interface Notification {
//   id: number;
//   type: string;
//   content: string;
//   isRead: boolean;
//   link?: string;
// }

// const Sidebar: React.FC<SidebarProps> = ({ isCollapsed = false }) => {
//   const pathname = usePathname();
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//       fetchNotifications(Number(session.user.id));
//     }
//   }, [session, fetchUserProposals]);

//   const fetchSubscriptionInfo = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/subscriptions?userId=${userId}`);
//       const subscription = await response.json();

//       if (subscription) {
//         const endDate = new Date(subscription.endDate);
//         setSubscriptionInfo({
//           planName: subscription.plan.name,
//           status: subscription.status,
//           endDate,
//           daysRemaining: subscription.daysRemaining,
//         });
//         const profileResponse = await fetch(`/api/profiles?userId=${userId}`);
//         const profile = await profileResponse.json();
//         setProfileActive(profile?.isActive || false);
//       } else {
//         setSubscriptionInfo(null);
//         setProfileActive(false);
//       }
//     } catch (error) {
//       console.error('Error fetching subscription:', error);
//       setSubscriptionInfo(null);
//       setProfileActive(false);
//     }
//   };

//   const fetchNotifications = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/notifications?userId=${userId}`);
//       const data = await response.json();
//       setNotifications(data || []);
//     } catch (error) {
//       console.error('Error fetching notifications:', error);
//     }
//   };

//   const markNotificationAsRead = async (notificationId: number) => {
//     try {
//       await fetch('/api/notifications', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ notificationId, isRead: true }),
//       });
//       setNotifications((prev) =>
//         prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
//       );
//     } catch (error) {
//       console.error('Error marking notification as read:', error);
//     }
//   };

//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead);

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <>
//       <link
//         href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
//         rel="stylesheet"
//         integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM"
//         crossOrigin="anonymous"
//       />
//       <div className="d-flex flex-column" style={{ minHeight: '100vh', backgroundColor: white }}>
//         {/* Logo */}
//         <div className="d-flex align-items-center justify-content-center py-3 border-bottom">
//           <Link href="/" className="h5 mb-0 text-decoration-none fw-bold" style={{ color: primary }}>
//             {isCollapsed ? 'M' : (
//               <>
//                 <img 
//                   src="/title-logo.svg" 
//                   alt="Mangala Kirana Logo"
//                   style={{
//                     height: '30px',
//                     width: 'auto',
//                     marginRight: '10px',
//                     verticalAlign: 'middle'
//                   }}
//                 />
//                 MatrimonyMatch
//               </>
//             )}
//           </Link>
//         </div>

//         {/* Navigation Links */}
//         <div className="p-3">
//           <ul className="nav flex-column">
//             <li className="nav-item">
//               <Link 
//                 href="/browse" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Browse Profiles' : undefined}
//               >
//                 <User size={16} />
//                 {!isCollapsed && <span>Browse Profiles</span>}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/proposals" 
//                 className="nav-link d-flex align-items-center gap-2 position-relative" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Proposals' : undefined}
//               >
//                 <FileHeart size={16} />
//                 {!isCollapsed && <span>Proposals</span>}
//                 {hasNewProposals && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : pendingReceivedProposals.length}
//                   </span>
//                 )}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/messages" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Messages' : undefined}
//               >
//                 <MessageSquare size={16} />
//                 {!isCollapsed && <span>Messages</span>}
//               </Link>
//             </li>
//           </ul>
//         </div>

//         {/* User Actions */}
//         {session ? (
//           <div className="p-3 border-top">
//             {/* Profile and Subscription Info */}
//             <div className="mb-2">
//               <Link
//                 href={`/profile`}
//                 className="btn btn-light w-100 d-flex align-items-center gap-2"
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'My Profile' : undefined}
//               >
//                 {session.user?.image ? (
//                   <img
//                     src={session.user.image}
//                     alt="Profile"
//                     className="rounded-circle"
//                     style={{ width: '24px', height: '24px', objectFit: 'cover' }}
//                   />
//                 ) : (
//                   <User size={16} />
//                 )}
//                 {!isCollapsed && (
//                   <div className="d-flex flex-column align-items-start">
//                     <span>{session.user?.name || 'My Profile'}</span>
//                     {subscriptionInfo ? (
//                       <small className="text-muted">
//                         {subscriptionInfo.status === 'ACTIVE' && profileActive ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (
//                             {subscriptionInfo.daysRemaining} days left)
//                             <span className="text-success"> • Profile Active</span>
//                           </>
//                         ) : subscriptionInfo.status === 'PENDING' ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (Pending Verification)
//                             <Link href="/subscribe" className="text-warning">
//                               Awaiting admin verification
//                             </Link>
//                           </>
//                         ) : (
//                           <>
//                             Plan: Expired{' '}
//                             <Link href="/subscribe" className="text-danger">
//                               Subscribe to activate profile
//                             </Link>
//                           </>
//                         )}
//                       </small>
//                     ) : (
//                       <small className="text-muted">
//                         No active subscription{' '}
//                         <Link href="/subscribe" className="text-danger">
//                           Subscribe to activate profile
//                         </Link>
//                       </small>
//                     )}
//                   </div>
//                 )}
//               </Link>
//             </div>

//             <div className="mb-2 position-relative">
//               <button
//                 onClick={toggleNotifications}
//                 className="btn btn-light w-100 d-flex align-items-center gap-2 position-relative"
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Notifications' : undefined}
//               >
//                 <Bell size={16} />
//                 {!isCollapsed && <span>Notifications</span>}
//                 {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending || hasUnreadNotifications) && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : (hasNewProposals ? pendingReceivedProposals.length : notifications.filter(n => !n.isRead).length)}
//                   </span>
//                 )}
//               </button>

//               {isNotificationsOpen && (
//                 <div 
//                   className="position-absolute top-100 start-0 mt-2 bg-white rounded shadow-sm" 
//                   style={{ 
//                     width: isCollapsed ? '200px' : '240px', 
//                     zIndex: 1,
//                     left: isCollapsed ? '80px' : '0'
//                   }}
//                 >
//                   <h6 className="dropdown-header">Notifications</h6>
//                   {hasNewProposals && (
//                     <Link
//                       href="/proposals/received"
//                       className="dropdown-item text-decoration-none"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                     </Link>
//                   )}
//                   {isSubscriptionPending && (
//                     <Link
//                       href="/subscribe"
//                       className="dropdown-item text-decoration-none text-warning"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       Your subscription is pending admin verification.
//                     </Link>
//                   )}
//                   {isSubscriptionExpired && (
//                     <Link
//                       href="/subscribe"
//                       className="dropdown-item text-decoration-none text-danger"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       Your subscription has expired. Subscribe to activate profile.
//                     </Link>
//                   )}
//                   {notifications.map((notification) => (
//                     <Link
//                       key={notification.id}
//                       href={notification.link || '/subscribe'}
//                       className={`dropdown-item text-decoration-none ${notification.isRead ? 'text-muted' : 'text-primary'}`}
//                       onClick={() => {
//                         markNotificationAsRead(notification.id);
//                         setIsNotificationsOpen(false);
//                       }}
//                     >
//                       {notification.content}
//                     </Link>
//                   ))}
//                   {!hasNewProposals && !isSubscriptionExpired && !isSubscriptionPending && notifications.length === 0 && (
//                     <span className="dropdown-item text-muted">No new notifications</span>
//                   )}
//                 </div>
//               )}
//             </div>

//             <Link
//               href="/proposals/sent"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sent Proposals' : undefined}
//             >
//               <Heart size={16} />
//               {!isCollapsed && <span>Sent Proposals</span>}
//             </Link>
//             <Link
//               href="/proposals/received"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2 position-relative"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Received Proposals' : undefined}
//             >
//               <FileHeart size={16} />
//               {!isCollapsed && <span>Received Proposals</span>}
//               {hasNewProposals && (
//                 <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                   {isCollapsed ? '' : pendingReceivedProposals.length}
//                 </span>
//               )}
//             </Link>
//             <button
//               onClick={() => signOut()}
//               className="btn btn-light w-100 d-flex align-items-center gap-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sign Out' : undefined}
//             >
//               <LogOut size={16} />
//               {!isCollapsed && <span>Sign Out</span>}
//             </button>
//           </div>
//         ) : (
//           <div className="p-3 border-top">
//             <Link
//               href="/login"
//               className="btn btn-outline-secondary w-100 mb-2 d-flex align-items-center justify-content-center"
//               style={{ color: '#495057', borderColor: '#6c757d' }}
//               title={isCollapsed ? 'Login' : undefined}
//             >
//               {isCollapsed ? <User size={16} /> : 'Login'}
//             </Link>
//             <Link
//               href="/register"
//               className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
//               style={{ backgroundColor: primary, borderColor: primary }}
//               title={isCollapsed ? 'Register' : undefined}
//             >
//               {isCollapsed ? <UserPlus size={16} /> : 'Register'}
//             </Link>
//           </div>
//         )}
//       </div>
//     </>
//   );
// };

// export default Sidebar;


// 'use client'

// import React, { useState, useEffect } from 'react';
// import Link from 'next/link';
// import { usePathname } from 'next/navigation';
// import { useSession, signOut } from 'next-auth/react';
// import { Bell, User, Heart, MessageSquare, LogOut, FileHeart, UserPlus } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import { format, differenceInDays } from 'date-fns';

// const primary = '#6a6da7';
// const secondary = '#dd90a6';
// const white = '#ffffff';

// interface SidebarProps {
//   isCollapsed?: boolean;
// }

// interface SubscriptionInfo {
//   planName: string;
//   status: string;
//   endDate: Date | null;
//   daysRemaining: number | null;
// }

// const Sidebar: React.FC<SidebarProps> = ({ isCollapsed = false }) => {
//   const pathname = usePathname();
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//     }
//   }, [session, fetchUserProposals]);

//   const fetchSubscriptionInfo = async (userId: number) => {
//     try {
//       const response = await fetch(`/api/subscriptions?userId=${userId}`);
//       const subscription = await response.json();

//       if (subscription) {
//         const endDate = new Date(subscription.endDate);
//         setSubscriptionInfo({
//           planName: subscription.plan.name,
//           status: subscription.status,
//           endDate,
//           daysRemaining: subscription.daysRemaining,
//         });
//       } else {
//         setSubscriptionInfo(null);
//       }
//     } catch (error) {
//       console.error('Error fetching subscription:', error);
//       setSubscriptionInfo(null);
//     }
//   };

//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <>
//       <link
//         href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
//         rel="stylesheet"
//         integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM"
//         crossOrigin="anonymous"
//       />
//       <div className="d-flex flex-column" style={{ minHeight: '100vh', backgroundColor: white }}>
//         {/* Logo */}
//         <div className="d-flex align-items-center justify-content-center py-3 border-bottom">
//           <Link href="/" className="h5 mb-0 text-decoration-none fw-bold" style={{ color: primary }}>
//             {isCollapsed ? 'M' : (
//               <>
//                 <img 
//                   src="/title-logo.svg" 
//                   alt="Mangala Kirana Logo"
//                   style={{
//                     height: '30px',
//                     width: 'auto',
//                     marginRight: '10px',
//                     verticalAlign: 'middle'
//                   }}
//                 />
//                 MatrimonyMatch
//               </>
//             )}
//           </Link>
//         </div>

//         {/* Navigation Links */}
//         <div className="p-3">
//           <ul className="nav flex-column">
//             <li className="nav-item">
//               <Link 
//                 href="/browse" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Browse Profiles' : undefined}
//               >
//                 <User size={16} />
//                 {!isCollapsed && <span>Browse Profiles</span>}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/proposals" 
//                 className="nav-link d-flex align-items-center gap-2 position-relative" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Proposals' : undefined}
//               >
//                 <FileHeart size={16} />
//                 {!isCollapsed && <span>Proposals</span>}
//                 {hasNewProposals && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : pendingReceivedProposals.length}
//                   </span>
//                 )}
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link 
//                 href="/messages" 
//                 className="nav-link d-flex align-items-center gap-2" 
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Messages' : undefined}
//               >
//                 <MessageSquare size={16} />
//                 {!isCollapsed && <span>Messages</span>}
//               </Link>
//             </li>
//           </ul>
//         </div>

//         {/* User Actions */}
//         {session ? (
//           <div className="p-3 border-top">
//             {/* Profile and Subscription Info */}
//             <div className="mb-2">
//               <Link
//                 href={`/profile`}
//                 className="btn btn-light w-100 d-flex align-items-center gap-2"
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'My Profile' : undefined}
//               >
//                 {session.user?.image ? (
//                   <img
//                     src={session.user.image}
//                     alt="Profile"
//                     className="rounded-circle"
//                     style={{ width: '24px', height: '24px', objectFit: 'cover' }}
//                   />
//                 ) : (
//                   <User size={16} />
//                 )}
//                 {!isCollapsed && (
//                   <div className="d-flex flex-column align-items-start">
//                     <span>{session.user?.name || 'My Profile'}</span>
//                     {subscriptionInfo ? (
//                       <small className="text-muted">
//                         {subscriptionInfo.status === 'ACTIVE' ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (
//                             {subscriptionInfo.daysRemaining} days left)
//                           </>
//                         ) : subscriptionInfo.status === 'PENDING' ? (
//                           <>
//                             Plan: {subscriptionInfo.planName} (Pending Verification)
//                             <Link href="/subscribe" className="text-warning">
//                               Awaiting admin verification
//                             </Link>
//                           </>
//                         ) : (
//                           <>
//                             Plan: Expired{' '}
//                             <Link href="/subscribe" className="text-danger">
//                               Subscribe to activate profile
//                             </Link>
//                           </>
//                         )}
//                       </small>
//                     ) : (
//                       <small className="text-muted">
//                         No active subscription{' '}
//                         <Link href="/subscribe" className="text-danger">
//                           Subscribe to activate profile
//                         </Link>
//                       </small>
//                     )}
//                   </div>
//                 )}
//               </Link>
//             </div>

//             <div className="mb-2 position-relative">
//               <button
//                 onClick={toggleNotifications}
//                 className="btn btn-light w-100 d-flex align-items-center gap-2 position-relative"
//                 style={{ color: '#495057' }}
//                 title={isCollapsed ? 'Notifications' : undefined}
//               >
//                 <Bell size={16} />
//                 {!isCollapsed && <span>Notifications</span>}
//                 {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending) && (
//                   <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                     {isCollapsed ? '' : (hasNewProposals ? pendingReceivedProposals.length : 1)}
//                   </span>
//                 )}
//               </button>

//               {isNotificationsOpen && (
//                 <div 
//                   className="position-absolute top-100 start-0 mt-2 bg-white rounded shadow-sm" 
//                   style={{ 
//                     width: isCollapsed ? '200px' : '240px', 
//                     zIndex: 1,
//                     left: isCollapsed ? '80px' : '0'
//                   }}
//                 >
//                   <h6 className="dropdown-header">Notifications</h6>
//                   {hasNewProposals && (
//                     <Link
//                       href="/proposals/received"
//                       className="dropdown-item text-decoration-none"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                     </Link>
//                   )}
//                   {isSubscriptionPending && (
//                     <Link
//                       href="/subscribe"
//                       className="dropdown-item text-decoration-none text-warning"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       Your subscription is pending admin verification.
//                     </Link>
//                   )}
//                   {isSubscriptionExpired && (
//                     <Link
//                       href="/subscribe"
//                       className="dropdown-item text-decoration-none text-danger"
//                       onClick={() => setIsNotificationsOpen(false)}
//                     >
//                       Your subscription has expired. Subscribe to activate your profile.
//                     </Link>
//                   )}
//                   {!hasNewProposals && !isSubscriptionExpired && !isSubscriptionPending && (
//                     <span className="dropdown-item text-muted">No new notifications</span>
//                   )}
//                 </div>
//               )}
//             </div>

//             <Link
//               href="/proposals/sent"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sent Proposals' : undefined}
//             >
//               <Heart size={16} />
//               {!isCollapsed && <span>Sent Proposals</span>}
//             </Link>
//             <Link
//               href="/proposals/received"
//               className="btn btn-light w-100 d-flex align-items-center gap-2 mb-2 position-relative"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Received Proposals' : undefined}
//             >
//               <FileHeart size={16} />
//               {!isCollapsed && <span>Received Proposals</span>}
//               {hasNewProposals && (
//                 <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger">
//                   {isCollapsed ? '' : pendingReceivedProposals.length}
//                 </span>
//               )}
//             </Link>
//             <button
//               onClick={() => signOut()}
//               className="btn btn-light w-100 d-flex align-items-center gap-2"
//               style={{ color: '#495057' }}
//               title={isCollapsed ? 'Sign Out' : undefined}
//             >
//               <LogOut size={16} />
//               {!isCollapsed && <span>Sign Out</span>}
//             </button>
//           </div>
//         ) : (
//           <div className="p-3 border-top">
//             <Link
//               href="/login"
//               className="btn btn-outline-secondary w-100 mb-2 d-flex align-items-center justify-content-center"
//               style={{ color: '#495057', borderColor: '#6c757d' }}
//               title={isCollapsed ? 'Login' : undefined}
//             >
//               {isCollapsed ? <User size={16} /> : 'Login'}
//             </Link>
//             <Link
//               href="/register"
//               className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
//               style={{ backgroundColor: primary, borderColor: primary }}
//               title={isCollapsed ? 'Register' : undefined}
//             >
//               {isCollapsed ? <UserPlus size={16} /> : 'Register'}
//             </Link>
//           </div>
//         )}
//       </div>
//     </>
//   );
// };

// export default Sidebar;
