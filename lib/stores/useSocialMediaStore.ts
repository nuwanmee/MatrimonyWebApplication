
import { create } from 'zustand';
import { SocialMediaRequest } from '@/types/socialMedia';

interface SocialMediaStore {
  requests: SocialMediaRequest[];
  notifications: { id: string; message: string; userId: string }[];
  isLoading: boolean;
  error: string | null;
  sendRequest: (senderId: string, receiverId: string) => Promise<void>;
  acceptRequest: (requestId: string) => Promise<void>;
  rejectRequest: (requestId: string) => Promise<void>;
  getRequestStatus: (senderId: string, receiverId: string) => SocialMediaRequest | undefined;
  fetchRequests: (userId: string) => Promise<void>;
  clearError: () => void;
  clearNotification: (notificationId: string) => void;
}

const initialState = {
  requests: [],
  notifications: [],
  isLoading: false,
  error: null,
};

const useSocialMediaStore = create<SocialMediaStore>((set, get) => ({
  ...initialState,
  sendRequest: async (senderId, receiverId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/social-media-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId, receiverId }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send request');
      }
      const { request } = await response.json();
      set((state) => ({
        requests: [...state.requests, request],
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
  acceptRequest: async (requestId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/social-media-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, status: 'ACCEPTED' }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to accept request');
      }
      const { request } = await response.json();
      set((state) => ({
        requests: state.requests.map((r) => (r.id === requestId ? request : r)),
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
  rejectRequest: async (requestId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/social-media-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, status: 'REJECTED' }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to reject request');
      }
      const { request } = await response.json();
      set((state) => ({
        requests: state.requests.map((r) => (r.id === requestId ? request : r)),
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
  fetchRequests: async (userId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/social-media-requests?userId=${userId}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch requests');
      }
      const { requests, notifications } = await response.json();
      set({
        requests: requests || [],
        notifications: notifications || [],
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
        requests: [],
        notifications: [],
      });
    }
  },
  getRequestStatus: (senderId, receiverId) => {
    return get().requests.find(
      (r) => r.senderId === senderId && r.receiverId === receiverId
    );
  },
  clearError: () => set({ error: null }),
  clearNotification: (notificationId) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== notificationId),
    }));
  },
}));

export default useSocialMediaStore;




// import { create } from 'zustand';
// import { SocialMediaRequest } from '@/types/socialMedia';

// interface SocialMediaStore {
//   requests: SocialMediaRequest[];
//   notifications: { id: string; message: string; userId: string }[];
//   isLoading: boolean;
//   error: string | null;
//   sendRequest: (senderId: string, receiverId: string) => Promise<void>;
//   acceptRequest: (requestId: string) => Promise<void>;
//   rejectRequest: (requestId: string) => Promise<void>;
//   getRequestStatus: (senderId: string, receiverId: string) => SocialMediaRequest | undefined;
//   fetchRequests: (userId: string) => Promise<void>;
//   clearError: () => void;
//   clearNotification: (notificationId: string) => void; // Added for Navbar and Sidebar
// }

// const initialState = {
//   requests: [],
//   notifications: [],
//   isLoading: false,
//   error: null,
// };

// const useSocialMediaStore = create<SocialMediaStore>((set, get) => ({
//   ...initialState,
//   sendRequest: async (senderId, receiverId) => {
//     set({ isLoading: true, error: null });
//     try {
//       const response = await fetch('/api/social-media-requests', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ senderId, receiverId }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to send request');
//       }
//       const { request } = await response.json();
//       set((state) => ({
//         requests: [...state.requests, request],
//         isLoading: false,
//       }));
//     } catch (error: any) {
//       set({ error: error.message, isLoading: false });
//       throw error;
//     }
//   },
//   acceptRequest: async (requestId) => {
//     set({ isLoading: true, error: null });
//     try {
//       const response = await fetch('/api/social-media-requests', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ requestId, status: 'ACCEPTED' }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to accept request');
//       }
//       const { request } = await response.json();
//       set((state) => ({
//         requests: state.requests.map((r) => (r.id === requestId ? request : r)),
//         isLoading: false,
//       }));
//     } catch (error: any) {
//       set({ error: error.message, isLoading: false });
//       throw error;
//     }
//   },
//   rejectRequest: async (requestId) => {
//     set({ isLoading: true, error: null });
//     try {
//       const response = await fetch('/api/social-media-requests', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ requestId, status: 'REJECTED' }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to reject request');
//       }
//       const { request } = await response.json();
//       set((state) => ({
//         requests: state.requests.map((r) => (r.id === requestId ? request : r)),
//         isLoading: false,
//       }));
//     } catch (error: any) {
//       set({ error: error.message, isLoading: false });
//       throw error;
//     }
//   },
//   fetchRequests: async (userId) => {
//     set({ isLoading: true, error: null });
//     try {
//       const response = await fetch(`/api/social-media-requests?userId=${userId}`);
//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to fetch requests');
//       }
//       const { requests, notifications } = await response.json();
//       set({
//         requests: requests || [],
//         notifications: notifications || [],
//         isLoading: false,
//       });
//     } catch (error: any) {
//       set({
//         error: error.message,
//         isLoading: false,
//         requests: [],
//         notifications: [],
//       });
//     }
//   },
//   getRequestStatus: (senderId, receiverId) => {
//     return get().requests.find(
//       (r) => r.senderId === senderId && r.receiverId === receiverId
//     );
//   },
//   clearError: () => set({ error: null }),
//   clearNotification: (notificationId) => {
//     set((state) => ({
//       notifications: state.notifications.filter((n) => n.id !== notificationId),
//     }));
//   },
// }));

// export default useSocialMediaStore;





// import { create } from 'zustand';
// import { SocialMediaRequest } from '@/types/socialMedia';

// interface SocialMediaStore {
//   requests: SocialMediaRequest[];
//   notifications: { id: string; message: string; userId: string }[];
//   isLoading: boolean;
//   error: string | null;
//   sendRequest: (senderId: string, receiverId: string) => Promise<void>;
//   acceptRequest: (requestId: string) => Promise<void>;
//   rejectRequest: (requestId: string) => Promise<void>;
//   getRequestStatus: (senderId: string, receiverId: string) => SocialMediaRequest | undefined;
//   fetchRequests: (userId: string) => Promise<void>;
//   clearError: () => void;
// }

// const initialState = {
//   requests: [],
//   notifications: [],
//   isLoading: false,
//   error: null,
// };

// let serverSnapshot: SocialMediaStore = {
//   ...initialState,
//   sendRequest: async () => {},
//   acceptRequest: async () => {},
//   rejectRequest: async () => {},
//   getRequestStatus: () => undefined,
//   fetchRequests: async () => {},
//   clearError: () => {},
// };

// const useSocialMediaStoreBase = create<SocialMediaStore>((set, get) => ({
//   ...initialState,

//   sendRequest: async (senderId, receiverId) => {
//     set({ isLoading: true, error: null });
    
//     try {
//       const response = await fetch('/api/social-media-requests', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ senderId, receiverId }),
//       });

//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to send request');
//       }

//       const { request } = await response.json();
      
//       set((state) => ({
//         requests: [...state.requests, request],
//         isLoading: false,
//       }));
//     } catch (error: any) {
//       set({ 
//         error: error.message || 'Failed to send request', 
//         isLoading: false 
//       });
//       throw error;
//     }
//   },

//   acceptRequest: async (requestId) => {
//     set({ isLoading: true, error: null });
    
//     try {
//       const response = await fetch('/api/social-media-requests', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ requestId, status: 'ACCEPTED' }),
//       });

//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to accept request');
//       }

//       const { request: updatedRequest } = await response.json();

//       set((state) => ({
//         requests: state.requests.map((req) =>
//           req.id === requestId ? updatedRequest : req
//         ),
//         isLoading: false,
//       }));
//     } catch (error: any) {
//       set({ 
//         error: error.message || 'Failed to accept request', 
//         isLoading: false 
//       });
//       throw error;
//     }
//   },

//   rejectRequest: async (requestId) => {
//     set({ isLoading: true, error: null });
    
//     try {
//       const response = await fetch('/api/social-media-requests', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ requestId, status: 'REJECTED' }),
//       });

//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to reject request');
//       }

//       const { request: updatedRequest } = await response.json();

//       set((state) => ({
//         requests: state.requests.map((req) =>
//           req.id === requestId ? updatedRequest : req
//         ),
//         isLoading: false,
//       }));
//     } catch (error: any) {
//       set({ 
//         error: error.message || 'Failed to reject request', 
//         isLoading: false 
//       });
//       throw error;
//     }
//   },

//   fetchRequests: async (userId) => {
//     set({ isLoading: true, error: null });
    
//     try {
//       const response = await fetch(`/api/social-media-requests?userId=${userId}`);
      
//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to fetch requests');
//       }

//       const { requests, notifications } = await response.json();
      
//       set({ 
//         requests: requests || [], 
//         notifications: notifications || [],
//         isLoading: false 
//       });
//     } catch (error: any) {
//       set({ 
//         error: error.message || 'Failed to fetch requests', 
//         isLoading: false,
//         requests: [],
//         notifications: []
//       });
//     }
//   },

//   getRequestStatus: (senderId, receiverId) => {
//     const state = get();
//     return state.requests.find(
//       (req) => req.senderId === senderId && req.receiverId === receiverId
//     );
//   },

//   clearError: () => set({ error: null }),
// }));

// // SSR-safe selector function
// export const useSocialMediaStore = ((selector: (state: SocialMediaStore) => any) => {
//   if (typeof window === 'undefined') {
//     return selector(serverSnapshot);
//   }
//   return useSocialMediaStoreBase(selector);
// }) as typeof useSocialMediaStoreBase & {
//   getServerSnapshot?: () => SocialMediaStore;
// };

// useSocialMediaStore.getServerSnapshot = () => serverSnapshot;

// // Initialize store with server data
// export const initializeSocialMediaStore = async (userId: string) => {
//   if (typeof window === 'undefined') return;
  
//   try {
//     await useSocialMediaStoreBase.getState().fetchRequests(userId);
//   } catch (error) {
//     console.error('Failed to initialize social media store:', error);
//   }
// };

// // Update server snapshot for SSR
// export const updateServerSnapshot = (newSnapshot: Partial<SocialMediaStore>) => {
//   serverSnapshot = { ...serverSnapshot, ...newSnapshot };
// };