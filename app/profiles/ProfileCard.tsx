// app/profiles/ProfileCard.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Heart, Mail, User, X, Check, Bookmark, BookmarkCheck, BadgeCheck, ShieldAlert, Clock } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Card, Button, Badge, Stack, Tooltip, OverlayTrigger } from 'react-bootstrap';
import { ProfileWithDetails } from '@/types/profile';

interface ProfileCardProps {
  profile: ProfileWithDetails;
  currentUserId: number;
}

export default function ProfileCard({ profile, currentUserId }: ProfileCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [proposalStatus, setProposalStatus] = useState<string | null>(null);
  const [proposalId, setProposalId] = useState<number | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    fetchProposalStatus();
    checkIfProfileSaved();
  }, []);

  const fetchProposalStatus = async () => {
    try {
      const response = await fetch(`/api/proposals/status?receiverId=${profile.id}`);
      if (response.ok) {
        const data = await response.json();
        if (data.proposal) {
          setProposalStatus(data.proposal.status);
          setProposalId(data.proposal.id);
        }
      }
    } catch (error) {
      console.error('Error fetching proposal status:', error);
    }
  };

  const checkIfProfileSaved = async () => {
    if (!profile.profile?.id) return;
    try {
      const response = await fetch(`/api/saved-profiles/check?profileId=${profile.profile.id}`);
      if (response.ok) {
        const data = await response.json();
        setIsSaved(data.isSaved);
      }
    } catch (error) {
      console.error('Error checking saved profile:', error);
    }
  };

  const handleSaveProfile = async () => {
    if (isLoading || !profile.profile?.id) return;
    setIsLoading(true);
    
    try {
      const response = await fetch('/api/saved-profiles', {
        method: isSaved ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile.profile.id,
          userId: currentUserId,
        }),
      });

      if (response.ok) {
        setIsSaved(!isSaved);
        toast.success(isSaved ? 'Profile removed from saved!' : 'Profile saved!');
      } else {
        toast.error('Failed to update saved status');
      }
    } catch (error) {
      toast.error('Something went wrong!');
    } finally {
      setIsLoading(false);
    }
  };

  const getLastLoginText = () => {
    if (!profile.lastLogin) return 'Long time ago';
    const lastLoginDate = new Date(profile.lastLogin);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - lastLoginDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays <= 1) return 'Yesterday';
    if (diffDays <= 7) return 'This week';
    if (diffDays <= 30) return 'This month';
    return 'Long time ago';
  };

  const renderProfileStatusBadges = () => (
    <Stack direction="horizontal" gap={1} className="mt-1">
      {profile.isVerified && (
        <OverlayTrigger placement="top" overlay={<Tooltip>Verified Profile</Tooltip>}>
          <Badge bg="success" pill className="d-flex align-items-center">
            <BadgeCheck size={12} className="me-1" /> Verified
          </Badge>
        </OverlayTrigger>
      )}
      
      {profile.isProfileComplete ? (
        <OverlayTrigger placement="top" overlay={<Tooltip>Complete Profile</Tooltip>}>
          <Badge bg="info" pill className="d-flex align-items-center">
            <Check size={12} className="me-1" /> Complete
          </Badge>
        </OverlayTrigger>
      ) : (
        <OverlayTrigger placement="top" overlay={<Tooltip>Incomplete Profile</Tooltip>}>
          <Badge bg="warning" pill className="d-flex align-items-center">
            <ShieldAlert size={12} className="me-1" /> Incomplete
          </Badge>
        </OverlayTrigger>
      )}
      
      <OverlayTrigger placement="top" overlay={<Tooltip>Last Active</Tooltip>}>
        <Badge bg="secondary" pill className="d-flex align-items-center">
          <Clock size={12} className="me-1" /> {getLastLoginText()}
        </Badge>
      </OverlayTrigger>
    </Stack>
  );

  const renderProposalState = () => {
    if (!proposalStatus) return null;

    const stateConfig = {
      SENT: { bg: 'warning', icon: <Heart size={14} />, text: 'Proposal Sent', tooltip: 'Waiting for response' },
      RECEIVED: { bg: 'primary', icon: <Mail size={14} />, text: 'Proposal Received', tooltip: 'Respond to proposal' },
      ACCEPTED: { bg: 'success', icon: <Check size={14} />, text: 'Accepted', tooltip: 'Proposal accepted' },
      REJECTED: { bg: 'danger', icon: <X size={14} />, text: 'Rejected', tooltip: 'Proposal rejected' }
    };

    const state = stateConfig[proposalStatus as keyof typeof stateConfig];
    return (
      <OverlayTrigger placement="top" overlay={<Tooltip>{state.tooltip}</Tooltip>}>
        <Badge bg={state.bg} pill className="d-flex align-items-center mt-1">
          {state.icon}
          <span className="ms-1">{state.text}</span>
        </Badge>
      </OverlayTrigger>
    );
  };

  if (!hydrated) return null;

  const mainPhoto = profile.profile?.photos?.find(p => p.isMain)?.url || 
    `/images/default-${profile.profile?.sex?.toLowerCase() || 'neutral'}.png`;
  const age = profile.age || (profile.dateOfBirth ? new Date().getFullYear() - new Date(profile.dateOfBirth).getFullYear() : null);

  return (
    <Card className="h-100" style={{ maxWidth: '350px' }}>
      <div className="position-relative">
        <div className="w-100" style={{ height: '200px', overflow: 'hidden' }}>
          <img
            src={mainPhoto}
            alt={profile.profileId}
            className="w-100 h-100 object-fit-cover"
          />
        </div>
        
        {isSaved && (
          <Badge bg="primary" className="position-absolute top-2 start-2">
            <BookmarkCheck size={14} className="me-1" />
            Saved
          </Badge>
        )}

        <Button
          variant="light"
          onClick={handleSaveProfile}
          className="position-absolute top-2 end-2 p-1 rounded-circle shadow-sm"
          size="sm"
          aria-label={isSaved ? 'Remove from saved profiles' : 'Save profile'}
          disabled={isLoading}
        >
          {isSaved ? (
            <BookmarkCheck size={18} className="text-primary" />
          ) : (
            <Bookmark size={18} />
          )}
        </Button>
      </div>

      <Card.Body className="d-flex flex-column p-3">
        <Link href={`/profiles/${profile.id}`} className="text-decoration-none text-dark">
          <div className="d-flex justify-content-between align-items-start mb-2">
            <div>
              <Card.Title className="mb-0 fs-5 d-flex align-items-center">
                {profile.firstName} {profile.lastName}
                {profile.isVerified && (
                  <BadgeCheck size={16} className="ms-1 text-success" />
                )}
              </Card.Title>
              {renderProfileStatusBadges()}
            </div>
            {age && (
              <Card.Subtitle className="text-muted fs-6">
                {age} yrs
              </Card.Subtitle>
            )}
          </div>

          <div className="d-flex align-items-center mb-2">
            {profile.profile?.sex && <small className="me-2">{profile.profile.sex}</small>}
            {profile.profile?.height && <small className="me-2">• {profile.profile.height}cm</small>}
            {profile.profile?.district && <small>• {profile.profile.district}</small>}
          </div>

          {profile.occupation && (
            <div className="mb-2">
              <small className="text-muted">Works as</small>
              <div>{profile.occupation}</div>
            </div>
          )}

          {profile.education && (
            <div className="mb-2">
              <small className="text-muted">Education</small>
              <div>{profile.education}</div>
            </div>
          )}

          {profile.profile?.aboutMe && (
            <div className="mb-2">
              <small className="text-muted">About</small>
              <p className="mb-0 text-truncate">{profile.profile.aboutMe}</p>
            </div>
          )}

          {renderProposalState()}
        </Link>

        <div className="mt-auto pt-2">
          <Stack gap={2}>
            {proposalStatus === null && (
              <Button
                variant="primary"
                size="sm"
                href={`/profiles/${profile.id}/propose`}
                as={Link}
                disabled={isLoading}
              >
                <Heart size={14} className="me-1" />
                {isLoading ? 'Loading...' : 'Send Proposal'}
              </Button>
            )}

            {proposalStatus === 'SENT' && (
              <Button variant="outline-secondary" size="sm" disabled>
                <Heart size={14} className="me-1" />
                Proposal Sent
              </Button>
            )}

            {proposalStatus === 'ACCEPTED' && (
              <Button
                variant="success"
                size="sm"
                href={`/messages/${profile.id}`}
                as={Link}
              >
                <Mail size={14} className="me-1" />
                Message
              </Button>
            )}

            <Button
              variant="outline-primary"
              size="sm"
              href={`/profiles/${profile.id}`}
              as={Link}
            >
              <User size={14} className="me-1" />
              View Profile
            </Button>
          </Stack>
        </div>
      </Card.Body>
    </Card>
  );
}

