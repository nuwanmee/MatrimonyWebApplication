

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Heart, Mail, User, X, Check, Bookmark, BookmarkCheck, BadgeCheck, ShieldAlert, Clock, Camera } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Card, Button, Badge, Stack, Tooltip, OverlayTrigger } from 'react-bootstrap';
import SendProposalButton from './proposals/SendProposalButton';
import { useHasAcceptedProposal } from '@/store/proposal';
import useProposalStore from '@/store/proposalStore'; // Import the Zustand store

interface ProfileCardProps {
  profile: {
    id: number;
    profileId: string;
    lastLogin?: string;
    isVerified?: boolean;
    isProfileComplete?: boolean;
    email?: string;
    phone?: string;
    profile?: {
      id: number;
      status?: 'pending' | 'approved' | 'refused';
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
    };
  };
  isCurrentUser: boolean;
  proposalStatus?: string | null;
  currentUserId?: number | null;
  isAdmin?: boolean;
  onApprove?: () => Promise<void>;
  onRefuse?: () => Promise<void>;
  adminLoading?: boolean;
}

export default function ProfileCard({
  profile,
  isCurrentUser,
  proposalStatus: initialProposalStatus,
  currentUserId,
  isAdmin = false,
  onApprove,
  onRefuse,
  adminLoading = false,
}: ProfileCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [proposalStatus, setProposalStatus] = useState<string | null | undefined>(initialProposalStatus);
  const [proposalId, setProposalId] = useState<number | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  // Use Zustand store
  const { 
    sentProposals, 
    sendProposal, 
    isLoading: storeLoading 
  } = useProposalStore();

  const hasAcceptedProposal = useHasAcceptedProposal(currentUserId || 0, profile.id);

  // Get current proposal status from Zustand store
  const getCurrentProposalStatus = () => {
    if (!currentUserId) return null;
    
    const existingProposal = sentProposals.find(
      p => p.senderId === currentUserId && p.receiverId === profile.id
    );
    
    return existingProposal?.status || null;
  };

  const currentProposalStatus = getCurrentProposalStatus();

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!initialProposalStatus && currentUserId && !isCurrentUser && hydrated) {
      fetchProposalStatus();
    }
    checkIfProfileSaved();
  }, [currentUserId, profile.id, initialProposalStatus, isCurrentUser, hydrated]);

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
    if (!currentUserId || isCurrentUser || !profile.profile?.id) return;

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
    if (isLoading || isCurrentUser || !currentUserId || !profile.profile?.id) return;

    setIsLoading(true);
    try {
      const isCurrentlySaved = isSaved;
      setIsSaved(!isCurrentlySaved);

      const method = isCurrentlySaved ? 'DELETE' : 'POST';
      const response = await fetch('/api/saved-profiles', {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          profileId: profile.profile.id,
          userId: currentUserId,
        }),
      });

      if (response.ok) {
        toast.success(isCurrentlySaved ? 'Profile removed from saved!' : 'Profile saved!');
      } else {
        setIsSaved(isCurrentlySaved);
        toast.error(isCurrentlySaved ? 'Failed to remove profile' : 'Failed to save profile');
      }
    } catch (error) {
      setIsSaved(prev => !prev);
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

      {isAdmin && profile.profile?.status && (
        <OverlayTrigger placement="top" overlay={<Tooltip>Admin Status</Tooltip>}>
          <Badge 
            bg={
              profile.profile.status === 'pending' ? 'warning' :
              profile.profile.status === 'approved' ? 'success' : 'danger'
            } 
            pill 
            className="d-flex align-items-center"
          >
            {profile.profile.status.toUpperCase()}
          </Badge>
        </OverlayTrigger>
      )}
    </Stack>
  );

  const renderProposalState = () => {
    const status = currentProposalStatus || proposalStatus;
    if (!status) return null;

    const stateConfig = {
      PENDING: {
        bg: 'warning',
        icon: <Heart size={14} />,
        text: 'Proposal Sent',
        tooltip: 'Waiting for response'
      },
      RECEIVED: {
        bg: 'primary',
        icon: <Mail size={14} />,
        text: 'Proposal Received',
        tooltip: 'Respond to proposal'
      },
      ACCEPTED: {
        bg: 'success',
        icon: <Check size={14} />,
        text: 'Accepted',
        tooltip: 'Proposal accepted'
      },
      REJECTED: {
        bg: 'danger',
        icon: <X size={14} />,
        text: 'Rejected',
        tooltip: 'Proposal rejected'
      }
    };

    const state = stateConfig[status as keyof typeof stateConfig];

    return (
      <OverlayTrigger placement="top" overlay={<Tooltip>{state.tooltip}</Tooltip>}>
        <Badge bg={state.bg} pill className="d-flex align-items-center mt-1">
          {state.icon}
          <span className="ms-1">{state.text}</span>
        </Badge>
      </OverlayTrigger>
    );
  };

  const renderProfileImage = () => {
    const gender = profile.profile?.sex?.toLowerCase() || 'other';
    const mainPhoto = profile.profile?.photos?.find((p) => p.isMain);

    const defaultImages = {
      male: '/images/default-male.png',
      female: '/images/default-female.png',
      other: '/images/default-neutral.png'
    };

    const imageUrl = (hasAcceptedProposal || isCurrentUser || isAdmin) && mainPhoto?.url 
      ? mainPhoto.url 
      : defaultImages[gender as keyof typeof defaultImages] || defaultImages.other;

    return (
      <div 
        className="position-relative"
        onMouseEnter={() => isCurrentUser && setIsHovering(true)}
        onMouseLeave={() => isCurrentUser && setIsHovering(false)}
      >
        <div className="w-100" style={{ height: '200px', overflow: 'hidden' }}>
          <img
            src={imageUrl}
            alt={profile.profileId}
            className="w-100 h-100 object-fit-cover"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const fallbackDiv = document.createElement('div');
              fallbackDiv.className = `w-100 h-100 d-flex align-items-center justify-content-center ${
                gender === 'male' ? 'bg-primary' : 
                gender === 'female' ? 'bg-pink' : 'bg-secondary'
              }`;
              
              const placeholderText = gender === 'male' ? 'M' : gender === 'female' ? 'F' : 'O';
              fallbackDiv.innerHTML = `<span class="text-white display-4">${placeholderText}</span>`;
              target.parentNode?.insertBefore(fallbackDiv, target);
              target.parentNode?.removeChild(target);
            }}
          />
        </div>
        
        {isCurrentUser && isHovering && (
          <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-25">
            <Camera size={32} className="text-white" />
            <input
              type="file"
              accept="image/*"
              className="position-absolute top-0 start-0 w-100 h-100 opacity-0 cursor-pointer"
              onChange={handleImageUpload}
            />
          </div>
        )}
      </div>
    );
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length || !isCurrentUser) return;

    const file = e.target.files[0];
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('profileId', profile.profile?.id?.toString() || '');

      const response = await fetch('/api/profiles/upload-photo', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Profile photo updated successfully!');
      } else {
        throw new Error('Failed to upload photo');
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
      toast.error('Failed to upload photo');
    } finally {
      setIsLoading(false);
      setIsHovering(false);
    }
  };

  // Updated send proposal handler using Zustand
  const handleSendProposal = async () => {
    if (isLoading || storeLoading || isCurrentUser || !currentUserId) return;

    try {
      await sendProposal(currentUserId, profile.id);
      toast.success('Proposal sent successfully!');
    } catch (error) {
      console.error('Error sending proposal:', error);
      toast.error('Failed to send proposal');
    }
  };

  const handleProposalResponse = async (action: 'ACCEPTED' | 'REJECTED') => {
    if (isLoading || isCurrentUser || !proposalId) return;

    setIsLoading(true);
    try {
      setProposalStatus(action);
      await fetch(`/api/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: action }),
      });
    } catch (error) {
      setProposalStatus('RECEIVED');
    } finally {
      setIsLoading(false);
    }
  };

  // Get dynamic button config based on proposal status
  const getProposalButtonConfig = () => {
    const status = currentProposalStatus || proposalStatus;
    
    switch (status) {
      case 'PENDING':
        return {
          text: 'Sent',
          variant: 'outline-warning',
          disabled: true,
          icon: <Heart size={14} className="me-1" />
        };
      case 'ACCEPTED':
        return {
          text: 'Accepted',
          variant: 'outline-success',
          disabled: true,
          icon: <Check size={14} className="me-1" />
        };
      case 'REJECTED':
        return {
          text: 'Rejected',
          variant: 'outline-danger',
          disabled: true,
          icon: <X size={14} className="me-1" />
        };
      default:
        return {
          text: storeLoading ? 'Sending...' : 'Send Proposal',
          variant: 'primary',
          disabled: storeLoading,
          icon: <Heart size={14} className="me-1" />
        };
    }
  };

  if (!hydrated) return null;

  return (
    <Card className="h-100" style={{ maxWidth: '350px' }}>
      {renderProfileImage()}
      
      {isSaved && (
        <Badge bg="primary" className="position-absolute top-2 start-2">
          <BookmarkCheck size={14} className="me-1" />
          Saved
        </Badge>
      )}

      {!isCurrentUser && (
        <Button
          variant="light"
          onClick={handleSaveProfile}
          className="position-absolute top-2 end-2 p-1 rounded-circle shadow-sm"
          size="sm"
          aria-label={isSaved ? 'Remove from saved profiles' : 'Save profile'}
        >
          {isSaved ? (
            <BookmarkCheck size={18} className="text-primary" />
          ) : (
            <Bookmark size={18} />
          )}
        </Button>
      )}

      <Card.Body className="d-flex flex-column p-3">
        <Link href={`/profiles/${profile.id}`} className="text-decoration-none text-dark">
          <div className="d-flex justify-content-between align-items-start mb-2">
            <div>
              <Card.Title className="mb-0 fs-5 d-flex align-items-center">
                {profile.profileId}
                {profile.isVerified && (
                  <BadgeCheck size={16} className="ms-1 text-success" />
                )}
              </Card.Title>
              {renderProfileStatusBadges()}
            </div>
            <Card.Subtitle className="text-muted fs-6">
              {profile.profile?.birthday ? new Date().getFullYear() - new Date(profile.profile.birthday).getFullYear() : ''} yrs
            </Card.Subtitle>
          </div>

          <div className="d-flex align-items-center mb-2">
            {profile.profile?.sex && (
              <small className="me-2">{profile.profile.sex}</small>
            )}
            {profile.profile?.height && (
              <small className="me-2">• {profile.profile.height}cm</small>
            )}
            {profile.profile?.district && (
              <small>• {profile.profile.district}</small>
            )}
          </div>

          {profile.profile?.occupation && (
            <div className="mb-2">
              <small className="text-muted">Works as</small>
              <div>{profile.profile.occupation}</div>
            </div>
          )}

          {profile.profile?.education && (
            <div className="mb-2">
              <small className="text-muted">Education</small>
              <div>{profile.profile.education}</div>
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
            {isAdmin && profile.profile?.status === 'pending' && (
              <Stack direction="horizontal" gap={2}>
                <Button
                  variant="success"
                  size="sm"
                  onClick={onApprove}
                  disabled={adminLoading}
                >
                  <Check size={14} className="me-1" />
                  {adminLoading ? 'Approving...' : 'Approve'}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={onRefuse}
                  disabled={adminLoading}
                >
                  <X size={14} className="me-1" />
                  {adminLoading ? 'Rejecting...' : 'Reject'}
                </Button>
              </Stack>
            )}

            {!isAdmin && !isCurrentUser && (
              <>
                {/* Dynamic Send Proposal Button */}
                {(() => {
                  const buttonConfig = getProposalButtonConfig();
                  const status = currentProposalStatus || proposalStatus;
                  
                  // Show proposal response buttons for RECEIVED status
                  if (status === 'RECEIVED') {
                    return (
                      <Stack direction="horizontal" gap={2} className="justify-content-between">
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => handleProposalResponse('ACCEPTED')}
                          disabled={isLoading}
                        >
                          <Check size={14} className="me-1" />
                          {isLoading ? '...' : 'Accept'}
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleProposalResponse('REJECTED')}
                          disabled={isLoading}
                        >
                          <X size={14} className="me-1" />
                          {isLoading ? '...' : 'Reject'}
                        </Button>
                      </Stack>
                    );
                  }
                  
                  // Show message button for ACCEPTED status
                  if (status === 'ACCEPTED') {
                    return (
                      <>
                        <Button
                          variant={buttonConfig.variant as any}
                          size="sm"
                          disabled={buttonConfig.disabled}
                        >
                          {buttonConfig.icon}
                          {buttonConfig.text}
                        </Button>
                        <Link href={`/messages/${profile.id}`} passHref>
                          <Button
                            variant="success"
                            size="sm"
                          >
                            <Mail size={14} className="me-1" />
                            Message
                          </Button>
                        </Link>
                      </>
                    );
                  }
                  
                  // Default send proposal button
                  return (
                    <Button
                      variant={buttonConfig.variant as any}
                      size="sm"
                      onClick={handleSendProposal}
                      disabled={buttonConfig.disabled}
                    >
                      {buttonConfig.icon}
                      {buttonConfig.text}
                    </Button>
                  );
                })()}
              </>
            )}

            <Link href={`/profiles/${profile.id}`} passHref>
              <Button
                variant="outline-primary"
                size="sm"
              >
                <User size={14} className="me-1" />
                View Profile
              </Button>
            </Link>
          </Stack>
        </div>
      </Card.Body>
    </Card>
  );
}



















// 'use client';

// import { useState, useEffect } from 'react';
// import Link from 'next/link';
// import { Heart, Mail, User, X, Check, Bookmark, BookmarkCheck, BadgeCheck, ShieldAlert, Clock, Camera } from 'lucide-react';
// import { toast } from 'react-hot-toast';
// import { Card, Button, Badge, Stack, Tooltip, OverlayTrigger } from 'react-bootstrap';
// import SendProposalButton from './proposals/SendProposalButton';
// import { useHasAcceptedProposal } from '@/stores/proposal';

// interface ProfileCardProps {
//   profile: {
//     id: number;
//     profileId: string;
//     lastLogin?: string;
//     isVerified?: boolean;
//     isProfileComplete?: boolean;
//     email?: string;
//     phone?: string;
//     profile?: {
//       id: number;
//       status?: 'pending' | 'approved' | 'refused';
//       photos?: { id: number; url: string; isMain: boolean }[];
//       sex?: string;
//       birthday?: string;
//       district?: string;
//       maritalStatus?: string;
//       religion?: string;
//       caste?: string;
//       height?: number;
//       motherTongue?: string;
//       education?: string;
//       occupation?: string;
//       annualIncome?: string;
//       aboutMe?: string;
//       familyDetails?: string;
//       hobbies?: string;
//       expectations?: string;
//     };
//   };
//   isCurrentUser: boolean;
//   proposalStatus?: string | null;
//   currentUserId?: number | null;
//   isAdmin?: boolean;
//   onApprove?: () => Promise<void>;
//   onRefuse?: () => Promise<void>;
//   adminLoading?: boolean;
// }

// export default function ProfileCard({
//   profile,
//   isCurrentUser,
//   proposalStatus: initialProposalStatus,
//   currentUserId,
//   isAdmin = false,
//   onApprove,
//   onRefuse,
//   adminLoading = false,
// }: ProfileCardProps) {
//   const [isLoading, setIsLoading] = useState(false);
//   const [proposalStatus, setProposalStatus] = useState<string | null | undefined>(initialProposalStatus);
//   const [proposalId, setProposalId] = useState<number | null>(null);
//   const [isSaved, setIsSaved] = useState(false);
//   const [hydrated, setHydrated] = useState(false);
//   const [isHovering, setIsHovering] = useState(false);

//   const hasAcceptedProposal = useHasAcceptedProposal(currentUserId || 0, profile.id);

//   useEffect(() => {
//     setHydrated(true);
//   }, []);

//   useEffect(() => {
//     if (!initialProposalStatus && currentUserId && !isCurrentUser && hydrated) {
//       fetchProposalStatus();
//     }
//     checkIfProfileSaved();
//   }, [currentUserId, profile.id, initialProposalStatus, isCurrentUser, hydrated]);

//   const fetchProposalStatus = async () => {
//     try {
//       const response = await fetch(`/api/proposals/status?receiverId=${profile.id}`);
//       if (response.ok) {
//         const data = await response.json();
//         if (data.proposal) {
//           setProposalStatus(data.proposal.status);
//           setProposalId(data.proposal.id);
//         }
//       }
//     } catch (error) {
//       console.error('Error fetching proposal status:', error);
//     }
//   };

//   const checkIfProfileSaved = async () => {
//     if (!currentUserId || isCurrentUser || !profile.profile?.id) return;

//     try {
//       const response = await fetch(`/api/saved-profiles/check?profileId=${profile.profile.id}`);
//       if (response.ok) {
//         const data = await response.json();
//         setIsSaved(data.isSaved);
//       }
//     } catch (error) {
//       console.error('Error checking saved profile:', error);
//     }
//   };

//   const handleSaveProfile = async () => {
//     if (isLoading || isCurrentUser || !currentUserId || !profile.profile?.id) return;

//     setIsLoading(true);
//     try {
//       const isCurrentlySaved = isSaved;
//       setIsSaved(!isCurrentlySaved);

//       const method = isCurrentlySaved ? 'DELETE' : 'POST';
//       const response = await fetch('/api/saved-profiles', {
//         method,
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({
//           profileId: profile.profile.id,
//           userId: currentUserId,
//         }),
//       });

//       if (response.ok) {
//         toast.success(isCurrentlySaved ? 'Profile removed from saved!' : 'Profile saved!');
//       } else {
//         setIsSaved(isCurrentlySaved);
//         toast.error(isCurrentlySaved ? 'Failed to remove profile' : 'Failed to save profile');
//       }
//     } catch (error) {
//       setIsSaved(prev => !prev);
//       toast.error('Something went wrong!');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const getLastLoginText = () => {
//     if (!profile.lastLogin) return 'Long time ago';
    
//     const lastLoginDate = new Date(profile.lastLogin);
//     const now = new Date();
//     const diffDays = Math.floor((now.getTime() - lastLoginDate.getTime()) / (1000 * 60 * 60 * 24));
    
//     if (diffDays === 0) return 'Today';
//     if (diffDays <= 1) return 'Yesterday';
//     if (diffDays <= 7) return 'This week';
//     if (diffDays <= 30) return 'This month';
//     return 'Long time ago';
//   };

//   const renderProfileStatusBadges = () => (
//     <Stack direction="horizontal" gap={1} className="mt-1">
//       {profile.isVerified && (
//         <OverlayTrigger placement="top" overlay={<Tooltip>Verified Profile</Tooltip>}>
//           <Badge bg="success" pill className="d-flex align-items-center">
//             <BadgeCheck size={12} className="me-1" /> Verified
//           </Badge>
//         </OverlayTrigger>
//       )}
      
//       {profile.isProfileComplete ? (
//         <OverlayTrigger placement="top" overlay={<Tooltip>Complete Profile</Tooltip>}>
//           <Badge bg="info" pill className="d-flex align-items-center">
//             <Check size={12} className="me-1" /> Complete
//           </Badge>
//         </OverlayTrigger>
//       ) : (
//         <OverlayTrigger placement="top" overlay={<Tooltip>Incomplete Profile</Tooltip>}>
//           <Badge bg="warning" pill className="d-flex align-items-center">
//             <ShieldAlert size={12} className="me-1" /> Incomplete
//           </Badge>
//         </OverlayTrigger>
//       )}
      
//       <OverlayTrigger placement="top" overlay={<Tooltip>Last Active</Tooltip>}>
//         <Badge bg="secondary" pill className="d-flex align-items-center">
//           <Clock size={12} className="me-1" /> {getLastLoginText()}
//         </Badge>
//       </OverlayTrigger>

//       {isAdmin && profile.profile?.status && (
//         <OverlayTrigger placement="top" overlay={<Tooltip>Admin Status</Tooltip>}>
//           <Badge 
//             bg={
//               profile.profile.status === 'pending' ? 'warning' :
//               profile.profile.status === 'approved' ? 'success' : 'danger'
//             } 
//             pill 
//             className="d-flex align-items-center"
//           >
//             {profile.profile.status.toUpperCase()}
//           </Badge>
//         </OverlayTrigger>
//       )}
//     </Stack>
//   );

//   const renderProposalState = () => {
//     if (!proposalStatus) return null;

//     const stateConfig = {
//       PENDING: {
//         bg: 'warning',
//         icon: <Heart size={14} />,
//         text: 'Proposal Sent',
//         tooltip: 'Waiting for response'
//       },
//       RECEIVED: {
//         bg: 'primary',
//         icon: <Mail size={14} />,
//         text: 'Proposal Received',
//         tooltip: 'Respond to proposal'
//       },
//       ACCEPTED: {
//         bg: 'success',
//         icon: <Check size={14} />,
//         text: 'Accepted',
//         tooltip: 'Proposal accepted'
//       },
//       REJECTED: {
//         bg: 'danger',
//         icon: <X size={14} />,
//         text: 'Rejected',
//         tooltip: 'Proposal rejected'
//       }
//     };

//     const state = stateConfig[proposalStatus as keyof typeof stateConfig];

//     return (
//       <OverlayTrigger placement="top" overlay={<Tooltip>{state.tooltip}</Tooltip>}>
//         <Badge bg={state.bg} pill className="d-flex align-items-center mt-1">
//           {state.icon}
//           <span className="ms-1">{state.text}</span>
//         </Badge>
//       </OverlayTrigger>
//     );
//   };

//   const renderProfileImage = () => {
//     const gender = profile.profile?.sex?.toLowerCase() || 'other';
//     const mainPhoto = profile.profile?.photos?.find((p) => p.isMain);

//     const defaultImages = {
//       male: '/images/default-male.png',
//       female: '/images/default-female.png',
//       other: '/images/default-neutral.png'
//     };

//     const imageUrl = (hasAcceptedProposal || isCurrentUser || isAdmin) && mainPhoto?.url 
//       ? mainPhoto.url 
//       : defaultImages[gender as keyof typeof defaultImages] || defaultImages.other;

//     return (
//       <div 
//         className="position-relative"
//         onMouseEnter={() => isCurrentUser && setIsHovering(true)}
//         onMouseLeave={() => isCurrentUser && setIsHovering(false)}
//       >
//         <div className="w-100" style={{ height: '200px', overflow: 'hidden' }}>
//           <img
//             src={imageUrl}
//             alt={profile.profileId}
//             className="w-100 h-100 object-fit-cover"
//             onError={(e) => {
//               const target = e.target as HTMLImageElement;
//               target.style.display = 'none';
//               const fallbackDiv = document.createElement('div');
//               fallbackDiv.className = `w-100 h-100 d-flex align-items-center justify-content-center ${
//                 gender === 'male' ? 'bg-primary' : 
//                 gender === 'female' ? 'bg-pink' : 'bg-secondary'
//               }`;
              
//               const placeholderText = gender === 'male' ? 'M' : gender === 'female' ? 'F' : 'O';
//               fallbackDiv.innerHTML = `<span class="text-white display-4">${placeholderText}</span>`;
//               target.parentNode?.insertBefore(fallbackDiv, target);
//               target.parentNode?.removeChild(target);
//             }}
//           />
//         </div>
        
//         {isCurrentUser && isHovering && (
//           <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-25">
//             <Camera size={32} className="text-white" />
//             <input
//               type="file"
//               accept="image/*"
//               className="position-absolute top-0 start-0 w-100 h-100 opacity-0 cursor-pointer"
//               onChange={handleImageUpload}
//             />
//           </div>
//         )}
//       </div>
//     );
//   };

//   const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
//     if (!e.target.files?.length || !isCurrentUser) return;

//     const file = e.target.files[0];
//     setIsLoading(true);

//     try {
//       const formData = new FormData();
//       formData.append('file', file);
//       formData.append('profileId', profile.profile?.id?.toString() || '');

//       const response = await fetch('/api/profiles/upload-photo', {
//         method: 'POST',
//         body: formData,
//       });

//       if (response.ok) {
//         const data = await response.json();
//         toast.success('Profile photo updated successfully!');
//       } else {
//         throw new Error('Failed to upload photo');
//       }
//     } catch (error) {
//       console.error('Error uploading photo:', error);
//       toast.error('Failed to upload photo');
//     } finally {
//       setIsLoading(false);
//       setIsHovering(false);
//     }
//   };

//   const handleSendProposal = async () => {
//     if (isLoading || isCurrentUser || !currentUserId) return;

//     setIsLoading(true);
//     try {
//       setProposalStatus('PENDING');
//       const response = await fetch('/api/proposals', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           receiverId: profile.id,
//           senderId: currentUserId,
//         }),
//       });
//       if (response.ok) {
//         const data = await response.json();
//         setProposalId(data.id);
//       }
//     } catch (error) {
//       setProposalStatus(initialProposalStatus);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleProposalResponse = async (action: 'ACCEPTED' | 'REJECTED') => {
//     if (isLoading || isCurrentUser || !proposalId) return;

//     setIsLoading(true);
//     try {
//       setProposalStatus(action);
//       await fetch(`/api/proposals/${proposalId}`, {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ status: action }),
//       });
//     } catch (error) {
//       setProposalStatus('RECEIVED');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   if (!hydrated) return null;

//   return (
//     <Card className="h-100" style={{ maxWidth: '350px' }}>
//       {renderProfileImage()}
      
//       {isSaved && (
//         <Badge bg="primary" className="position-absolute top-2 start-2">
//           <BookmarkCheck size={14} className="me-1" />
//           Saved
//         </Badge>
//       )}

//       {!isCurrentUser && (
//         <Button
//           variant="light"
//           onClick={handleSaveProfile}
//           className="position-absolute top-2 end-2 p-1 rounded-circle shadow-sm"
//           size="sm"
//           aria-label={isSaved ? 'Remove from saved profiles' : 'Save profile'}
//         >
//           {isSaved ? (
//             <BookmarkCheck size={18} className="text-primary" />
//           ) : (
//             <Bookmark size={18} />
//           )}
//         </Button>
//       )}

//       <Card.Body className="d-flex flex-column p-3">
//         <Link href={`/profiles/${profile.id}`} className="text-decoration-none text-dark">
//           <div className="d-flex justify-content-between align-items-start mb-2">
//             <div>
//               <Card.Title className="mb-0 fs-5 d-flex align-items-center">
//                 {profile.profileId}
//                 {profile.isVerified && (
//                   <BadgeCheck size={16} className="ms-1 text-success" />
//                 )}
//               </Card.Title>
//               {renderProfileStatusBadges()}
//             </div>
//             <Card.Subtitle className="text-muted fs-6">
//               {profile.profile?.birthday ? new Date().getFullYear() - new Date(profile.profile.birthday).getFullYear() : ''} yrs
//             </Card.Subtitle>
//           </div>

//           <div className="d-flex align-items-center mb-2">
//             {profile.profile?.sex && (
//               <small className="me-2">{profile.profile.sex}</small>
//             )}
//             {profile.profile?.height && (
//               <small className="me-2">• {profile.profile.height}cm</small>
//             )}
//             {profile.profile?.district && (
//               <small>• {profile.profile.district}</small>
//             )}
//           </div>

//           {profile.profile?.occupation && (
//             <div className="mb-2">
//               <small className="text-muted">Works as</small>
//               <div>{profile.profile.occupation}</div>
//             </div>
//           )}

//           {profile.profile?.education && (
//             <div className="mb-2">
//               <small className="text-muted">Education</small>
//               <div>{profile.profile.education}</div>
//             </div>
//           )}

//           {profile.profile?.aboutMe && (
//             <div className="mb-2">
//               <small className="text-muted">About</small>
//               <p className="mb-0 text-truncate">{profile.profile.aboutMe}</p>
//             </div>
//           )}

//           {renderProposalState()}
//         </Link>

//         <div className="mt-auto pt-2">
//           <Stack gap={2}>
//             {isAdmin && profile.profile?.status === 'pending' && (
//               <Stack direction="horizontal" gap={2}>
//                 <Button
//                   variant="success"
//                   size="sm"
//                   onClick={onApprove}
//                   disabled={adminLoading}
//                 >
//                   <Check size={14} className="me-1" />
//                   {adminLoading ? 'Approving...' : 'Approve'}
//                 </Button>
//                 <Button
//                   variant="danger"
//                   size="sm"
//                   onClick={onRefuse}
//                   disabled={adminLoading}
//                 >
//                   <X size={14} className="me-1" />
//                   {adminLoading ? 'Rejecting...' : 'Reject'}
//                 </Button>
//               </Stack>
//             )}

//             {!isAdmin && !isCurrentUser && (
//               <>
//                 {proposalStatus === null && (
//                   <Button
//                     variant="primary"
//                     size="sm"
//                     onClick={handleSendProposal}
//                     disabled={isLoading}
//                   >
//                     <Heart size={14} className="me-1" />
//                     {isLoading ? 'Sending...' : 'Send Proposal'}
//                   </Button>
//                 )}

//                 {proposalStatus === 'PENDING' && (
//                   <Button variant="outline-secondary" size="sm" disabled>
//                     <Heart size={14} className="me-1" />
//                     Proposal Sent
//                   </Button>
//                 )}

//                 {proposalStatus === 'RECEIVED' && (
//                   <Stack direction="horizontal" gap={2} className="justify-content-between">
//                     <Button
//                       variant="success"
//                       size="sm"
//                       onClick={() => handleProposalResponse('ACCEPTED')}
//                       disabled={isLoading}
//                     >
//                       <Check size={14} className="me-1" />
//                       {isLoading ? '...' : 'Accept'}
//                     </Button>
//                     <Button
//                       variant="outline-danger"
//                       size="sm"
//                       onClick={() => handleProposalResponse('REJECTED')}
//                       disabled={isLoading}
//                     >
//                       <X size={14} className="me-1" />
//                       {isLoading ? '...' : 'Reject'}
//                     </Button>
//                   </Stack>
//                 )}

//                 {proposalStatus === 'ACCEPTED' && (
//                   <Link href={`/messages/${profile.id}`} passHref>
//                     <Button
//                       variant="success"
//                       size="sm"
//                     >
//                       <Mail size={14} className="me-1" />
//                       Message
//                     </Button>
//                   </Link>
//                 )}
//               </>
//             )}

//             <Link href={`/profiles/${profile.id}`} passHref>
//               <Button
//                 variant="outline-primary"
//                 size="sm"
//               >
//                 <User size={14} className="me-1" />
//                 View Profile
//               </Button>
//             </Link>
//           </Stack>
//         </div>
//       </Card.Body>
//       {!isAdmin && <SendProposalButton receiverId={profile.id} />}
//     </Card>
//   );
// }

