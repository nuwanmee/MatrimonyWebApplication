import { create } from 'zustand';

interface Profile {
  id: string; // Frontend uses string IDs
  userId: string;
  status: 'pending' | 'approved' | 'refused'; // Matches Prisma schema
  sex?: string | null;
  birthday?: string | null;
  district?: string | null;
  familyDetails?: string | null;
  hobbies?: string | null;
  expectations?: string | null;
  education?: string | null;
  occupation?: string | null;
  religion?: string | null;
  caste?: string | null;
  height?: number | null;
  maritalStatus?: string | null;
  motherTongue?: string | null;
  annualIncome?: string | null;
  aboutMe?: string | null;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  approvedBy?: string | null;
  photos: { id: string; url: string; isMain: boolean }[];
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    profilePicture?: string | null;
  };
}

interface ProfileState {
  pendingProfiles: Profile[];
  approvedProfiles: Profile[];
  refusedProfiles: Profile[];
  loading: boolean;
  error: string | null;
  fetchProfiles: () => Promise<void>;
  approveProfile: (id: string) => Promise<void>;
  refuseProfile: (id: string) => Promise<void>;
  reset: () => void;
}

export const useProfileStore = create<ProfileState>((set) => ({
  pendingProfiles: [],
  approvedProfiles: [],
  refusedProfiles: [],
  loading: false,
  error: null,
  
  fetchProfiles: async () => {
    set({ loading: true, error: null });
    
    try {
      const response = await fetch('/api/admin/profiles', {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch profiles: ${errorText}`);
      }

      const data = await response.json();
      
      // Convert backend data to frontend format
      const transformProfile = (profile: any): Profile => ({
        ...profile,
        id: String(profile.id),
        userId: String(profile.userId),
        photos: profile.photos?.map((photo: any) => ({
          id: String(photo.id),
          url: photo.url,
          isMain: photo.isMain
        })) || [],
        user: {
          id: String(profile.user?.id),
          name: profile.user?.name,
          email: profile.user?.email,
          profilePicture: profile.user?.profilePicture
        }
      });

      const profiles = Array.isArray(data) 
        ? data.map(transformProfile)
        : [];

      set({
        pendingProfiles: profiles.filter(p => p.status === 'pending'),
        approvedProfiles: profiles.filter(p => p.status === 'approved'),
        refusedProfiles: profiles.filter(p => p.status === 'refused'),
        loading: false
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to load profiles',
        loading: false
      });
    }
  },

  approveProfile: async (id: string) => {
    try {
      set({ loading: true, error: null });
      
      const response = await fetch(`/api/admin/profiles/${id}/approve`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Approval failed: ${response.status}`);
      }

      const updatedProfile = await response.json();

      set((state) => ({
        pendingProfiles: state.pendingProfiles.filter(p => p.id !== id),
        approvedProfiles: [...state.approvedProfiles, {
          ...updatedProfile,
          id: String(updatedProfile.id),
          userId: String(updatedProfile.userId)
        }],
        loading: false
      }));
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Approval failed',
        loading: false
      });
    }
  },
  
   refuseProfile: async (id) => {
    try {
      set({ loading: true });
      const response = await fetch(`/api/admin/profiles/${id}/refuse`, {
        method: 'PUT'
      });
      const updatedProfile = await response.json();
      set((state) => ({
        pendingProfiles: state.pendingProfiles.filter(p => p.id !== id),
        refusedProfiles: [...state.refusedProfiles, updatedProfile],
        loading: false
      }));
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },
  
  reset: () => {
    set({
      pendingProfiles: [],
      approvedProfiles: [],
      refusedProfiles: [],
      loading: false,
      error: null,
    });
  },
}));
