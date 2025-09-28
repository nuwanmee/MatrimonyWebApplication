// store/notificationStore.ts
'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface NotificationCounts {
  pendingProfiles: number;
  pendingPayments: number;
  pendingReports: number;
  lastUpdated: string;
}

interface NotificationState {
  counts: NotificationCounts;
  loading: boolean;
  error: string | null;
  
  // Actions
  updateCounts: (newCounts: Partial<NotificationCounts>) => void;
  clearNotifications: (type: keyof Omit<NotificationCounts, 'lastUpdated'>) => void;
  clearAllNotifications: () => void;
  fetchCounts: () => Promise<void>;
  markAsViewed: (type: keyof Omit<NotificationCounts, 'lastUpdated'>) => void;
  resetCounts: () => void;
}

const initialCounts: NotificationCounts = {
  pendingProfiles: 0,
  pendingPayments: 0,
  pendingReports: 0,
  lastUpdated: new Date().toISOString(),
};

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      counts: initialCounts,
      loading: false,
      error: null,

      updateCounts: (newCounts) => {
        console.log('Notification store: Updating counts', newCounts);
        set((state) => ({
          counts: {
            ...state.counts,
            ...newCounts,
            lastUpdated: new Date().toISOString(),
          }
        }));
      },

      clearNotifications: (type) => {
        console.log(`Notification store: Clearing ${type} notifications`);
        set((state) => ({
          counts: {
            ...state.counts,
            [type]: 0,
            lastUpdated: new Date().toISOString(),
          }
        }));
      },

      clearAllNotifications: () => {
        console.log('Notification store: Clearing all notifications');
        set({
          counts: {
            ...initialCounts,
            lastUpdated: new Date().toISOString(),
          }
        });
      },

      markAsViewed: (type) => {
        console.log(`Notification store: Marking ${type} as viewed`);
        set((state) => ({
          counts: {
            ...state.counts,
            [type]: 0,
            lastUpdated: new Date().toISOString(),
          }
        }));
      },

      resetCounts: () => {
        console.log('Notification store: Resetting all counts');
        set({
          counts: initialCounts,
          error: null,
        });
      },

      fetchCounts: async () => {
        const currentState = get();
        if (currentState.loading) {
          console.log('Notification store: Already fetching, skipping');
          return;
        }

        console.log('Notification store: Fetching notification counts');
        set({ loading: true, error: null });

        try {
          // Fetch pending profiles count
          const profilesResponse = await fetch('/api/profiles/pending/count', {
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' }
          });
          
          let pendingProfiles = 0;
          if (profilesResponse.ok) {
            const profilesData = await profilesResponse.json();
            pendingProfiles = profilesData.count || 0;
          } else {
            console.warn('Failed to fetch pending profiles count');
          }

          // Fetch pending payments count
          const paymentsResponse = await fetch('/api/receipts/pending/count', {
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' }
          });
          
          let pendingPayments = 0;
          if (paymentsResponse.ok) {
            const paymentsData = await paymentsResponse.json();
            pendingPayments = paymentsData.count || 0;
          } else {
            console.warn('Failed to fetch pending payments count');
          }

          // You can add more notification types here
          const pendingReports = 0; // Placeholder

          const newCounts = {
            pendingProfiles,
            pendingPayments,
            pendingReports,
            lastUpdated: new Date().toISOString(),
          };

          console.log('Notification store: Fetched counts', newCounts);
          set({ counts: newCounts, loading: false, error: null });

        } catch (error: any) {
          console.error('Notification store: Error fetching counts', error);
          set({ 
            error: error.message || 'Failed to fetch notification counts',
            loading: false 
          });
        }
      },
    }),
    {
      name: 'admin-notifications',
      partialize: (state) => ({ counts: state.counts }),
    }
  )
);