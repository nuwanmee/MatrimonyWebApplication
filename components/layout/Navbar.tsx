'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { useState, useEffect } from 'react';
import { Bell, User, Heart, FileHeart, MessageSquare } from 'lucide-react';
import useProposalStore from '@/store/proposalStore';
import useSocialMediaStore from '@/lib/stores/useSocialMediaStore';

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
  requestId: string;
}

export default function Navbar() {
  const { data: session } = useSession();
  const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
  const { notifications: socialMediaNotifications, clearNotification: clearSocialMediaNotification, acceptRequest, rejectRequest } = useSocialMediaStore();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [profileActive, setProfileActive] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const primary = '#464989';
  const secondary = '#edb1c4';
  const hasNewProposals = pendingReceivedProposals.length > 0;
  const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
  const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
  const hasUnreadNotifications = notifications.some((n) => !n.isRead) || socialMediaNotifications.length > 0;

  useEffect(() => {
    if (session?.user?.id) {
      console.log('Session userId:', session.user.id); // Debug session
      fetchUserProposals(Number(session.user.id));
      fetchSubscriptionInfo(Number(session.user.id));
      fetchNotifications(Number(session.user.id));
      useSocialMediaStore.getState().fetchRequests(session.user.id);
    }
  }, [session, fetchUserProposals]);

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
      console.log('Subscription response:', subscription); // Debug subscription

      let profileActive = false;
      try {
        const profileResponse = await fetch(`/api/profiles?userId=${userId}`);
        if (profileResponse.ok) {
          const profile = await profileResponse.json();
          console.log('Profile response:', profile); // Debug profile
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

  const handleAcceptSocialMediaRequest = async (requestId: string) => {
    try {
      await acceptRequest(requestId);
      clearSocialMediaNotification(requestId);
      setIsNotificationsOpen(false);
    } catch (error) {
      console.error('Error accepting social media request:', error);
    }
  };

  const handleRejectSocialMediaRequest = async (requestId: string) => {
    try {
      await rejectRequest(requestId);
      clearSocialMediaNotification(requestId);
      setIsNotificationsOpen(false);
    } catch (error) {
      console.error('Error rejecting social media request:', error);
    }
  };

  const handleLogout = () => {
    signOut({ callbackUrl: '/' });
  };

  const toggleNotifications = () => {
    setIsNotificationsOpen(!isNotificationsOpen);
  };

  return (
    <nav className="navbar navbar-expand-lg px-5" style={{ backgroundColor: primary }}>
      <div className="container">
        {/* Error Display */}
        {error && (
          <div className="text-danger text-center py-2" style={{ fontSize: '0.875rem' }}>
            {error}
          </div>
        )}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto">
            <li className="nav-item">
              <Link href="/" className="nav-link" style={{ color: 'white' }}>
                Home
              </Link>
            </li>
            <li className="nav-item">
              <Link href="/browse" className="nav-link" style={{ color: 'white' }}>
                Matching
              </Link>
            </li>
            <li className="nav-item">
              <Link href="/live-profiles" className="nav-link" style={{ color: 'white' }}>
                Live Profiles
              </Link>
            </li>
            <li className="nav-item">
              <Link href="/saved-profiles" className="nav-link" style={{ color: 'white' }}>
                Saved Profiles
              </Link>
            </li>
            <li className="nav-item">
              <Link href="/profile" className="nav-link" style={{ color: 'white' }}>
                My Profile
              </Link>
            </li>
            <li className="nav-item">
              <Link href="/messages" className="nav-link" style={{ color: 'white' }}>
                <div className="d-flex align-items-center gap-1">
                  <MessageSquare size={16} />
                  <span>Messages</span>
                </div>
              </Link>
            </li>
          </ul>

          {session && (
            <div className="d-flex align-items-center">
              <div className="dropdown me-3">
                <button
                  className="btn position-relative"
                  onClick={toggleNotifications}
                  style={{ color: 'white' }}
                >
                  <Bell size={20} />
                  {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending || hasUnreadNotifications) && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                      {pendingReceivedProposals.length + notifications.filter(n => !n.isRead).length + socialMediaNotifications.length}
                    </span>
                  )}
                </button>

                {isNotificationsOpen && (
                  <div className="dropdown-menu show" style={{ right: 0, left: 'auto' }}>
                    <div className="px-4 py-2 border-bottom">
                      <h3 className="font-medium m-0">Notifications</h3>
                    </div>
                    {hasNewProposals && (
                      <Link
                        href="/proposals/received"
                        className="dropdown-item text-decoration-none"
                        onClick={() => setIsNotificationsOpen(false)}
                      >
                        You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
                      </Link>
                    )}
                    {isSubscriptionPending && (
                      <Link
                        href="/subscribe"
                        className="dropdown-item text-decoration-none text-warning"
                        onClick={() => setIsNotificationsOpen(false)}
                      >
                        Your subscription is pending admin verification.
                      </Link>
                    )}
                    {isSubscriptionExpired && (
                      <Link
                        href="/subscribe"
                        className="dropdown-item text-decoration-none text-danger"
                        onClick={() => setIsNotificationsOpen(false)}
                      >
                        Your subscription has expired. Subscribe to activate profile.
                      </Link>
                    )}
                    {notifications
                      .filter((notification) => !notification.isRead)
                      .map((notification) => (
                        <Link
                          key={notification.id}
                          href={notification.link || '/subscribe'}
                          className="dropdown-item text-decoration-none text-primary"
                          onClick={() => {
                            markNotificationAsRead(notification.id);
                            setIsNotificationsOpen(false);
                          }}
                        >
                          {notification.content}
                        </Link>
                      ))}
                    {socialMediaNotifications.map((notification) => (
                      <div
                        key={notification.id}
                        className="dropdown-item text-decoration-none text-primary d-flex flex-column gap-2"
                      >
                        <div className="d-flex justify-content-between align-items-center">
                          <Link
                            href={`/social-media-requests/${notification.requestId}`}
                            className="text-decoration-none"
                            onClick={() => setIsNotificationsOpen(false)}
                          >
                            {notification.message}
                          </Link>
                        </div>
                        <div className="d-flex gap-2">
                          <button
                            onClick={() => handleAcceptSocialMediaRequest(notification.requestId)}
                            className="btn btn-sm btn-success"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleRejectSocialMediaRequest(notification.requestId)}
                            className="btn btn-sm btn-danger"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                    {!hasNewProposals &&
                      !isSubscriptionExpired &&
                      !isSubscriptionPending &&
                      notifications.filter(n => !n.isRead).length === 0 &&
                      socialMediaNotifications.length === 0 && (
                        <div className="p-4 text-sm text-muted">No new notifications</div>
                      )}
                  </div>
                )}
              </div>

              <button
                onClick={handleLogout}
                className="btn"
                style={{ color: secondary }}
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}





// 'use client';

// import Link from 'next/link';
// import { useSession, signOut } from 'next-auth/react';
// import { useState, useEffect } from 'react';
// import { Bell, User, Heart, FileHeart, MessageSquare } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import useSocialMediaStore from '@/lib/stores/useSocialMediaStore';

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
//   requestId: string; // Added to link to specific request
// }

// export default function Navbar() {
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const { notifications: socialMediaNotifications, clearNotification: clearSocialMediaNotification, acceptRequest, rejectRequest } = useSocialMediaStore();
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   const primary = '#464989';
//   const secondary = '#edb1c4';
//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead) || socialMediaNotifications.length > 0;

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//       fetchNotifications(Number(session.user.id));
//       useSocialMediaStore.getState().fetchRequests(session.user.id);
//     }
//   }, [session, fetchUserProposals]);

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

//   const handleAcceptSocialMediaRequest = async (requestId: string) => {
//     try {
//       await acceptRequest(requestId);
//       clearSocialMediaNotification(requestId);
//       setIsNotificationsOpen(false);
//     } catch (error) {
//       console.error('Error accepting social media request:', error);
//     }
//   };

//   const handleRejectSocialMediaRequest = async (requestId: string) => {
//     try {
//       await rejectRequest(requestId);
//       clearSocialMediaNotification(requestId);
//       setIsNotificationsOpen(false);
//     } catch (error) {
//       console.error('Error rejecting social media request:', error);
//     }
//   };

//   const handleLogout = () => {
//     signOut({ callbackUrl: '/' });
//   };

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <nav className="navbar navbar-expand-lg px-5" style={{ backgroundColor: primary }}>
//       <div className="container">
//         <button
//           className="navbar-toggler"
//           type="button"
//           data-bs-toggle="collapse"
//           data-bs-target="#navbarNav"
//           aria-controls="navbarNav"
//           aria-expanded="false"
//           aria-label="Toggle navigation"
//         >
//           <span className="navbar-toggler-icon"></span>
//         </button>
//         <div className="collapse navbar-collapse" id="navbarNav">
//           <ul className="navbar-nav me-auto">
//             <li className="nav-item">
//               <Link href="/" className="nav-link" style={{ color: 'white' }}>
//                 Home
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/browse" className="nav-link" style={{ color: 'white' }}>
//                 Matching
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/live-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Live Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/saved-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Saved Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/profile" className="nav-link" style={{ color: 'white' }}>
//                 My Profile
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/messages" className="nav-link" style={{ color: 'white' }}>
//                 <div className="flex items-center gap-1">
//                   <MessageSquare size={16} />
//                   <span>Messages</span>
//                 </div>
//               </Link>
//             </li>
//           </ul>

//           {session && (
//             <div className="d-flex align-items-center">
//               <div className="dropdown me-3">
//                 <button
//                   className="btn position-relative"
//                   onClick={toggleNotifications}
//                   style={{ color: 'white' }}
//                 >
//                   <Bell size={20} />
//                   {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending || hasUnreadNotifications) && (
//                     <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
//                       {pendingReceivedProposals.length + notifications.filter(n => !n.isRead).length + socialMediaNotifications.length}
//                     </span>
//                   )}
//                 </button>

//                 {isNotificationsOpen && (
//                   <div className="dropdown-menu show" style={{ right: 0, left: 'auto' }}>
//                     <div className="px-4 py-2 border-bottom">
//                       <h3 className="font-medium m-0">Notifications</h3>
//                     </div>
//                     {hasNewProposals && (
//                       <Link
//                         href="/proposals/received"
//                         className="dropdown-item text-decoration-none"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                       </Link>
//                     )}
//                     {isSubscriptionPending && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-warning"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription is pending admin verification.
//                       </Link>
//                     )}
//                     {isSubscriptionExpired && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-danger"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription has expired. Subscribe to activate profile.
//                       </Link>
//                     )}
//                     {notifications
//                       .filter((notification) => !notification.isRead)
//                       .map((notification) => (
//                         <Link
//                           key={notification.id}
//                           href={notification.link || '/subscribe'}
//                           className="dropdown-item text-decoration-none text-primary"
//                           onClick={() => {
//                             markNotificationAsRead(notification.id);
//                             setIsNotificationsOpen(false);
//                           }}
//                         >
//                           {notification.content}
//                         </Link>
//                       ))}
//                     {socialMediaNotifications.map((notification) => (
//                       <div
//                         key={notification.id}
//                         className="dropdown-item text-decoration-none text-primary d-flex flex-column gap-2"
//                       >
//                         <div className="d-flex justify-content-between align-items-center">
//                           <Link
//                             href={`/social-media-requests/${notification.requestId}`}
//                             className="text-decoration-none"
//                             onClick={() => setIsNotificationsOpen(false)}
//                           >
//                             {notification.message}
//                           </Link>
//                         </div>
//                         <div className="d-flex gap-2">
//                           <button
//                             onClick={() => handleAcceptSocialMediaRequest(notification.requestId)}
//                             className="btn btn-sm btn-success"
//                           >
//                             Accept
//                           </button>
//                           <button
//                             onClick={() => handleRejectSocialMediaRequest(notification.requestId)}
//                             className="btn btn-sm btn-danger"
//                           >
//                             Reject
//                           </button>
//                         </div>
//                       </div>
//                     ))}
//                     {!hasNewProposals &&
//                       !isSubscriptionExpired &&
//                       !isSubscriptionPending &&
//                       notifications.filter(n => !n.isRead).length === 0 &&
//                       socialMediaNotifications.length === 0 && (
//                         <div className="p-4 text-sm text-muted">No new notifications</div>
//                       )}
//                   </div>
//                 )}
//               </div>

//               <button
//                 onClick={handleLogout}
//                 className="btn"
//                 style={{ color: secondary }}
//               >
//                 Sign Out
//               </button>
//             </div>
//           )}
//         </div>
//       </div>
//     </nav>
//   );
// }





// 'use client';

// import Link from 'next/link';
// import { useSession, signOut } from 'next-auth/react';
// import { useState, useEffect } from 'react';
// import { Bell, User, Heart, FileHeart, MessageSquare } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import useSocialMediaStore from '@/lib/stores/useSocialMediaStore';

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

// export default function Navbar() {
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const { notifications: socialMediaNotifications, clearNotification: clearSocialMediaNotification } = useSocialMediaStore();
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   const primary = '#464989';
//   const secondary = '#edb1c4';
//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead) || socialMediaNotifications.length > 0;

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//       fetchNotifications(Number(session.user.id));
//       useSocialMediaStore.getState().fetchRequests(session.user.id);
//     }
//   }, [session, fetchUserProposals]);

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

//   const handleClearSocialMediaNotification = (notificationId: string) => {
//     clearSocialMediaNotification(notificationId);
//   };

//   const handleLogout = () => {
//     signOut({ callbackUrl: '/' });
//   };

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <nav className="navbar navbar-expand-lg px-5" style={{ backgroundColor: primary }}>
//       <div className="container">
//         <button
//           className="navbar-toggler"
//           type="button"
//           data-bs-toggle="collapse"
//           data-bs-target="#navbarNav"
//           aria-controls="navbarNav"
//           aria-expanded="false"
//           aria-label="Toggle navigation"
//         >
//           <span className="navbar-toggler-icon"></span>
//         </button>
//         <div className="collapse navbar-collapse" id="navbarNav">
//           <ul className="navbar-nav me-auto">
//             <li className="nav-item">
//               <Link href="/" className="nav-link" style={{ color: 'white' }}>
//                 Home
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/browse" className="nav-link" style={{ color: 'white' }}>
//                 Matching
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/live-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Live Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/saved-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Saved Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/profile" className="nav-link" style={{ color: 'white' }}>
//                 My Profile
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/messages" className="nav-link" style={{ color: 'white' }}>
//                 <div className="flex items-center gap-1">
//                   <MessageSquare size={16} />
//                   <span>Messages</span>
//                 </div>
//               </Link>
//             </li>
//           </ul>

//           {session && (
//             <div className="d-flex align-items-center">
//               <div className="dropdown me-3">
//                 <button
//                   className="btn position-relative"
//                   onClick={toggleNotifications}
//                   style={{ color: 'white' }}
//                 >
//                   <Bell size={20} />
//                   {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending || hasUnreadNotifications) && (
//                     <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
//                       {pendingReceivedProposals.length + notifications.filter(n => !n.isRead).length + socialMediaNotifications.length}
//                     </span>
//                   )}
//                 </button>

//                 {isNotificationsOpen && (
//                   <div className="dropdown-menu show" style={{ right: 0, left: 'auto' }}>
//                     <div className="px-4 py-2 border-bottom">
//                       <h3 className="font-medium m-0">Notifications</h3>
//                     </div>
//                     {hasNewProposals && (
//                       <Link
//                         href="/proposals/received"
//                         className="dropdown-item text-decoration-none"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                       </Link>
//                     )}
//                     {isSubscriptionPending && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-warning"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription is pending admin verification.
//                       </Link>
//                     )}
//                     {isSubscriptionExpired && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-danger"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription has expired. Subscribe to activate profile.
//                       </Link>
//                     )}
//                     {notifications
//                       .filter((notification) => !notification.isRead)
//                       .map((notification) => (
//                         <Link
//                           key={notification.id}
//                           href={notification.link || '/subscribe'}
//                           className="dropdown-item text-decoration-none text-primary"
//                           onClick={() => {
//                             markNotificationAsRead(notification.id);
//                             setIsNotificationsOpen(false);
//                           }}
//                         >
//                           {notification.content}
//                         </Link>
//                       ))}
//                     {socialMediaNotifications.map((notification) => (
//                       <div
//                         key={notification.id}
//                         className="dropdown-item text-decoration-none text-primary d-flex justify-content-between align-items-center"
//                       >
//                         <span>{notification.message}</span>
//                         <button
//                           onClick={() => {
//                             handleClearSocialMediaNotification(notification.id);
//                             setIsNotificationsOpen(false);
//                           }}
//                           className="btn btn-sm btn-outline-danger ms-2"
//                         >
//                           Dismiss
//                         </button>
//                       </div>
//                     ))}
//                     {!hasNewProposals &&
//                       !isSubscriptionExpired &&
//                       !isSubscriptionPending &&
//                       notifications.filter(n => !n.isRead).length === 0 &&
//                       socialMediaNotifications.length === 0 && (
//                         <div className="p-4 text-sm text-muted">No new notifications</div>
//                       )}
//                   </div>
//                 )}
//               </div>

//               <button
//                 onClick={handleLogout}
//                 className="btn"
//                 style={{ color: secondary }}
//               >
//                 Sign Out
//               </button>
//             </div>
//           )}
//         </div>
//       </div>
//     </nav>
//   );
// }





// 'use client';

// import Link from 'next/link';
// import { useSession, signOut } from 'next-auth/react';
// import { useState, useEffect } from 'react';
// import { Bell, User, Heart, FileHeart, MessageSquare } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import useSocialMediaStore from '@/lib/stores/useSocialMediaStore'; // Fixed: Default import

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

// export default function Navbar() {
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const { notifications: socialMediaNotifications, clearNotification: clearSocialMediaNotification } = useSocialMediaStore(); // Fixed: No getNotifications
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   const primary = '#464989';
//   const secondary = '#edb1c4';
//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead) || socialMediaNotifications.length > 0;

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//       fetchNotifications(Number(session.user.id));
//       // Fetch social media notifications
//       useSocialMediaStore.getState().fetchRequests(session.user.id); // Fetch social media requests
//     }
//   }, [session, fetchUserProposals]);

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

//   const handleClearSocialMediaNotification = (notificationId: string) => {
//     clearSocialMediaNotification(notificationId);
//     setSocialMediaNotifications((prev) =>
//       prev.filter((n) => n.id !== notificationId)
//     );
//   };

//   const handleLogout = () => {
//     signOut({ callbackUrl: '/' });
//   };

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <nav className="navbar navbar-expand-lg px-5" style={{ backgroundColor: primary }}>
//       <div className="container">
//         <button
//           className="navbar-toggler"
//           type="button"
//           data-bs-toggle="collapse"
//           data-bs-target="#navbarNav"
//           aria-controls="navbarNav"
//           aria-expanded="false"
//           aria-label="Toggle navigation"
//         >
//           <span className="navbar-toggler-icon"></span>
//         </button>
//         <div className="collapse navbar-collapse" id="navbarNav">
//           <ul className="navbar-nav me-auto">
//             <li className="nav-item">
//               <Link href="/" className="nav-link" style={{ color: 'white' }}>
//                 Home
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/browse" className="nav-link" style={{ color: 'white' }}>
//                 Matching
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/live-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Live Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/saved-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Saved Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/profile" className="nav-link" style={{ color: 'white' }}>
//                 My Profile
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/messages" className="nav-link" style={{ color: 'white' }}>
//                 <div className="flex items-center gap-1">
//                   <MessageSquare size={16} />
//                   <span>Messages</span>
//                 </div>
//               </Link>
//             </li>
//           </ul>

//           {session && (
//             <div className="d-flex align-items-center">
//               <div className="dropdown me-3">
//                 <button
//                   className="btn position-relative"
//                   onClick={toggleNotifications}
//                   style={{ color: 'white' }}
//                 >
//                   <Bell size={20} />
//                   {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending || hasUnreadNotifications) && (
//                     <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
//                       {pendingReceivedProposals.length + notifications.filter(n => !n.isRead).length + socialMediaNotifications.length}
//                     </span>
//                   )}
//                 </button>

//                 {isNotificationsOpen && (
//                   <div className="dropdown-menu show" style={{ right: 0, left: 'auto' }}>
//                     <div className="px-4 py-2 border-bottom">
//                       <h3 className="font-medium m-0">Notifications</h3>
//                     </div>
//                     {hasNewProposals && (
//                       <Link
//                         href="/proposals/received"
//                         className="dropdown-item text-decoration-none"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                       </Link>
//                     )}
//                     {isSubscriptionPending && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-warning"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription is pending admin verification.
//                       </Link>
//                     )}
//                     {isSubscriptionExpired && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-danger"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription has expired. Subscribe to activate profile.
//                       </Link>
//                     )}
//                     {notifications
//                       .filter((notification) => !notification.isRead)
//                       .map((notification) => (
//                         <Link
//                           key={notification.id}
//                           href={notification.link || '/subscribe'}
//                           className="dropdown-item text-decoration-none text-primary"
//                           onClick={() => {
//                             markNotificationAsRead(notification.id);
//                             setIsNotificationsOpen(false);
//                           }}
//                         >
//                           {notification.content}
//                         </Link>
//                       ))}
//                     {socialMediaNotifications.map((notification) => (
//                       <div
//                         key={notification.id}
//                         className="dropdown-item text-decoration-none text-primary d-flex justify-content-between align-items-center"
//                       >
//                         <span>{notification.message}</span>
//                         <button
//                           onClick={() => {
//                             handleClearSocialMediaNotification(notification.id);
//                             setIsNotificationsOpen(false);
//                           }}
//                           className="btn btn-sm btn-outline-danger ms-2"
//                         >
//                           Dismiss
//                         </button>
//                       </div>
//                     ))}
//                     {!hasNewProposals &&
//                       !isSubscriptionExpired &&
//                       !isSubscriptionPending &&
//                       notifications.filter(n => !n.isRead).length === 0 &&
//                       socialMediaNotifications.length === 0 && (
//                         <div className="p-4 text-sm text-muted">No new notifications</div>
//                       )}
//                   </div>
//                 )}
//               </div>

//               <button
//                 onClick={handleLogout}
//                 className="btn"
//                 style={{ color: secondary }}
//               >
//                 Sign Out
//               </button>
//             </div>
//           )}
//         </div>
//       </div>
//     </nav>
//   );
// }







// 'use client';

// import Link from 'next/link';
// import { useSession, signOut } from 'next-auth/react';
// import { useState, useEffect } from 'react';
// import { Bell, User, Heart, FileHeart, MessageSquare } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';
// import  useSocialMediaStore from '@/lib/stores/useSocialMediaStore';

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

// export default function Navbar() {
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const { getNotifications: getSocialMediaNotifications, clearNotification: clearSocialMediaNotification } = useSocialMediaStore();
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [socialMediaNotifications, setSocialMediaNotifications] = useState<SocialMediaNotification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   const primary = '#464989';
//   const secondary = '#edb1c4';
//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead) || socialMediaNotifications.length > 0;

//   useEffect(() => {
//     if (session?.user?.id) {
//       fetchUserProposals(Number(session.user.id));
//       fetchSubscriptionInfo(Number(session.user.id));
//       fetchNotifications(Number(session.user.id));
//       // Fetch social media notifications
//       const socialNotifs = getSocialMediaNotifications(session.user.id);
//       setSocialMediaNotifications(socialNotifs);
//     }
//   }, [session, fetchUserProposals, getSocialMediaNotifications]);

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

//   const handleClearSocialMediaNotification = (notificationId: string) => {
//     clearSocialMediaNotification(notificationId);
//     setSocialMediaNotifications((prev) =>
//       prev.filter((n) => n.id !== notificationId)
//     );
//   };

//   const handleLogout = () => {
//     signOut({ callbackUrl: '/' });
//   };

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <nav className="navbar navbar-expand-lg px-5" style={{ backgroundColor: primary }}>
//       <div className="container">
//         <button
//           className="navbar-toggler"
//           type="button"
//           data-bs-toggle="collapse"
//           data-bs-target="#navbarNav"
//           aria-controls="navbarNav"
//           aria-expanded="false"
//           aria-label="Toggle navigation"
//         >
//           <span className="navbar-toggler-icon"></span>
//         </button>
//         <div className="collapse navbar-collapse" id="navbarNav">
//           <ul className="navbar-nav me-auto">
//             <li className="nav-item">
//               <Link href="/" className="nav-link" style={{ color: 'white' }}>
//                 Home
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/browse" className="nav-link" style={{ color: 'white' }}>
//                 Matching
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/live-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Live Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/saved-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Saved Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/profile" className="nav-link" style={{ color: 'white' }}>
//                 My Profile
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/messages" className="nav-link" style={{ color: 'white' }}>
//                 <div className="flex items-center gap-1">
//                   <MessageSquare size={16} />
//                   <span>Messages</span>
//                 </div>
//               </Link>
//             </li>
//           </ul>

//           {session && (
//             <div className="d-flex align-items-center">
//               <div className="dropdown me-3">
//                 <button
//                   className="btn position-relative"
//                   onClick={toggleNotifications}
//                   style={{ color: 'white' }}
//                 >
//                   <Bell size={20} />
//                   {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending || hasUnreadNotifications) && (
//                     <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
//                       {pendingReceivedProposals.length + notifications.filter(n => !n.isRead).length + socialMediaNotifications.length}
//                     </span>
//                   )}
//                 </button>

//                 {isNotificationsOpen && (
//                   <div className="dropdown-menu show" style={{ right: 0, left: 'auto' }}>
//                     <div className="px-4 py-2 border-bottom">
//                       <h3 className="font-medium m-0">Notifications</h3>
//                     </div>
//                     {hasNewProposals && (
//                       <Link
//                         href="/proposals/received"
//                         className="dropdown-item text-decoration-none"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                       </Link>
//                     )}
//                     {isSubscriptionPending && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-warning"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription is pending admin verification.
//                       </Link>
//                     )}
//                     {isSubscriptionExpired && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-danger"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription has expired. Subscribe to activate profile.
//                       </Link>
//                     )}
//                     {notifications
//                       .filter((notification) => !notification.isRead)
//                       .map((notification) => (
//                         <Link
//                           key={notification.id}
//                           href={notification.link || '/subscribe'}
//                           className="dropdown-item text-decoration-none text-primary"
//                           onClick={() => {
//                             markNotificationAsRead(notification.id);
//                             setIsNotificationsOpen(false);
//                           }}
//                         >
//                           {notification.content}
//                         </Link>
//                       ))}
//                     {socialMediaNotifications.map((notification) => (
//                       <div
//                         key={notification.id}
//                         className="dropdown-item text-decoration-none text-primary d-flex justify-content-between align-items-center"
//                       >
//                         <span>{notification.message}</span>
//                         <button
//                           onClick={() => {
//                             handleClearSocialMediaNotification(notification.id);
//                             setIsNotificationsOpen(false);
//                           }}
//                           className="btn btn-sm btn-outline-danger ms-2"
//                         >
//                           Dismiss
//                         </button>
//                       </div>
//                     ))}
//                     {!hasNewProposals &&
//                       !isSubscriptionExpired &&
//                       !isSubscriptionPending &&
//                       notifications.filter(n => !n.isRead).length === 0 &&
//                       socialMediaNotifications.length === 0 && (
//                         <div className="p-4 text-sm text-muted">No new notifications</div>
//                       )}
//                   </div>
//                 )}
//               </div>

//               <button
//                 onClick={handleLogout}
//                 className="btn"
//                 style={{ color: secondary }}
//               >
//                 Sign Out
//               </button>
//             </div>
//           )}
//         </div>
//       </div>
//     </nav>
//   );
// }





// 'use client'

// import Link from 'next/link';
// import { useSession, signOut } from 'next-auth/react';
// import { useState, useEffect } from 'react';
// import { Bell, User, Heart, FileHeart, MessageSquare } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';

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

// export default function Navbar() {
//   const { data: session } = useSession();
//   const { pendingReceivedProposals, fetchUserProposals } = useProposalStore();
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
//   const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [profileActive, setProfileActive] = useState<boolean>(false);

//   const primary = '#464989';
//   const secondary = '#edb1c4';
//   const hasNewProposals = pendingReceivedProposals.length > 0;
//   const isSubscriptionExpired = subscriptionInfo?.status === 'EXPIRED' || !subscriptionInfo;
//   const isSubscriptionPending = subscriptionInfo?.status === 'PENDING';
//   const hasUnreadNotifications = notifications.some((n) => !n.isRead);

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

//   const handleLogout = () => {
//     signOut({ callbackUrl: '/' });
//   };

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <nav className="navbar navbar-expand-lg px-5" style={{ backgroundColor: primary }}>
//       <div className="container">
//         <button
//           className="navbar-toggler"
//           type="button"
//           data-bs-toggle="collapse"
//           data-bs-target="#navbarNav"
//           aria-controls="navbarNav"
//           aria-expanded="false"
//           aria-label="Toggle navigation"
//         >
//           <span className="navbar-toggler-icon"></span>
//         </button>
//         <div className="collapse navbar-collapse" id="navbarNav">
//           <ul className="navbar-nav me-auto">
//             <li className="nav-item">
//               <Link href="/" className="nav-link" style={{ color: 'white' }}>
//                 Home
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/browse" className="nav-link" style={{ color: 'white' }}>
//                 Matching
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/live-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Live Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/saved-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Saved Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/profile" className="nav-link" style={{ color: 'white' }}>
//                 My Profile
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/messages" className="nav-link" style={{ color: 'white' }}>
//                 <div className="flex items-center gap-1">
//                   <MessageSquare size={16} />
//                   <span>Messages</span>
//                 </div>
//               </Link>
//             </li>
//           </ul>

//           {session && (
//             <div className="d-flex align-items-center">
//               <div className="dropdown me-3">
//                 <button
//                   className="btn position-relative"
//                   onClick={toggleNotifications}
//                   style={{ color: 'white' }}
//                 >
//                   <Bell size={20} />
//                   {(hasNewProposals || isSubscriptionExpired || isSubscriptionPending || hasUnreadNotifications) && (
//                     <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
//                       {hasNewProposals ? pendingReceivedProposals.length : notifications.filter(n => !n.isRead).length}
//                     </span>
//                   )}
//                 </button>

//                 {isNotificationsOpen && (
//                   <div className="dropdown-menu show" style={{ right: 0, left: 'auto' }}>
//                     <div className="px-4 py-2 border-bottom">
//                       <h3 className="font-medium m-0">Notifications</h3>
//                     </div>
//                     {hasNewProposals && (
//                       <Link
//                         href="/proposals/received"
//                         className="dropdown-item text-decoration-none"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                       </Link>
//                     )}
//                     {isSubscriptionPending && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-warning"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription is pending admin verification.
//                       </Link>
//                     )}
//                     {isSubscriptionExpired && (
//                       <Link
//                         href="/subscribe"
//                         className="dropdown-item text-decoration-none text-danger"
//                         onClick={() => setIsNotificationsOpen(false)}
//                       >
//                         Your subscription has expired. Subscribe to activate profile.
//                       </Link>
//                     )}
//                     {notifications
//                       .filter((notification) => !notification.isRead)
//                       .map((notification) => (
//                         <Link
//                           key={notification.id}
//                           href={notification.link || '/subscribe'}
//                           className="dropdown-item text-decoration-none text-primary"
//                           onClick={() => {
//                             markNotificationAsRead(notification.id);
//                             setIsNotificationsOpen(false);
//                           }}
//                         >
//                           {notification.content}
//                         </Link>
//                       ))}
//                     {!hasNewProposals && !isSubscriptionExpired && !isSubscriptionPending && notifications.filter(n => !n.isRead).length === 0 && (
//                       <div className="p-4 text-sm text-muted">No new notifications</div>
//                     )}
//                   </div>
//                 )}
//               </div>

//               <button
//                 onClick={handleLogout}
//                 className="btn"
//                 style={{ color: secondary }}
//               >
//                 Sign Out
//               </button>
//             </div>
//           )}
//         </div>
//       </div>
//     </nav>
//   );
// }


// 'use client'

// import Link from 'next/link';
// import { useSession, signOut } from 'next-auth/react';
// import { useState } from 'react';
// import { Bell, User, Heart, FileHeart, MessageSquare } from 'lucide-react';
// import useProposalStore from '@/store/proposalStore';

// export default function Navbar() {
//   const { data: session } = useSession();
//   const { pendingReceivedProposals } = useProposalStore();
//   const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

//   const primary = '#464989';
//   const secondary = '#edb1c4';
//   const hasNewProposals = pendingReceivedProposals.length > 0;

//   const handleLogout = () => {
//     signOut({ callbackUrl: '/' });
//   };

//   const toggleNotifications = () => {
//     setIsNotificationsOpen(!isNotificationsOpen);
//   };

//   return (
//     <nav className="navbar navbar-expand-lg px-5" style={{ backgroundColor: primary }}>
//       <div className="container">
//         {/* <Link href="/" className="navbar-brand" style={{ color: secondary }}>
//           RBAC
//         </Link> */}
//         <button
//           className="navbar-toggler"
//           type="button"
//           data-bs-toggle="collapse"
//           data-bs-target="#navbarNav"
//           aria-controls="navbarNav"
//           aria-expanded="false"
//           aria-label="Toggle navigation"
//         >
//           <span className="navbar-toggler-icon"></span>
//         </button>
//         <div className="collapse navbar-collapse" id="navbarNav">
//           <ul className="navbar-nav me-auto">
//             <li className="nav-item">
//               <Link href="/" className="nav-link" style={{ color: 'white' }}>
//                 Home
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/browse" className="nav-link" style={{ color: 'white' }}>
//                 Matching
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/live-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Live Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/saved-profiles" className="nav-link" style={{ color: 'white' }}>
//                 Saved Profiles
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/profile" className="nav-link" style={{ color: 'white' }}>
//                 My Profile
//               </Link>
//             </li>
//             <li className="nav-item">
//               <Link href="/messages" className="nav-link" style={{ color: 'white' }}>
//                 <div className="flex items-center gap-1">
//                   <MessageSquare size={16} />
//                   <span>Messages</span>
//                 </div>
//               </Link>
//             </li>
//           </ul>

//           {session && (
//             <div className="d-flex align-items-center">
//               <div className="dropdown me-3">
//                 <button
//                   className="btn position-relative"
//                   onClick={toggleNotifications}
//                   style={{ color: 'white' }}
//                 >
//                   <Bell size={20} />
//                   {hasNewProposals && (
//                     <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
//                       {pendingReceivedProposals.length}
//                     </span>
//                   )}
//                 </button>

//                 {isNotificationsOpen && (
//                   <div className="dropdown-menu show" style={{ right: 0, left: 'auto' }}>
//                     <div className="px-4 py-2 border-bottom">
//                       <h3 className="font-medium m-0">Notifications</h3>
//                     </div>
//                     {hasNewProposals ? (
//                       <div className="p-2">
//                         <Link
//                           href="/proposals/received"
//                           className="dropdown-item"
//                           onClick={() => setIsNotificationsOpen(false)}
//                         >
//                           You have {pendingReceivedProposals.length} new proposal{pendingReceivedProposals.length > 1 ? 's' : ''}
//                         </Link>
//                       </div>
//                     ) : (
//                       <div className="p-4 text-sm text-muted">No new notifications</div>
//                     )}
//                   </div>
//                 )}
//               </div>

//               <button
//                 onClick={handleLogout}
//                 className="btn"
//                 style={{ color: secondary }}
//               >
//                 Sign Out
//               </button>
//             </div>
//           )}
//         </div>
//       </div>
//     </nav>
//   );
// }
