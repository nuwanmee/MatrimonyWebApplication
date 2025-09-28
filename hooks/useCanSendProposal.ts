import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';

interface UseCanSendProposalResult {
  canSendProposal: boolean;
  isLoading: boolean;
  error: string | null;
}

export function useCanSendProposal(currentUserId: number | null): UseCanSendProposalResult {
  const [canSendProposal, setCanSendProposal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function checkProfileApproval() {
      if (!currentUserId) {
        setCanSendProposal(false);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const response = await fetch(`/api/profiles/${currentUserId}/status`);
        if (!response.ok) {
          throw new Error('Failed to fetch profile status');
        }
        const data = await response.json();
        setCanSendProposal(data.status === 'approved');
      } catch (err) {
        setError('Error checking profile status');
        setCanSendProposal(false);
        toast.error('Unable to verify profile status');
      } finally {
        setIsLoading(false);
      }
    }

    checkProfileApproval();
  }, [currentUserId]);

  return { canSendProposal, isLoading, error };
}