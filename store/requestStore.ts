import { create } from 'zustand';
import { toast } from 'react-hot-toast';

export interface Proposal {
  id: number;
  senderId: number;
  receiverId: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  message?: string;
  createdAt: string;
  updatedAt: string;
  sender?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  receiver?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface ContactRequest {
  id: number;
  senderId: number;
  receiverId: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  message?: string;
  createdAt: string;
  updatedAt: string;
  sender?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  receiver?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface SocialMediaRequest {
  id: number;
  senderId: number;
  receiverId: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  message?: string;
  createdAt: string;
  updatedAt: string;
  sender?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  receiver?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface RequestState {
  // Proposals
  sentProposals: Proposal[];
  receivedProposals: Proposal[];
  
  // Contact Requests
  sentContactRequests: ContactRequest[];
  receivedContactRequests: ContactRequest[];
  
  // Social Media Requests
  sentSocialRequests: SocialMediaRequest[];
  receivedSocialRequests: SocialMediaRequest[];
  
  // Loading states
  isLoading: boolean;
  isProposalLoading: boolean;
  isContactRequestLoading: boolean;
  isSocialRequestLoading: boolean;
  
  // Actions
  // Proposals
  sendProposal: (senderId: number, receiverId: number, message?: string) => Promise<void>;
  respondToProposal: (proposalId: number, status: 'ACCEPTED' | 'REJECTED') => Promise<void>;
  fetchUserProposals: (userId: number) => Promise<void>;
  
  // Contact Requests
  sendContactRequest: (senderId: number, receiverId: number, message?: string) => Promise<void>;
  respondToContactRequest: (requestId: number, status: 'ACCEPTED' | 'REJECTED') => Promise<void>;
  fetchUserContactRequests: (userId: number) => Promise<void>;
  
  // Social Media Requests
  sendSocialRequest: (senderId: number, receiverId: number, message?: string) => Promise<void>;
  respondToSocialRequest: (requestId: number, status: 'ACCEPTED' | 'REJECTED') => Promise<void>;
  fetchUserSocialRequests: (userId: number) => Promise<void>;
  
  // Fetch all user requests
  fetchAllUserRequests: (userId: number) => Promise<void>;
  
  // Helper functions
  getProposalStatus: (receiverId: number) => 'PENDING' | 'ACCEPTED' | 'REJECTED' | null;
  getContactRequestStatus: (receiverId: number) => 'PENDING' | 'ACCEPTED' | 'REJECTED' | null;
  getSocialRequestStatus: (receiverId: number) => 'PENDING' | 'ACCEPTED' | 'REJECTED' | null;
}

const useRequestStore = create<RequestState>((set, get) => ({
  // Initial state
  sentProposals: [],
  receivedProposals: [],
  sentContactRequests: [],
  receivedContactRequests: [],
  sentSocialRequests: [],
  receivedSocialRequests: [],
  isLoading: false,
  isProposalLoading: false,
  isContactRequestLoading: false,
  isSocialRequestLoading: false,

  // Proposal Actions
  sendProposal: async (senderId: number, receiverId: number, message?: string) => {
    set({ isProposalLoading: true });
    try {
      const response = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId, receiverId, message }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send proposal');
      }

      const newProposal = await response.json();
      
      set(state => ({
        sentProposals: [...state.sentProposals, newProposal.proposal]
      }));
    } catch (error: any) {
      throw error;
    } finally {
      set({ isProposalLoading: false });
    }
  },

  respondToProposal: async (proposalId: number, status: 'ACCEPTED' | 'REJECTED') => {
    set({ isProposalLoading: true });
    try {
      const response = await fetch(`/api/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error('Failed to respond to proposal');
      }

      const updatedProposal = await response.json();
      
      set(state => ({
        receivedProposals: state.receivedProposals.map(p =>
          p.id === proposalId ? updatedProposal.proposal : p
        )
      }));
    } catch (error: any) {
      throw error;
    } finally {
      set({ isProposalLoading: false });
    }
  },

  fetchUserProposals: async (userId: number) => {
    set({ isLoading: true });
    try {
      const response = await fetch(`/api/proposals/user/${userId}`);
      if (!response.ok) throw new Error('Failed to fetch proposals');
      
      const data = await response.json();
      set({
        sentProposals: data.sent || [],
        receivedProposals: data.received || []
      });
    } catch (error: any) {
      console.error('Error fetching proposals:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  // Contact Request Actions
  sendContactRequest: async (senderId: number, receiverId: number, message?: string) => {
    set({ isContactRequestLoading: true });
    try {
      const response = await fetch('/api/contact-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId, receiverId, message }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send contact request');
      }

      const newRequest = await response.json();
      
      set(state => ({
        sentContactRequests: [...state.sentContactRequests, newRequest.contactRequest]
      }));
    } catch (error: any) {
      throw error;
    } finally {
      set({ isContactRequestLoading: false });
    }
  },

  respondToContactRequest: async (requestId: number, status: 'ACCEPTED' | 'REJECTED') => {
    set({ isContactRequestLoading: true });
    try {
      const response = await fetch(`/api/contact-requests/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error('Failed to respond to contact request');
      }

      const updatedRequest = await response.json();
      
      set(state => ({
        receivedContactRequests: state.receivedContactRequests.map(r =>
          r.id === requestId ? updatedRequest.contactRequest : r
        )
      }));
    } catch (error: any) {
      throw error;
    } finally {
      set({ isContactRequestLoading: false });
    }
  },

  fetchUserContactRequests: async (userId: number) => {
    try {
      const response = await fetch(`/api/contact-requests/user/${userId}`);
      if (!response.ok) throw new Error('Failed to fetch contact requests');
      
      const data = await response.json();
      set({
        sentContactRequests: data.sent || [],
        receivedContactRequests: data.received || []
      });
    } catch (error: any) {
      console.error('Error fetching contact requests:', error);
    }
  },

  // Social Media Request Actions
  sendSocialRequest: async (senderId: number, receiverId: number, message?: string) => {
    set({ isSocialRequestLoading: true });
    try {
      const response = await fetch('/api/social-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId, receiverId, message }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send social media request');
      }

      const newRequest = await response.json();
      
      set(state => ({
        sentSocialRequests: [...state.sentSocialRequests, newRequest.socialRequest]
      }));
    } catch (error: any) {
      throw error;
    } finally {
      set({ isSocialRequestLoading: false });
    }
  },

  respondToSocialRequest: async (requestId: number, status: 'ACCEPTED' | 'REJECTED') => {
    set({ isSocialRequestLoading: true });
    try {
      const response = await fetch(`/api/social-requests/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error('Failed to respond to social media request');
      }

      const updatedRequest = await response.json();
      
      set(state => ({
        receivedSocialRequests: state.receivedSocialRequests.map(r =>
          r.id === requestId ? updatedRequest.socialRequest : r
        )
      }));
    } catch (error: any) {
      throw error;
    } finally {
      set({ isSocialRequestLoading: false });
    }
  },

  fetchUserSocialRequests: async (userId: number) => {
    try {
      const response = await fetch(`/api/social-requests/user/${userId}`);
      if (!response.ok) throw new Error('Failed to fetch social requests');
      
      const data = await response.json();
      set({
        sentSocialRequests: data.sent || [],
        receivedSocialRequests: data.received || []
      });
    } catch (error: any) {
      console.error('Error fetching social requests:', error);
    }
  },

  // Fetch all requests for a user
  fetchAllUserRequests: async (userId: number) => {
    set({ isLoading: true });
    try {
      await Promise.all([
        get().fetchUserProposals(userId),
        get().fetchUserContactRequests(userId),
        get().fetchUserSocialRequests(userId)
      ]);
    } catch (error: any) {
      console.error('Error fetching all requests:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  // Helper functions
  getProposalStatus: (receiverId: number) => {
    const { sentProposals } = get();
    const proposal = sentProposals.find(p => p.receiverId === receiverId);
    return proposal?.status || null;
  },

  getContactRequestStatus: (receiverId: number) => {
    const { sentContactRequests } = get();
    const request = sentContactRequests.find(r => r.receiverId === receiverId);
    return request?.status || null;
  },

  getSocialRequestStatus: (receiverId: number) => {
    const { sentSocialRequests } = get();
    const request = sentSocialRequests.find(r => r.receiverId === receiverId);
    return request?.status || null;
  },
}));

export default useRequestStore;