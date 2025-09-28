
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Container, Card, Button, Alert, Spinner } from 'react-bootstrap';
import Link from 'next/link';
import useSocialMediaStore from '@/lib/stores/useSocialMediaStore';
import { FaUser, FaCheck, FaTimes } from 'react-icons/fa';
import BackButton from '@/components/ui/BackButton';

interface SocialMediaRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  message: string | null;
  sender: {
    id: string;
    name: string | null;
    profile: {
      id: number;
    } | null;
  };
  receiver: {
    id: string;
    name: string | null;
  };
}

export default function SocialMediaRequestPage({ params }: { params: { id: string } }) {
  const { data: session } = useSession();
  const router = useRouter();
  const { acceptRequest, rejectRequest } = useSocialMediaStore();
  const [request, setRequest] = useState<SocialMediaRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRequest = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`/api/social-media-requests/${params.id}`);
        if (!response.ok) {
          throw new Error('Failed to fetch social media request');
        }
        const data = await response.json();
        setRequest(data.request);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRequest();
  }, [params.id]);

  const handleAccept = async () => {
    if (!request || !session?.user?.id) return;
    try {
      await acceptRequest(request.id);
      setRequest((prev) => prev ? { ...prev, status: 'ACCEPTED' } : null);
      toast.success('Social media request accepted');
    } catch (error) {
      toast.error('Failed to accept request');
    }
  };

  const handleReject = async () => {
    if (!request || !session?.user?.id) return;
    try {
      await rejectRequest(request.id);
      setRequest((prev) => prev ? { ...prev, status: 'REJECTED' } : null);
      toast.error('Social media request rejected');
    } catch (error) {
      toast.error('Failed to reject request');
    }
  };

  if (isLoading) {
    return (
      <Container className="py-4 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2">Loading request...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-4">
        <Alert variant="danger">{error}</Alert>
        <BackButton />
      </Container>
    );
  }

  if (!request) {
    return (
      <Container className="py-4">
        <Alert variant="warning">Request not found</Alert>
        <BackButton />
      </Container>
    );
  }

  const isReceiver = session?.user?.id === request.receiverId;
  const canAct = isReceiver && request.status === 'PENDING';

  return (
    <Container className="py-4">
      <BackButton />
      <Card className="shadow-sm">
        <Card.Header>
          <h3 className="h5 mb-0">Social Media Request</h3>
        </Card.Header>
        <Card.Body>
          <div className="mb-3">
            <FaUser className="me-2" />
            <strong>Sender:</strong>{' '}
            <Link href={`/profiles/${request.sender.profile?.id || ''}`}>
              {request.sender.name || 'Unknown'}
            </Link>
          </div>
          <div className="mb-3">
            <strong>Status:</strong>{' '}
            <span className={`badge bg-${request.status === 'PENDING' ? 'warning' : request.status === 'ACCEPTED' ? 'success' : 'danger'}`}>
              {request.status}
            </span>
          </div>
          {request.message && (
            <div className="mb-3">
              <strong>Message:</strong> {request.message}
            </div>
          )}
          {canAct && (
            <div className="d-flex gap-2">
              <Button variant="success" onClick={handleAccept}>
                <FaCheck className="me-2" /> Accept
              </Button>
              <Button variant="danger" onClick={handleReject}>
                <FaTimes className="me-2" /> Reject
              </Button>
            </div>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
}
