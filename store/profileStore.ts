'use client';

import { create } from 'zustand';

interface Profile {
  id: string;
  profileId: string;
  name?: string;
  lastLogin?: string;
  isVerified?: boolean;
  isProfileComplete?: boolean;
  email?: string;
  phone?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  isActive: boolean;
  photos?: { id: number; url: string; isMain: boolean }[];
  sex?: string;
  birthday?: string;
  district?: string;
  maritalStatus?: string;
  religion?: string;
  caste?: string;
  height?: number;
  motherTongue?: string;
  education?: string;
  occupation?: string;
  annualIncome?: string;
  aboutMe?: string;
  familyDetails?: string;
  hobbies?: string;
  expectations?: string;
  subscriptions?: { status: string }[];
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  twitterUrl?: string | null;
  linkedinUrl?: string | null;
  createdAt?: string;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  approvedBy?: string | null;
  rejectedBy?: string | null;
  rejectionReason?: string | null;
}

interface ProfileState {
  profiles: Profile[];
  pendingProfiles: Profile[];
  approvedProfiles: Profile[];
  rejectedProfiles: Profile[];
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  loading: boolean;
  error: string | null;
  addProfile: (profile: Profile) => void;
  updateProfile: (id: string, updates: Partial<Profile>) => void;
  approveProfile: (id: string) => Promise<void>;
  rejectProfile: (id: string, reason?: string) => Promise<void>;
  toggleActive: (id: string) => Promise<void>;
  fetchProfiles: () => Promise<void>;
  fetchPendingCount: () => Promise<void>;
  clearError: () => void;
}

const updateProfileCounts = (profiles: Profile[]) => {
  const pending = profiles.filter((p) => p.status === 'PENDING');
  const approved = profiles.filter((p) => p.status === 'APPROVED');
  const rejected = profiles.filter((p) => p.status === 'REJECTED');
  
  return {
    pendingProfiles: pending,
    approvedProfiles: approved,
    rejectedProfiles: rejected,
    pendingCount: pending.length,
    approvedCount: approved.length,
    rejectedCount: rejected.length,
  };
};

export const useProfileStore = create<ProfileState>((set, get) => ({
  profiles: [],
  pendingProfiles: [],
  approvedProfiles: [],
  rejectedProfiles: [],
  pendingCount: 0,
  approvedCount: 0,
  rejectedCount: 0,
  loading: false,
  error: null,

  clearError: () => set({ error: null }),

  addProfile: (profile) =>
    set((state) => {
      const newProfile = { ...profile, status: 'PENDING' as const };
      const newProfiles = [...state.profiles, newProfile];
      const counts = updateProfileCounts(newProfiles);
      return {
        profiles: newProfiles,
        ...counts,
      };
    }),

  updateProfile: (id, updates) =>
    set((state) => {
      const updatedProfiles = state.profiles.map((p) =>
        p.id === id ? { ...p, ...updates, status: 'PENDING' as const } : p
      );
      const counts = updateProfileCounts(updatedProfiles);
      
      return {
        profiles: updatedProfiles,
        ...counts,
      };
    }),

  approveProfile: async (id) => {
    set({ loading: true, error: null });
    try {
      console.log(`Approving profile ${id}...`);
      
      const response = await fetch(`/api/profiles/${id}/approve`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        },
      });
      
      console.log(`Approve response status: ${response.status}`);
      
      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
          console.error('Approve error response:', errorData);
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
        }
        throw new Error(errorMessage);
      }
      
      const updatedProfile = await response.json();
      console.log('Profile approved successfully:', updatedProfile);
      
      set((state) => {
        const updatedProfiles = state.profiles.map((p) =>
          p.id === id ? { ...p, status: 'APPROVED' as const, isActive: true } : p
        );
        const counts = updateProfileCounts(updatedProfiles);
        
        return {
          profiles: updatedProfiles,
          ...counts,
          loading: false,
        };
      });
    } catch (error: any) {
      console.error('Error approving profile:', error);
      set({ 
        error: error.message || 'Failed to approve profile', 
        loading: false 
      });
      throw error; // Re-throw so the component can handle it
    }
  },

  rejectProfile: async (id, reason = 'No reason provided') => {
    set({ loading: true, error: null });
    try {
      console.log(`Rejecting profile ${id} with reason: ${reason}`);
      
      const response = await fetch(`/api/profiles/${id}/reject`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        },
        body: JSON.stringify({ reason }),
      });
      
      console.log(`Reject response status: ${response.status}`);
      
      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
          console.error('Reject error response:', errorData);
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
        }
        throw new Error(errorMessage);
      }
      
      const updatedProfile = await response.json();
      console.log('Profile rejected successfully:', updatedProfile);
      
      set((state) => {
        const updatedProfiles = state.profiles.map((p) =>
          p.id === id ? { ...p, status: 'REJECTED' as const, isActive: false, rejectionReason: reason } : p
        );
        const counts = updateProfileCounts(updatedProfiles);
        
        return {
          profiles: updatedProfiles,
          ...counts,
          loading: false,
        };
      });
    } catch (error: any) {
      console.error('Error rejecting profile:', error);
      set({ 
        error: error.message || 'Failed to reject profile', 
        loading: false 
      });
      throw error; // Re-throw so the component can handle it
    }
  },

  toggleActive: async (id) => {
    set({ loading: true, error: null });
    try {
      console.log(`Toggling active status for profile ${id}...`);
      
      const response = await fetch(`/api/profiles/${id}/toggle-active`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        },
      });
      
      console.log(`Toggle active response status: ${response.status}`);
      
      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
          console.error('Toggle active error response:', errorData);
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
        }
        throw new Error(errorMessage);
      }
      
      const updatedProfile = await response.json();
      console.log('Profile active status toggled successfully:', updatedProfile);
      
      set((state) => {
        const updatedProfiles = state.profiles.map((p) =>
          p.id === id ? { ...p, isActive: updatedProfile.isActive } : p
        );
        const counts = updateProfileCounts(updatedProfiles);
        
        return {
          profiles: updatedProfiles,
          ...counts,
          loading: false,
        };
      });
    } catch (error: any) {
      console.error('Error toggling active status:', error);
      set({ 
        error: error.message || 'Failed to toggle active status', 
        loading: false 
      });
      throw error;
    }
  },

  fetchProfiles: async () => {
    console.log('fetchProfiles: Starting...');
    set({ loading: true, error: null });
    
    try {
      console.log('fetchProfiles: Making API request to /api/profiles');
      
      const response = await fetch('/api/profiles', { 
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
      
      console.log(`fetchProfiles: Response status: ${response.status} ${response.statusText}`);
      console.log(`fetchProfiles: Response headers:`, Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        console.error('fetchProfiles: Response not OK');
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        let errorDetails = null;
        
        try {
          const errorData = await response.json();
          console.error('fetchProfiles: Error response body:', errorData);
          errorMessage = errorData.error || errorMessage;
          errorDetails = errorData.details;
        } catch (parseError) {
          console.error('fetchProfiles: Failed to parse error response as JSON:', parseError);
          // Try to get response as text for debugging
          try {
            const errorText = await response.text();
            console.error('fetchProfiles: Error response as text:', errorText);
          } catch (textError) {
            console.error('fetchProfiles: Failed to get response as text:', textError);
          }
        }
        
        throw new Error(errorDetails ? `${errorMessage} (${errorDetails})` : errorMessage);
      }
      
      console.log('fetchProfiles: Parsing JSON response...');
      const data = await response.json();
      console.log(`fetchProfiles: Received ${Array.isArray(data) ? data.length : 'non-array'} profiles`);
      
      if (!Array.isArray(data)) {
        console.error('fetchProfiles: Expected array but got:', typeof data, data);
        throw new Error('Invalid response format: Expected array of profiles');
      }
      
      const profiles = data.map((p: any, index: number) => {
        console.log(`fetchProfiles: Processing profile ${index}:`, { id: p.id, name: p.name, status: p.status });
        return {
          ...p,
          id: p.id?.toString() || `unknown-${index}`,
          profileId: p.profileId?.toString() || p.id?.toString() || `unknown-${index}`,
        };
      });
      
      console.log('fetchProfiles: Calculating profile counts...');
      const counts = updateProfileCounts(profiles);
      console.log('fetchProfiles: Profile counts:', {
        total: profiles.length,
        pending: counts.pendingCount,
        approved: counts.approvedCount,
        rejected: counts.rejectedCount
      });
      
      set({
        profiles,
        ...counts,
        loading: false,
        error: null,
      });
      
      console.log('fetchProfiles: Successfully updated store');
      
    } catch (error: any) {
      console.error('fetchProfiles: Caught error:', error);
      console.error('fetchProfiles: Error stack:', error.stack);
      
      const errorMessage = error.message || 'Failed to load profiles';
      
      set({
        error: errorMessage,
        loading: false,
        profiles: [],
        pendingProfiles: [],
        approvedProfiles: [],
        rejectedProfiles: [],
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
      });
      
      // Don't throw here, let the component handle the error through the store state
    }
  },

  fetchPendingCount: async () => {
    try {
      console.log('fetchPendingCount: Starting...');
      
      const response = await fetch('/api/profiles/pending/count', { 
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
      
      console.log(`fetchPendingCount: Response status: ${response.status}`);
      
      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
          console.error('fetchPendingCount: Error response:', errorData);
        } catch (parseError) {
          console.error('fetchPendingCount: Failed to parse error response:', parseError);
        }
        throw new Error(errorMessage);
      }
      
      const result = await response.json();
      console.log('fetchPendingCount: Received result:', result);
      
      const count = typeof result === 'object' && result !== null ? result.count : result;
      
      if (typeof count !== 'number') {
        console.error('fetchPendingCount: Invalid count format:', count);
        throw new Error('Invalid count format received');
      }
      
      set({ pendingCount: count });
      console.log(`fetchPendingCount: Updated count to ${count}`);
      
    } catch (error: any) {
      console.error('fetchPendingCount: Error:', error);
      // Don't set error state for count fetch to avoid disrupting UI
      // Just log the error and continue
    }
  },
}));