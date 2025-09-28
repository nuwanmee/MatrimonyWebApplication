'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  FaHeart,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaUserGraduate,
  FaBriefcase,
  FaLanguage,
  FaVenusMars,
  FaBirthdayCake,
  FaUserTie,
  FaHome,
  FaEdit,
  FaLock,
  FaPaperPlane,
  FaCheck,
  FaTimes,
  FaBookmark,
} from 'react-icons/fa';
import { GiFamilyHouse } from 'react-icons/gi';
import { MdHeight } from 'react-icons/md';
import { Form, Button, Container, Alert, Card, Row, Col, Badge, Modal, Spinner } from 'react-bootstrap';
import BackButton from '@/components/ui/BackButton';
import { toast } from 'react-hot-toast';
import Image from 'next/image';
import useProposalStore from '@/store/proposalStore';
import useSocialMediaStore from '@/lib/stores/useSocialMediaStore';

interface Profile {
  id: number;
  userId: number;
  sex: string | null;
  birthday: string | null;
  district: string | null;
  familyDetails: string | null;
  hobbies: string | null; // Updated to string | null per schema
  expectations: string | null;
  education: string | null;
  occupation: string | null;
  religion: string | null;
  caste: string | null;
  height: number | null;
  maritalStatus: string | null;
  motherTongue: string | null;
  annualIncome: string | null;
  aboutMe: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  twitterUrl: string | null;
  linkedinUrl: string | null;
  photos: {
    id: number;
    url: string;
    isMain: boolean;
    isApproved: boolean;
  }[];
  preferences?: {
    id: number;
    userId: number;
    ageMin: number;
    ageMax: number;
    ageWeight: number;
    ageEnabled: boolean;
    heightMin: number;
    heightMax: number;
    heightWeight: number;
    heightEnabled: boolean;
    locations: string | null;
    locationsWeight: number;
    locationsEnabled: boolean;
    religion: string | null;
    religionWeight: number;
    religionEnabled: boolean;
    caste: string | null;
    casteWeight: number;
    casteEnabled: boolean;
    education: string | null;
    educationWeight: number;
    educationEnabled: boolean;
  } | null;
  user?: {
    id: number;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    isVerified: boolean | null;
    role: string; // Updated to string per schema
  };
}

export default function ProfilePage() {
  const params = useParams(); // Get dynamic route params
  const id = params.id as string; // Unwrap params directly (or use React.use(params) in future versions)
  const router = useRouter();
  const { data: session } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [formState, setFormState] = useState<Partial<Profile>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showContactModal, setShowContactModal] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaveLoading, setIsSaveLoading] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);

  // Zustand stores
  const { sentProposals, sendProposal, fetchUserProposals, isLoading: proposalLoading } = useProposalStore();
  const { sendRequest, getRequestStatus } = useSocialMediaStore();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);

        // Fetch profile data
        const profileResponse = await fetch(`/api/profiles/${id}`);
        if (!profileResponse.ok) {
          throw new Error(
            profileResponse.status === 404 ? 'Profile not found' : 'Failed to fetch profile'
          );
        }
        const profileData = await profileResponse.json();

        if (!profileData.profile) {
          throw new Error('Invalid profile data');
        }

        setProfile(profileData.profile);
        setFormState({
          ...profileData.profile,
          hobbies: profileData.profile.hobbies || '', // Convert to string for form
        });

        // Check if profile is saved
        await checkIfProfileSaved(profileData.profile.id);

        // Fetch user proposals if logged in
        if (session?.user?.id) {
          await fetchUserProposals(parseInt(session.user.id));
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id, session?.user?.id, fetchUserProposals]);

  const checkIfProfileSaved = async (profileId: number) => {
    if (!session?.user?.id || session.user.id === profile?.userId.toString()) return;

    try {
      const response = await fetch(`/api/saved-profiles/check?profileId=${profileId}`);
      if (!response.ok) {
        throw new Error('Failed to check saved profile status');
      }
      const data = await response.json();
      setIsSaved(data.isSaved);
    } catch (error) {
      console.error('Error checking saved profile status:', error);
    }
  };

  const getProposalStatus = () => {
    if (!profile || !session?.user?.id) return null;

    const proposal = sentProposals.find(p => p.receiverId === profile.userId);
    return proposal?.status || null;
  };

  const canViewPhotos = () => {
    if (!profile) return false;
    const proposalStatus = getProposalStatus();
    return (
      session?.user?.role === 'ADMIN' ||
      proposalStatus === 'ACCEPTED' ||
      profile.userId === parseInt(session?.user?.id || '0')
    );
  };

  const canSendMessage = () => {
    const proposalStatus = getProposalStatus();
    return proposalStatus === 'ACCEPTED';
  };

  const handleSendProposal = async () => {
    if (!profile || !session?.user?.id) return;

    try {
      await sendProposal(parseInt(session.user.id), profile.userId, 'I am interested in your profile');
      toast.success('Proposal sent successfully!');
    } catch (error) {
      toast.error('Failed to send proposal');
    }
  };

  const getProposalButtonConfig = () => {
    const status = getProposalStatus();

    switch (status) {
      case 'PENDING':
        return {
          text: 'Sent',
          variant: 'secondary',
          disabled: true,
          icon: <FaPaperPlane className="me-2" />,
        };
      case 'ACCEPTED':
        return {
          text: 'Accepted',
          variant: 'success',
          disabled: true,
          icon: <FaCheck className="me-2" />,
        };
      case 'REJECTED':
        return {
          text: 'Rejected',
          variant: 'danger',
          disabled: true,
          icon: <FaTimes className="me-2" />,
        };
      default:
        return {
          text: 'Send Proposal',
          variant: 'primary',
          disabled: false,
          icon: <FaPaperPlane className="me-2" />,
        };
    }
  };

  const handleSaveProfile = async () => {
    if (!profile || isSaveLoading || !session?.user?.id) return;

    setIsSaveLoading(true);
    try {
      const method = isSaved ? 'DELETE' : 'POST';
      const response = await fetch('/api/saved-profiles', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile.id,
          userId: parseInt(session.user.id),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update saved profile');
      }

      setIsSaved(!isSaved);
      toast.success(isSaved ? 'Profile removed from saved!' : 'Profile saved!');
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSaveLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormState(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/profiles/${profile.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formState,
          hobbies: formState.hobbies || null, // Ensure hobbies is a string or null
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update profile');
      }

      const updatedProfile = await response.json();
      setProfile(updatedProfile.profile);
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (err: any) {
      setError(err.message);
      toast.error('Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateAge = (birthday: string | null) => {
    if (!birthday) return 'Unknown';
    return new Date().getFullYear() - new Date(birthday).getFullYear();
  };

  const request = session?.user?.id && profile ? getRequestStatus(session.user.id, profile.userId.toString()) : null;

  const buttonText = () => {
    if (!request) return 'Request Social Media';
    switch (request.status) {
      case 'PENDING':
        return 'Pending Social Media';
      case 'ACCEPTED':
        return 'View Social Media';
      case 'REJECTED':
        return 'Social Media Request Rejected';
      default:
        return 'Request Social Media';
    }
  };

  const handleSocialMediaClick = async () => {
    if (!profile || !session?.user?.id) return;
    if (!request) {
      try {
        await sendRequest(session.user.id, profile.userId.toString());
        toast.success('Social media request sent!');
      } catch (error) {
        toast.error('Failed to send social media request');
      }
    } else if (request.status === 'ACCEPTED') {
      const socialMediaLinks = {
        facebook: profile.facebookUrl,
        instagram: profile.instagramUrl,
        twitter: profile.twitterUrl,
        linkedin: profile.linkedinUrl,
      };
      const links = Object.entries(socialMediaLinks)
        .filter(([_, url]) => url)
        .map(([platform, url]) => `${platform}: ${url}`)
        .join('\n');
      alert(`Social Media Links:\n${links || 'No social media links available'}`);
    }
  };

  if (isLoading) {
    return (
      <Container className="py-4 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2">Loading profile...</p>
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

  if (!profile) {
    return (
      <Container className="py-4">
        <Alert variant="warning">Profile not found</Alert>
        <BackButton />
      </Container>
    );
  }

  const mainPhoto = profile.photos?.find(p => p.isMain)?.url || '/default-profile.jpg';
  const age = calculateAge(profile.birthday);
  const proposalButtonConfig = getProposalButtonConfig();

  return (
    <Container className="py-4">
      <div className="mb-4">
        <BackButton />
      </div>

      <Row>
        <Col lg={8}>
          <Card className="mb-4 shadow-sm">
            <Card.Body>
              <Row>
                <Col md={4} className="text-center mb-3 mb-md-0">
                  <div className="position-relative" style={{ height: '300px' }}>
                    <Image
                      src={canViewPhotos() ? mainPhoto : '/default-profile.jpg'}
                      alt={`${profile.user?.firstName}'s profile`}
                      fill
                      className="rounded object-cover"
                      style={{ border: '1px solid #dee2e6' }}
                    />
                    {!canViewPhotos() && (
                      <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-light bg-opacity-75">
                        <div className="text-center p-3">
                          <FaLock className="fs-1 mb-2" />
                          <p className="mb-0">Photos are only visible to approved matches</p>
                        </div>
                      </div>
                    )}
                    {profile.maritalStatus && (
                      <Badge bg="primary" className="position-absolute top-0 end-0 m-2">
                        {profile.maritalStatus}
                      </Badge>
                    )}
                  </div>
                </Col>
                <Col md={8}>
                  <div className="d-flex justify-content-between align-items-start">
                    <h2 className="mb-3">
                      {profile.user?.firstName} {profile.user?.lastName}, {age}
                    </h2>
                    {!isEditing && session?.user?.id === profile.userId.toString() && (
                      <Button variant="outline-primary" size="sm" onClick={() => setIsEditing(true)}>
                        <FaEdit className="me-1" /> Edit
                      </Button>
                    )}
                  </div>

                  <div className="d-flex flex-wrap gap-2 mb-3">
                    {profile.religion && <Badge bg="primary">{profile.religion}</Badge>}
                    {profile.caste && <Badge bg="secondary">{profile.caste}</Badge>}
                    {profile.occupation && <Badge bg="success">{profile.occupation}</Badge>}
                  </div>

                  <Row>
                    <Col md={6}>
                      <ul className="list-unstyled">
                        <ProfileDetailItem
                          icon={<FaVenusMars />}
                          label="Gender"
                          value={profile.sex}
                          editing={isEditing}
                          name="sex"
                          onChange={handleChange}
                          as="select"
                          options={['Male', 'Female', 'Other']}
                        />
                        <ProfileDetailItem
                          icon={<MdHeight />}
                          label="Height"
                          value={profile.height ? `${profile.height} cm` : null}
                          editing={isEditing}
                          name="height"
                          onChange={handleChange}
                          type="number"
                        />
                        <ProfileDetailItem
                          icon={<FaBirthdayCake />}
                          label="Age"
                          value={age.toString()}
                          editing={false}
                        />
                        <ProfileDetailItem
                          icon={<FaUserGraduate />}
                          label="Education"
                          value={profile.education}
                          editing={isEditing}
                          name="education"
                          onChange={handleChange}
                        />
                      </ul>
                    </Col>
                    <Col md={6}>
                      <ul className="list-unstyled">
                        <ProfileDetailItem
                          icon={<FaMapMarkerAlt />}
                          label="Location"
                          value={profile.district}
                          editing={isEditing}
                          name="district"
                          onChange={handleChange}
                        />
                        <ProfileDetailItem
                          icon={<FaBriefcase />}
                          label="Occupation"
                          value={profile.occupation}
                          editing={isEditing}
                          name="occupation"
                          onChange={handleChange}
                        />
                        <ProfileDetailItem
                          icon={<FaLanguage />}
                          label="Mother Tongue"
                          value={profile.motherTongue}
                          editing={isEditing}
                          name="motherTongue"
                          onChange={handleChange}
                        />
                        <ProfileDetailItem
                          icon={<FaUserTie />}
                          label="Income"
                          value={profile.annualIncome}
                          editing={isEditing}
                          name="annualIncome"
                          onChange={handleChange}
                        />
                      </ul>
                    </Col>
                  </Row>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          <Card className="mb-4 shadow-sm">
            <Card.Header className="bg-light">
              <h3 className="h5 mb-0">About {profile.user?.firstName}</h3>
            </Card.Header>
            <Card.Body>
              {isEditing ? (
                <Form.Control
                  as="textarea"
                  rows={5}
                  name="aboutMe"
                  value={formState.aboutMe || ''}
                  onChange={handleChange}
                />
              ) : (
                <p>{profile.aboutMe || 'No information provided'}</p>
              )}

              <h4 className="h6 mt-4">Hobbies & Interests</h4>
              {isEditing ? (
                <Form.Control
                  name="hobbies"
                  value={formState.hobbies || ''}
                  onChange={handleChange}
                  placeholder="Reading, Traveling, Sports"
                />
              ) : (
                <div className="d-flex flex-wrap gap-2">
                  {profile.hobbies ? (
                    profile.hobbies.split(',').map((hobby, index) => (
                      <Badge key={index} bg="light" text="dark" className="border">
                        {hobby.trim()}
                      </Badge>
                    ))
                  ) : (
                    <span>No hobbies listed</span>
                  )}
                </div>
              )}
            </Card.Body>
          </Card>

          <Card className="mb-4 shadow-sm">
            <Card.Header className="bg-light">
              <h3 className="h5 mb-0">Family Details</h3>
            </Card.Header>
            <Card.Body>
              {isEditing ? (
                <Form.Control
                  as="textarea"
                  rows={3}
                  name="familyDetails"
                  value={formState.familyDetails || ''}
                  onChange={handleChange}
                />
              ) : (
                <p>{profile.familyDetails || 'No family details provided'}</p>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="mb-4 shadow-sm">
            <Card.Header className="bg-light">
              <h3 className="h5 mb-0">Actions</h3>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                {session?.user?.id !== profile.userId.toString() && (
                  <>
                    <Button
                      variant={isSaved ? 'success' : 'outline-primary'}
                      onClick={handleSaveProfile}
                      disabled={isSaveLoading}
                    >
                      <FaBookmark className="me-2" />
                      {isSaveLoading ? 'Processing...' : isSaved ? 'Profile Saved' : 'Save Profile'}
                    </Button>

                    <Button variant="outline-primary" onClick={() => setShowContactModal(true)}>
                      <FaPhone className="me-2" /> Contact
                    </Button>

                    <Button
                      variant={canSendMessage() ? 'outline-success' : 'outline-secondary'}
                      disabled={!canSendMessage()}
                      onClick={() => canSendMessage() && setShowMessageModal(true)}
                    >
                      <FaEnvelope className="me-2" />
                      {canSendMessage() ? 'Send Message' : 'Send Message (Match Required)'}
                    </Button>

                    <Button
                      variant={proposalButtonConfig.variant}
                      disabled={proposalButtonConfig.disabled || proposalLoading}
                      onClick={handleSendProposal}
                    >
                      {proposalButtonConfig.icon}
                      {proposalLoading ? 'Sending...' : proposalButtonConfig.text}
                    </Button>

                    <Button
                      variant={request?.status === 'ACCEPTED' ? 'success' : 'primary'}
                      onClick={handleSocialMediaClick}
                      disabled={request?.status === 'PENDING' || request?.status === 'REJECTED'}
                    >
                      {buttonText()}
                    </Button>
                  </>
                )}
              </div>
            </Card.Body>
          </Card>

          <Card className="mb-4 shadow-sm">
            <Card.Header className="bg-light">
              <h3 className="h5 mb-0">Partner Preferences</h3>
            </Card.Header>
            <Card.Body>
              {profile.preferences ? (
                <ul className="list-unstyled">
                  <li className="mb-2">
                    <FaVenusMars className="me-2 text-muted" />
                    <strong>Age:</strong> {profile.preferences.ageMin} - {profile.preferences.ageMax} years
                  </li>
                  <li className="mb-2">
                    <MdHeight className="me-2 text-muted" />
                    <strong>Height:</strong> {profile.preferences.heightMin} - {profile.preferences.heightMax} cm
                  </li>
                  <li className="mb-2">
                    <FaHome className="me-2 text-muted" />
                    <strong>Religion:</strong> {profile.preferences.religion || 'No preference'}
                  </li>
                  <li className="mb-2">
                    <GiFamilyHouse className="me-2 text-muted" />
                    <strong>Caste:</strong> {profile.preferences.caste || 'No preference'}
                  </li>
                  <li className="mb-2">
                    <FaUserGraduate className="me-2 text-muted" />
                    <strong>Education:</strong> {profile.preferences.education || 'No preference'}
                  </li>
                  <li className="mb-2">
                    <FaMapMarkerAlt className="me-2 text-muted" />
                    <strong>Locations:</strong> {profile.preferences.locations || 'No preference'}
                  </li>
                </ul>
              ) : (
                <p>No preferences specified</p>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {isEditing && (
        <div className="mt-4 d-flex justify-content-end gap-2">
          <Button variant="outline-secondary" onClick={() => setIsEditing(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      )}

      <ContactModal show={showContactModal} onHide={() => setShowContactModal(false)} email={profile.user?.email || ''} />

      <MessageModal
        show={showMessageModal}
        onHide={() => setShowMessageModal(false)}
        receiverName={`${profile.user?.firstName} ${profile.user?.lastName}`}
        receiverId={profile.userId}
      />
    </Container>
  );
}

function ProfileDetailItem({
  icon,
  label,
  value,
  editing = false,
  name,
  onChange,
  type = 'text',
  as,
  options,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null;
  editing?: boolean;
  name?: string;
  onChange?: (e: any) => void;
  type?: string;
  as?: string;
  options?: string[];
}) {
  if (!value && !editing) return null;

  return (
    <li className="mb-2 d-flex align-items-start">
      <span className="me-2 text-muted" style={{ paddingTop: '2px' }}>
        {icon}
      </span>
      <div className="flex-grow-1">
        <strong>{label}:</strong>{' '}
        {editing ? (
          as === 'select' ? (
            <Form.Select name={name} value={value || ''} onChange={onChange} className="mt-1">
              <option value="">Select {label}</option>
              {options?.map(opt => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Form.Select>
          ) : (
            <Form.Control type={type} name={name} value={value || ''} onChange={onChange} className="mt-1" />
          )
        ) : (
          <span>{value || 'Not specified'}</span>
        )}
      </div>
    </li>
  );
}

function ContactModal({ show, onHide, email }: { show: boolean; onHide: () => void; email: string }) {
  return (
    <Modal show={show} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>Contact Information</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>To protect privacy, contact details are only shared with mutual matches.</p>
        {email && (
          <Alert variant="info">
            <p className="mb-1">
              <strong>Email:</strong> {email}
            </p>
          </Alert>
        )}
        <p>To view complete contact details, please send an interest request.</p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
        <Button variant="primary">Send Interest Request</Button>
      </Modal.Footer>
    </Modal>
  );
}

function MessageModal({
  show,
  onHide,
  receiverName,
  receiverId,
}: {
  show: boolean;
  onHide: () => void;
  receiverName: string;
  receiverId: number;
}) {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    setIsSending(true);
    try {
      const response = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId,
          message: message.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      toast.success('Message sent successfully!');
      setMessage('');
      onHide();
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>Send Message to {receiverName}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form.Group>
          <Form.Label>Your Message</Form.Label>
          <Form.Control
            as="textarea"
            rows={4}
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="Type your message here..."
            maxLength={500}
          />
          <Form.Text className="text-muted">{message.length}/500 characters</Form.Text>
        </Form.Group>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSendMessage} disabled={!message.trim() || isSending}>
          {isSending ? 'Sending...' : 'Send Message'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
















// 'use client';

// import { useState, useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { useSession } from 'next-auth/react';
// import { 
//   FaHeart, 
//   FaPhone, 
//   FaEnvelope, 
//   FaMapMarkerAlt, 
//   FaUserGraduate, 
//   FaBriefcase, 
//   FaLanguage, 
//   FaVenusMars,
//   FaBirthdayCake,
//   FaUserTie,
//   FaHome,
//   FaEdit,
//   FaLock,
//   FaPaperPlane,
//   FaCheck,
//   FaTimes,
//   FaBookmark
// } from 'react-icons/fa';
// import { GiFamilyHouse } from 'react-icons/gi';
// import { MdHeight } from 'react-icons/md';
// import { Form, Button, Container, Alert, Card, Row, Col, Badge, Modal, Spinner } from 'react-bootstrap';
// import BackButton from '@/components/ui/BackButton';
// import { toast } from 'react-hot-toast';
// import Image from 'next/image';
// import useProposalStore from '@/store/proposalStore';
// import useSocialMediaStore from '@/lib/stores/useSocialMediaStore';

// interface Profile {
//   id: number;
//   userId: number;
//   sex: string | null;
//   birthday: string | null;
//   district: string | null;
//   familyDetails: string | null;
//   hobbies: string[] | null;
//   expectations: string | null;
//   education: string | null;
//   occupation: string | null;
//   religion: string | null;
//   caste: string | null;
//   height: number | null;
//   maritalStatus: string | null;
//   motherTongue: string | null;
//   annualIncome: string | null;
//   aboutMe: string | null;
//   facebookUrl: string | null; // Added
//   instagramUrl: string | null; // Added
//   twitterUrl: string | null; // Added
//   linkedinUrl: string | null; // Added
//   photos: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
//   preferences?: {
//     ageRangeMin: number;
//     ageRangeMax: number;
//     heightRangeMin: number;
//     heightRangeMax: number;
//     preferredReligion: string;
//     preferredCaste: string;
//   } | null;
//   user?: {
//     id: number;
//     firstName: string | null;
//     lastName: string | null;
//     email: string | null;
//     isVerified: boolean | null;
//     role: 'ADMIN' | 'USER';
//   };
// }

// export default function ProfilePage({ params }: { params: { id: string } }) {
//   const router = useRouter();
//   const { data: session } = useSession();
//   const [profile, setProfile] = useState<Profile | null>(null);
//   const [formState, setFormState] = useState<Partial<Profile>>({});
//   const [isEditing, setIsEditing] = useState(false);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [showContactModal, setShowContactModal] = useState(false);
//   const [isSaved, setIsSaved] = useState(false);
//   const [isSaveLoading, setIsSaveLoading] = useState(false);
//   const [showMessageModal, setShowMessageModal] = useState(false);

//   // Zustand stores
//   const { 
//     sentProposals, 
//     sendProposal, 
//     fetchUserProposals, 
//     isLoading: proposalLoading 
//   } = useProposalStore();

//   const { sendRequest, getRequestStatus } = useSocialMediaStore();

//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         setIsLoading(true);
        
//         // Fetch profile data
//         const profileResponse = await fetch(`/api/profiles/${params.id}`);
//         if (!profileResponse.ok) {
//           throw new Error(profileResponse.status === 404 
//             ? 'Profile not found' 
//             : 'Failed to fetch profile');
//         }
//         const profileData = await profileResponse.json();
        
//         if (!profileData.profile) {
//           throw new Error('Invalid profile data');
//         }

//         setProfile(profileData.profile);
//         setFormState(profileData.profile);
        
//         // Check if profile is saved
//         await checkIfProfileSaved(profileData.profile.id);
        
//         // Fetch user proposals if logged in
//         if (session?.user?.id) {
//           await fetchUserProposals(parseInt(session.user.id));
//         }
//       } catch (err: any) {
//         setError(err.message);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     fetchData();
//   }, [params.id, session?.user?.id, fetchUserProposals]);

//   const checkIfProfileSaved = async (profileId: number) => {
//     if (!session?.user?.id || session.user.id === profile?.userId.toString()) return;

//     try {
//       const response = await fetch(`/api/saved-profiles/check?profileId=${profileId}`);
//       if (!response.ok) {
//         throw new Error('Failed to check saved profile status');
//       }
//       const data = await response.json();
//       setIsSaved(data.isSaved);
//     } catch (error) {
//       console.error('Error checking saved profile status:', error);
//     }
//   };

//   // Get proposal status for current profile
//   const getProposalStatus = () => {
//     if (!profile || !session?.user?.id) return null;
    
//     const proposal = sentProposals.find(
//       p => p.receiverId === profile.userId
//     );
    
//     return proposal?.status || null;
//   };

//   const canViewPhotos = () => {
//     if (!profile) return false;
//     const proposalStatus = getProposalStatus();
//     return (
//       session?.user?.role === 'ADMIN' || 
//       proposalStatus === 'ACCEPTED' || 
//       profile.userId === parseInt(session?.user?.id || '0')
//     );
//   };

//   const canSendMessage = () => {
//     const proposalStatus = getProposalStatus();
//     return proposalStatus === 'ACCEPTED';
//   };

//   const handleSendProposal = async () => {
//     if (!profile || !session?.user?.id) return;
    
//     try {
//       await sendProposal(
//         parseInt(session.user.id), 
//         profile.userId, 
//         'I am interested in your profile'
//       );
//       toast.success('Proposal sent successfully!');
//     } catch (error) {
//       toast.error('Failed to send proposal');
//     }
//   };

//   const getProposalButtonConfig = () => {
//     const status = getProposalStatus();
    
//     switch (status) {
//       case 'PENDING':
//         return {
//           text: 'Sent',
//           variant: 'secondary',
//           disabled: true,
//           icon: <FaPaperPlane className="me-2" />
//         };
//       case 'ACCEPTED':
//         return {
//           text: 'Accepted',
//           variant: 'success',
//           disabled: true,
//           icon: <FaCheck className="me-2" />
//         };
//       case 'REJECTED':
//         return {
//           text: 'Rejected',
//           variant: 'danger',
//           disabled: true,
//           icon: <FaTimes className="me-2" />
//         };
//       default:
//         return {
//           text: 'Send Proposal',
//           variant: 'primary',
//           disabled: false,
//           icon: <FaPaperPlane className="me-2" />
//         };
//     }
//   };

//   const handleSaveProfile = async () => {
//     if (!profile || isSaveLoading || !session?.user?.id) return;

//     setIsSaveLoading(true);
//     try {
//       const method = isSaved ? 'DELETE' : 'POST';
//       const response = await fetch('/api/saved-profiles', {
//         method,
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ 
//           profileId: profile.id,
//           userId: parseInt(session.user.id)
//         }),
//       });

//       if (!response.ok) {
//         throw new Error('Failed to update saved profile');
//       }

//       setIsSaved(!isSaved);
//       toast.success(
//         isSaved 
//           ? 'Profile removed from saved!' 
//           : 'Profile saved!'
//       );
//     } catch (error: any) {
//       toast.error(error.message);
//     } finally {
//       setIsSaveLoading(false);
//     }
//   };

//   const handleChange = (
//     e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
//   ) => {
//     const { name, value } = e.target;
//     setFormState(prev => ({
//       ...prev,
//       [name]: name === 'hobbies' ? value.split(',').map(h => h.trim()) : value
//     }));
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!profile) return;

//     setIsLoading(true);
//     try {
//       const response = await fetch(`/api/profiles/${profile.id}`, {
//         method: 'PUT',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(formState),
//       });

//       if (!response.ok) {
//         throw new Error('Failed to update profile');
//       }

//       const updatedProfile = await response.json();
//       setProfile(updatedProfile.profile);
//       setIsEditing(false);
//       toast.success('Profile updated successfully');
//     } catch (err: any) {
//       setError(err.message);
//       toast.error('Failed to update profile');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const calculateAge = (birthday: string | null) => {
//     if (!birthday) return 'Unknown';
//     return new Date().getFullYear() - new Date(birthday).getFullYear();
//   };

//   // Social media request logic
//   const request = session?.user?.id && profile ? getRequestStatus(session.user.id, profile.userId.toString()) : null;

//   const buttonText = () => {
//     if (!request) return 'Request Social Media';
//     switch (request.status) {
//       case 'PENDING':
//         return 'Pending Social Media';
//       case 'ACCEPTED':
//         return 'View Social Media';
//       case 'REJECTED':
//         return 'Social Media Request Rejected';
//       default:
//         return 'Request Social Media';
//     }
//   };

//   const handleSocialMediaClick = async () => {
//     if (!profile || !session?.user?.id) return;
//     if (!request) {
//       try {
//         await sendRequest(session.user.id, profile.userId.toString());
//         toast.success('Social media request sent!');
//       } catch (error) {
//         toast.error('Failed to send social media request');
//       }
//     } else if (request.status === 'ACCEPTED') {
//       const socialMediaLinks = {
//         facebook: profile.facebookUrl,
//         instagram: profile.instagramUrl,
//         twitter: profile.twitterUrl,
//         linkedin: profile.linkedinUrl,
//       };
//       const links = Object.entries(socialMediaLinks)
//         .filter(([_, url]) => url)
//         .map(([platform, url]) => `${platform}: ${url}`)
//         .join('\n');
//       alert(`Social Media Links:\n${links || 'No social media links available'}`);
//     }
//   };

//   if (isLoading) {
//     return (
//       <Container className="py-4 text-center">
//         <Spinner animation="border" variant="primary" />
//         <p className="mt-2">Loading profile...</p>
//       </Container>
//     );
//   }

//   if (error) {
//     return (
//       <Container className="py-4">
//         <Alert variant="danger">{error}</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   if (!profile) {
//     return (
//       <Container className="py-4">
//         <Alert variant="warning">Profile not found</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   const mainPhoto = profile.photos?.find(p => p.isMain)?.url || '/default-profile.jpg';
//   const age = calculateAge(profile.birthday);
//   const proposalButtonConfig = getProposalButtonConfig();

//   return (
//     <Container className="py-4">
//       <div className="mb-4">
//         <BackButton />
//       </div>

//       <Row>
//         <Col lg={8}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Body>
//               <Row>
//                 <Col md={4} className="text-center mb-3 mb-md-0">
//                   <div className="position-relative" style={{ height: '300px' }}>
//                     <Image
//                       src={canViewPhotos() ? mainPhoto : '/default-profile.jpg'}
//                       alt={`${profile.user?.firstName}'s profile`}
//                       fill
//                       className="rounded object-cover"
//                       style={{ border: '1px solid #dee2e6' }}
//                     />
//                     {!canViewPhotos() && (
//                       <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-light bg-opacity-75">
//                         <div className="text-center p-3">
//                           <FaLock className="fs-1 mb-2" />
//                           <p className="mb-0">Photos are only visible to approved matches</p>
//                         </div>
//                       </div>
//                     )}
//                     {profile.maritalStatus && (
//                       <Badge bg="primary" className="position-absolute top-0 end-0 m-2">
//                         {profile.maritalStatus}
//                       </Badge>
//                     )}
//                   </div>
//                 </Col>
//                 <Col md={8}>
//                   <div className="d-flex justify-content-between align-items-start">
//                     <h2 className="mb-3">
//                       {profile.user?.firstName} {profile.user?.lastName}, {age}
//                     </h2>
//                     {!isEditing && session?.user?.id === profile.userId.toString() && (
//                       <Button 
//                         variant="outline-primary" 
//                         size="sm"
//                         onClick={() => setIsEditing(true)}
//                       >
//                         <FaEdit className="me-1" /> Edit
//                       </Button>
//                     )}
//                   </div>
                  
//                   <div className="d-flex flex-wrap gap-2 mb-3">
//                     {profile.religion && <Badge bg="primary">{profile.religion}</Badge>}
//                     {profile.caste && <Badge bg="secondary">{profile.caste}</Badge>}
//                     {profile.occupation && <Badge bg="success">{profile.occupation}</Badge>}
//                   </div>
                  
//                   <Row>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaVenusMars />}
//                           label="Gender"
//                           value={profile.sex}
//                           editing={isEditing}
//                           name="sex"
//                           onChange={handleChange}
//                           as="select"
//                           options={['Male', 'Female', 'Other']}
//                         />
//                         <ProfileDetailItem
//                           icon={<MdHeight />}
//                           label="Height"
//                           value={profile.height ? `${profile.height} cm` : null}
//                           editing={isEditing}
//                           name="height"
//                           onChange={handleChange}
//                           type="number"
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBirthdayCake />}
//                           label="Age"
//                           value={age.toString()}
//                           editing={false}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserGraduate />}
//                           label="Education"
//                           value={profile.education}
//                           editing={isEditing}
//                           name="education"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaMapMarkerAlt />}
//                           label="Location"
//                           value={profile.district}
//                           editing={isEditing}
//                           name="district"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBriefcase />}
//                           label="Occupation"
//                           value={profile.occupation}
//                           editing={isEditing}
//                           name="occupation"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaLanguage />}
//                           label="Mother Tongue"
//                           value={profile.motherTongue}
//                           editing={isEditing}
//                           name="motherTongue"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserTie />}
//                           label="Income"
//                           value={profile.annualIncome}
//                           editing={isEditing}
//                           name="annualIncome"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                   </Row>
//                 </Col>
//               </Row>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">About {profile.user?.firstName}</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={5}
//                   name="aboutMe"
//                   value={formState.aboutMe || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.aboutMe || 'No information provided'}</p>
//               )}
              
//               <h4 className="h6 mt-4">Hobbies & Interests</h4>
//               {isEditing ? (
//                 <Form.Control
//                   name="hobbies"
//                   value={formState.hobbies?.join(', ') || ''}
//                   onChange={handleChange}
//                   placeholder="Reading, Traveling, Sports"
//                 />
//               ) : (
//                 <div className="d-flex flex-wrap gap-2">
//                   {profile.hobbies?.length ? (
//                     profile.hobbies.map((hobby, index) => (
//                       <Badge key={index} bg="light" text="dark" className="border">
//                         {hobby}
//                       </Badge>
//                     ))
//                   ) : (
//                     <span>No hobbies listed</span>
//                   )}
//                 </div>
//               )}
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Family Details</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={3}
//                   name="familyDetails"
//                   value={formState.familyDetails || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.familyDetails || 'No family details provided'}</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>

//         <Col lg={4}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Actions</h3>
//             </Card.Header>
//             <Card.Body>
//               <div className="d-grid gap-2">
//                 {session?.user?.id !== profile.userId.toString() && (
//                   <>
//                     <Button 
//                       variant={isSaved ? "success" : "outline-primary"}
//                       onClick={handleSaveProfile}
//                       disabled={isSaveLoading}
//                     >
//                       <FaBookmark className="me-2" /> 
//                       {isSaveLoading ? 'Processing...' : 
//                       isSaved ? 'Profile Saved' : 'Save Profile'}
//                     </Button>
                    
//                     <Button 
//                       variant="outline-primary"
//                       onClick={() => setShowContactModal(true)}
//                     >
//                       <FaPhone className="me-2" /> Contact
//                     </Button>
                    
//                     <Button 
//                       variant={canSendMessage() ? "outline-success" : "outline-secondary"}
//                       disabled={!canSendMessage()}
//                       onClick={() => canSendMessage() && setShowMessageModal(true)}
//                     >
//                       <FaEnvelope className="me-2" /> 
//                       {canSendMessage() ? 'Send Message' : 'Send Message (Match Required)'}
//                     </Button>
                    
//                     <Button 
//                       variant={proposalButtonConfig.variant}
//                       disabled={proposalButtonConfig.disabled || proposalLoading}
//                       onClick={handleSendProposal}
//                     >
//                       {proposalButtonConfig.icon}
//                       {proposalLoading ? 'Sending...' : proposalButtonConfig.text}
//                     </Button>
                    
//                     <Button 
//                       variant={request?.status === 'ACCEPTED' ? 'success' : 'primary'}
//                       onClick={handleSocialMediaClick}
//                       disabled={request?.status === 'PENDING' || request?.status === 'REJECTED'}
//                     >
//                       {buttonText()}
//                     </Button>
//                   </>
//                 )}
//               </div>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Partner Preferences</h3>
//             </Card.Header>
//             <Card.Body>
//               {profile.preferences ? (
//                 <ul className="list-unstyled">
//                   <li className="mb-2">
//                     <FaVenusMars className="me-2 text-muted" />
//                     <strong>Age:</strong> {profile.preferences.ageRangeMin} - {profile.preferences.ageRangeMax} years
//                   </li>
//                   <li className="mb-2">
//                     <MdHeight className="me-2 text-muted" />
//                     <strong>Height:</strong> {profile.preferences.heightRangeMin} - {profile.preferences.heightRangeMax} cm
//                   </li>
//                   <li className="mb-2">
//                     <FaHome className="me-2 text-muted" />
//                     <strong>Religion:</strong> {profile.preferences.preferredReligion || 'No preference'}
//                   </li>
//                   <li className="mb-2">
//                     <GiFamilyHouse className="me-2 text-muted" />
//                     <strong>Caste:</strong> {profile.preferences.preferredCaste || 'No preference'}
//                   </li>
//                 </ul>
//               ) : (
//                 <p>No preferences specified</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>
//       </Row>

//       {isEditing && (
//         <div className="mt-4 d-flex justify-content-end gap-2">
//           <Button 
//             variant="outline-secondary" 
//             onClick={() => setIsEditing(false)}
//           >
//             Cancel
//           </Button>
//           <Button 
//             variant="primary" 
//             onClick={handleSubmit}
//             disabled={isLoading}
//           >
//             {isLoading ? 'Saving...' : 'Save Changes'}
//           </Button>
//         </div>
//       )}

//       <ContactModal 
//         show={showContactModal} 
//         onHide={() => setShowContactModal(false)} 
//         email={profile.user?.email || ''}
//       />

//       <MessageModal
//         show={showMessageModal}
//         onHide={() => setShowMessageModal(false)}
//         receiverName={`${profile.user?.firstName} ${profile.user?.lastName}`}
//         receiverId={profile.userId}
//       />
//     </Container>
//   );
// }

// function ProfileDetailItem({
//   icon,
//   label,
//   value,
//   editing = false,
//   name,
//   onChange,
//   type = 'text',
//   as,
//   options
// }: {
//   icon: React.ReactNode;
//   label: string;
//   value: string | null;
//   editing?: boolean;
//   name?: string;
//   onChange?: (e: any) => void;
//   type?: string;
//   as?: string;
//   options?: string[];
// }) {
//   if (!value && !editing) return null;

//   return (
//     <li className="mb-2 d-flex align-items-start">
//       <span className="me-2 text-muted" style={{ paddingTop: '2px' }}>{icon}</span>
//       <div className="flex-grow-1">
//         <strong>{label}:</strong>{' '}
//         {editing ? (
//           as === 'select' ? (
//             <Form.Select
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             >
//               <option value="">Select {label}</option>
//               {options?.map(opt => (
//                 <option key={opt} value={opt}>{opt}</option>
//               ))}
//             </Form.Select>
//           ) : (
//             <Form.Control
//               type={type}
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             />
//           )
//         ) : (
//           <span>{value || 'Not specified'}</span>
//         )}
//       </div>
//     </li>
//   );
// }

// function ContactModal({
//   show,
//   onHide,
//   email
// }: {
//   show: boolean;
//   onHide: () => void;
//   email: string;
// }) {
//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Contact Information</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <p>To protect privacy, contact details are only shared with mutual matches.</p>
//         {email && (
//           <Alert variant="info">
//             <p className="mb-1"><strong>Email:</strong> {email}</p>
//           </Alert>
//         )}
//         <p>To view complete contact details, please send an interest request.</p>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Close
//         </Button>
//         <Button variant="primary">Send Interest Request</Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }

// function MessageModal({
//   show,
//   onHide,
//   receiverName,
//   receiverId
// }: {
//   show: boolean;
//   onHide: () => void;
//   receiverName: string;
//   receiverId: number;
// }) {
//   const [message, setMessage] = useState('');
//   const [isSending, setIsSending] = useState(false);

//   const handleSendMessage = async () => {
//     if (!message.trim()) return;
    
//     setIsSending(true);
//     try {
//       const response = await fetch('/api/messages/send', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           receiverId,
//           message: message.trim()
//         })
//       });

//       if (!response.ok) {
//         throw new Error('Failed to send message');
//       }

//       toast.success('Message sent successfully!');
//       setMessage('');
//       onHide();
//     } catch (error) {
//       toast.error('Failed to send message');
//     } finally {
//       setIsSending(false);
//     }
//   };

//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Send Message to {receiverName}</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <Form.Group>
//           <Form.Label>Your Message</Form.Label>
//           <Form.Control
//             as="textarea"
//             rows={4}
//             value={message}
//             onChange={(e) => setMessage(e.target.value)}
//             placeholder="Type your message here..."
//             maxLength={500}
//           />
//           <Form.Text className="text-muted">
//             {message.length}/500 characters
//           </Form.Text>
//         </Form.Group>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Cancel
//         </Button>
//         <Button 
//           variant="primary" 
//           onClick={handleSendMessage}
//           disabled={!message.trim() || isSending}
//         >
//           {isSending ? 'Sending...' : 'Send Message'}
//         </Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }






// 'use client'

// import { useState, useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { useSession } from 'next-auth/react';
// import { 
//   FaHeart, 
//   FaPhone, 
//   FaEnvelope, 
//   FaMapMarkerAlt, 
//   FaUserGraduate, 
//   FaBriefcase, 
//   FaLanguage, 
//   FaVenusMars,
//   FaBirthdayCake,
//   FaUserTie,
//   FaHome,
//   FaEdit,
//   FaLock,
//   FaPaperPlane,
//   FaCheck,
//   FaTimes,
//   FaBookmark
// } from 'react-icons/fa';
// import { GiFamilyHouse } from 'react-icons/gi';
// import { MdHeight } from 'react-icons/md';
// import { Form, Button, Container, Alert, Card, Row, Col, Badge, Modal, Spinner } from 'react-bootstrap';
// import BackButton from '@/components/ui/BackButton';
// import { toast } from 'react-hot-toast';
// import Image from 'next/image';
// import useProposalStore from '@/store/proposalStore';
// import useSocialMediaStore  from '@/lib/stores/useSocialMediaStore';

// interface Profile {
//   id: number;
//   userId: number;
//   sex: string | null;
//   birthday: string | null;
//   district: string | null;
//   familyDetails: string | null;
//   hobbies: string[] | null;
//   expectations: string | null;
//   education: string | null;
//   occupation: string | null;
//   religion: string | null;
//   caste: string | null;
//   height: number | null;
//   maritalStatus: string | null;
//   motherTongue: string | null;
//   annualIncome: string | null;
//   aboutMe: string | null;
//   photos: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
//   preferences?: {
//     ageRangeMin: number;
//     ageRangeMax: number;
//     heightRangeMin: number;
//     heightRangeMax: number;
//     preferredReligion: string;
//     preferredCaste: string;
//   } | null;
//   user?: {
//     id: number;
//     firstName: string | null;
//     lastName: string | null;
//     email: string | null;
//     isVerified: boolean | null;
//     role: 'ADMIN' | 'USER';
//   };
// }

// export default function ProfilePage({ params }: { params: { id: string } }) {
//   const router = useRouter();
//   const { data: session } = useSession();
//   const [profile, setProfile] = useState<Profile | null>(null);
//   const [formState, setFormState] = useState<Partial<Profile>>({});
//   const [isEditing, setIsEditing] = useState(false);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [showContactModal, setShowContactModal] = useState(false);
//   const [isSaved, setIsSaved] = useState(false);
//   const [isSaveLoading, setIsSaveLoading] = useState(false);
//   const [showMessageModal, setShowMessageModal] = useState(false);

//   // Zustand stores
//   const { 
//     sentProposals, 
//     sendProposal, 
//     fetchUserProposals, 
//     isLoading: proposalLoading 
//   } = useProposalStore();

//   const { sendRequest, getRequestStatus } = useSocialMediaStore();

//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         setIsLoading(true);
        
//         // Fetch profile data
//         const profileResponse = await fetch(`/api/profiles/${params.id}`);
//         if (!profileResponse.ok) {
//           throw new Error(profileResponse.status === 404 
//             ? 'Profile not found' 
//             : 'Failed to fetch profile');
//         }
//         const profileData = await profileResponse.json();
        
//         if (!profileData.profile) {
//           throw new Error('Invalid profile data');
//         }

//         setProfile(profileData.profile);
//         setFormState(profileData.profile);
        
//         // Check if profile is saved
//         await checkIfProfileSaved(profileData.profile.id);
        
//         // Fetch user proposals if logged in
//         if (session?.user?.id) {
//           await fetchUserProposals(parseInt(session.user.id));
//         }
//       } catch (err: any) {
//         setError(err.message);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     fetchData();
//   }, [params.id, session?.user?.id, fetchUserProposals]);

//   const checkIfProfileSaved = async (profileId: number) => {
//     if (!session?.user?.id || session.user.id === profile?.userId.toString()) return;

//     try {
//       const response = await fetch(`/api/saved-profiles/check?profileId=${profileId}`);
//       if (response.ok) {
//         const data = await response.json();
//         setIsSaved(data.isSaved);
//       }
//     } catch (error) {
//       console.error('Error checking saved profile status:', error);
//     }
//   };

//   // Get proposal status for current profile
//   const getProposalStatus = () => {
//     if (!profile || !session?.user?.id) return null;
    
//     const proposal = sentProposals.find(
//       p => p.receiverId === profile.userId
//     );
    
//     return proposal?.status || null;
//   };

//   const canViewPhotos = () => {
//     if (!profile) return false;
//     const proposalStatus = getProposalStatus();
//     return (
//       session?.user?.role === 'ADMIN' || 
//       proposalStatus === 'ACCEPTED' || 
//       profile.userId === parseInt(session?.user?.id || '0')
//     );
//   };

//   const canSendMessage = () => {
//     const proposalStatus = getProposalStatus();
//     return proposalStatus === 'ACCEPTED';
//   };

//   const handleSendProposal = async () => {
//     if (!profile || !session?.user?.id) return;
    
//     try {
//       await sendProposal(
//         parseInt(session.user.id), 
//         profile.userId, 
//         'I am interested in your profile'
//       );
//       toast.success('Proposal sent successfully!');
//     } catch (error) {
//       toast.error('Failed to send proposal');
//     }
//   };

//   const getProposalButtonConfig = () => {
//     const status = getProposalStatus();
    
//     switch (status) {
//       case 'PENDING':
//         return {
//           text: 'Sent',
//           variant: 'secondary',
//           disabled: true,
//           icon: <FaPaperPlane className="me-2" />
//         };
//       case 'ACCEPTED':
//         return {
//           text: 'Accepted',
//           variant: 'success',
//           disabled: true,
//           icon: <FaCheck className="me-2" />
//         };
//       case 'REJECTED':
//         return {
//           text: 'Rejected',
//           variant: 'danger',
//           disabled: true,
//           icon: <FaTimes className="me-2" />
//         };
//       default:
//         return {
//           text: 'Send Proposal',
//           variant: 'primary',
//           disabled: false,
//           icon: <FaPaperPlane className="me-2" />
//         };
//     }
//   };

//   const handleSaveProfile = async () => {
//     if (!profile || isSaveLoading || !session?.user?.id) return;

//     setIsSaveLoading(true);
//     try {
//       const method = isSaved ? 'DELETE' : 'POST';
//       const response = await fetch('/api/saved-profiles', {
//         method,
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ 
//           profileId: profile.id,
//           userId: parseInt(session.user.id)
//         }),
//       });

//       if (response.ok) {
//         setIsSaved(!isSaved);
//         toast.success(
//           isSaved 
//             ? 'Profile removed from saved!' 
//             : 'Profile saved!'
//         );
//       } else {
//         throw new Error('Failed to update saved profile');
//       }
//     } catch (error: any) {
//       toast.error(error.message);
//     } finally {
//       setIsSaveLoading(false);
//     }
//   };

//   const handleChange = (
//     e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
//   ) => {
//     const { name, value } = e.target;
//     setFormState(prev => ({
//       ...prev,
//       [name]: name === 'hobbies' ? value.split(',').map(h => h.trim()) : value
//     }));
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!profile) return;

//     setIsLoading(true);
//     try {
//       const response = await fetch(`/api/profiles/${profile.id}`, {
//         method: 'PUT',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(formState),
//       });

//       if (!response.ok) {
//         throw new Error('Failed to update profile');
//       }

//       const updatedProfile = await response.json();
//       setProfile(updatedProfile.profile);
//       setIsEditing(false);
//       toast.success('Profile updated successfully');
//     } catch (err: any) {
//       setError(err.message);
//       toast.error('Failed to update profile');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const calculateAge = (birthday: string | null) => {
//     if (!birthday) return 'Unknown';
//     return new Date().getFullYear() - new Date(birthday).getFullYear();
//   };

//   // Social media request logic
//   const request = session?.user?.id && profile ? getRequestStatus(session.user.id, profile.userId.toString()) : null;

//   const buttonText = () => {
//     if (!request) return 'Request Social Media';
//     switch (request.status) {
//       case 'pending':
//         return 'Pending Social Media';
//       case 'accepted':
//         return 'View Social Media';
//       case 'rejected':
//         return 'Social Media Request Rejected';
//       default:
//         return 'Request Social Media';
//     }
//   };

//   const handleSocialMediaClick = () => {
//     if (!profile || !session?.user?.id) return;
//     if (!request) {
//       sendRequest(session.user.id, profile.userId.toString());
//       toast.success('Social media request sent!');
//     } else if (request.status === 'accepted') {
//       const links = Object.entries(request.socialMediaLinks || {})
//         .map(([platform, url]) => `${platform}: ${url}`)
//         .join('\n');
//       alert(`Social Media Links:\n${links}`);
//     }
//   };

//   if (isLoading) {
//     return (
//       <Container className="py-4 text-center">
//         <Spinner animation="border" variant="primary" />
//         <p className="mt-2">Loading profile...</p>
//       </Container>
//     );
//   }

//   if (error) {
//     return (
//       <Container className="py-4">
//         <Alert variant="danger">{error}</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   if (!profile) {
//     return (
//       <Container className="py-4">
//         <Alert variant="warning">Profile not found</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   const mainPhoto = profile.photos?.find(p => p.isMain)?.url || '/default-profile.jpg';
//   const age = calculateAge(profile.birthday);
//   const proposalButtonConfig = getProposalButtonConfig();




//   return (
//     <Container className="py-4">
//       <div className="mb-4">
//         <BackButton />
//       </div>

//       <Row>
//         <Col lg={8}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Body>
//               <Row>
//                 <Col md={4} className="text-center mb-3 mb-md-0">
//                   <div className="position-relative" style={{ height: '300px' }}>
//                     <Image
//                       src={canViewPhotos() ? mainPhoto : '/default-profile.jpg'}
//                       alt={`${profile.user?.firstName}'s profile`}
//                       fill
//                       className="rounded object-cover"
//                       style={{ border: '1px solid #dee2e6' }}
//                     />
//                     {!canViewPhotos() && (
//                       <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-light bg-opacity-75">
//                         <div className="text-center p-3">
//                           <FaLock className="fs-1 mb-2" />
//                           <p className="mb-0">Photos are only visible to approved matches</p>
//                         </div>
//                       </div>
//                     )}
//                     {profile.maritalStatus && (
//                       <Badge bg="primary" className="position-absolute top-0 end-0 m-2">
//                         {profile.maritalStatus}
//                       </Badge>
//                     )}
//                   </div>
//                 </Col>
//                 <Col md={8}>
//                   <div className="d-flex justify-content-between align-items-start">
//                     <h2 className="mb-3">
//                       {profile.user?.firstName} {profile.user?.lastName}, {age}
//                     </h2>
//                     {!isEditing && session?.user?.id === profile.userId.toString() && (
//                       <Button 
//                         variant="outline-primary" 
//                         size="sm"
//                         onClick={() => setIsEditing(true)}
//                       >
//                         <FaEdit className="me-1" /> Edit
//                       </Button>
//                     )}
//                   </div>
                  
//                   <div className="d-flex flex-wrap gap-2 mb-3">
//                     {profile.religion && <Badge bg="primary">{profile.religion}</Badge>}
//                     {profile.caste && <Badge bg="secondary">{profile.caste}</Badge>}
//                     {profile.occupation && <Badge bg="success">{profile.occupation}</Badge>}
//                   </div>
                  
//                   <Row>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaVenusMars />}
//                           label="Gender"
//                           value={profile.sex}
//                           editing={isEditing}
//                           name="sex"
//                           onChange={handleChange}
//                           as="select"
//                           options={['Male', 'Female', 'Other']}
//                         />
//                         <ProfileDetailItem
//                           icon={<MdHeight />}
//                           label="Height"
//                           value={profile.height ? `${profile.height} cm` : null}
//                           editing={isEditing}
//                           name="height"
//                           onChange={handleChange}
//                           type="number"
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBirthdayCake />}
//                           label="Age"
//                           value={age.toString()}
//                           editing={false}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserGraduate />}
//                           label="Education"
//                           value={profile.education}
//                           editing={isEditing}
//                           name="education"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaMapMarkerAlt />}
//                           label="Location"
//                           value={profile.district}
//                           editing={isEditing}
//                           name="district"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBriefcase />}
//                           label="Occupation"
//                           value={profile.occupation}
//                           editing={isEditing}
//                           name="occupation"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaLanguage />}
//                           label="Mother Tongue"
//                           value={profile.motherTongue}
//                           editing={isEditing}
//                           name="motherTongue"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserTie />}
//                           label="Income"
//                           value={profile.annualIncome}
//                           editing={isEditing}
//                           name="annualIncome"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                   </Row>
//                 </Col>
//               </Row>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">About {profile.user?.firstName}</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={5}
//                   name="aboutMe"
//                   value={formState.aboutMe || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.aboutMe || 'No information provided'}</p>
//               )}
              
//               <h4 className="h6 mt-4">Hobbies & Interests</h4>
//               {isEditing ? (
//                 <Form.Control
//                   name="hobbies"
//                   value={formState.hobbies?.join(', ') || ''}
//                   onChange={handleChange}
//                   placeholder="Reading, Traveling, Sports"
//                 />
//               ) : (
//                 <div className="d-flex flex-wrap gap-2">
//                   {profile.hobbies?.length ? (
//                     profile.hobbies.map((hobby, index) => (
//                       <Badge key={index} bg="light" text="dark" className="border">
//                         {hobby}
//                       </Badge>
//                     ))
//                   ) : (
//                     <span>No hobbies listed</span>
//                   )}
//                 </div>
//               )}
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Family Details</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={3}
//                   name="familyDetails"
//                   value={formState.familyDetails || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.familyDetails || 'No family details provided'}</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>

//         <Col lg={4}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Actions</h3>
//             </Card.Header>
//             <Card.Body>
//               <div className="d-grid gap-2">
//                 {session?.user?.id !== profile.userId.toString() && (
//                   <>
//                     <Button 
//                       variant={isSaved ? "success" : "outline-primary"}
//                       onClick={handleSaveProfile}
//                       disabled={isSaveLoading}
//                     >
//                       <FaBookmark className="me-2" /> 
//                       {isSaveLoading ? 'Processing...' : 
//                       isSaved ? 'Profile Saved' : 'Save Profile'}
//                     </Button>
                    
//                     <Button 
//                       variant="outline-primary"
//                       onClick={() => setShowContactModal(true)}
//                     >
//                       <FaPhone className="me-2" /> Contact
//                     </Button>
                    
//                     <Button 
//                       variant={canSendMessage() ? "outline-success" : "outline-secondary"}
//                       disabled={!canSendMessage()}
//                       onClick={() => canSendMessage() && setShowMessageModal(true)}
//                     >
//                       <FaEnvelope className="me-2" /> 
//                       {canSendMessage() ? 'Send Message' : 'Send Message (Match Required)'}
//                     </Button>
                    
//                    CXX                    <Button 
//                       variant={proposalButtonConfig.variant}
//                       disabled={proposalButtonConfig.disabled || proposalLoading}
//                       onClick={handleSendProposal}
//                     >
//                       {proposalButtonConfig.icon}
//                       {proposalLoading ? 'Sending...' : proposalButtonConfig.text}
//                     </Button>
                    
//                     <Button 
//                       variant={request?.status === 'accepted' ? 'success' : 'primary'}
//                       onClick={handleSocialMediaClick}
//                       disabled={request?.status === 'pending' || request?.status === 'rejected'}
//                     >
//                       {buttonText()}
//                     </Button>
//                   </>
//                 )}
//               </div>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Partner Preferences</h3>
//             </Card.Header>
//             <Card.Body>
//               {profile.preferences ? (
//                 <ul className="list-unstyled">
//                   <li className="mb-2">
//                     <FaVenusMars className="me-2 text-muted" />
//                     <strong>Age:</strong> {profile.preferences.ageRangeMin} - {profile.preferences.ageRangeMax} years
//                   </li>
//                   <li className="mb-2">
//                     <MdHeight className="me-2 text-muted" />
//                     <strong>Height:</strong> {profile.preferences.heightRangeMin} - {profile.preferences.heightRangeMax} cm
//                   </li>
//                   <li className="mb-2">
//                     <FaHome className="me-2 text-muted" />
//                     <strong>Religion:</strong> {profile.preferences.preferredReligion || 'No preference'}
//                   </li>
//                   <li className="mb-2">
//                     <GiFamilyHouse className="me-2 text-muted" />
//                     <strong>Caste:</strong> {profile.preferences.preferredCaste || 'No preference'}
//                   </li>
//                 </ul>
//               ) : (
//                 <p>No preferences specified</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>
//       </Row>

//       {isEditing && (
//         <div className="mt-4 d-flex justify-content-end gap-2">
//           <Button 
//             variant="outline-secondary" 
//             onClick={() => setIsEditing(false)}
//           >
//             Cancel
//           </Button>
//           <Button 
//             variant="primary" 
//             onClick={handleSubmit}
//             disabled={isLoading}
//           >
//             {isLoading ? 'Saving...' : 'Save Changes'}
//           </Button>
//         </div>
//       )}

//       <ContactModal 
//         show={showContactModal} 
//         onHide={() => setShowContactModal(false)} 
//         email={profile.user?.email || ''}
//       />

//       <MessageModal
//         show={showMessageModal}
//         onHide={() => setShowMessageModal(false)}
//         receiverName={`${profile.user?.firstName} ${profile.user?.lastName}`}
//         receiverId={profile.userId}
//       />
//     </Container>
//   );
// }

// function ProfileDetailItem({
//   icon,
//   label,
//   value,
//   editing = false,
//   name,
//   onChange,
//   type = 'text',
//   as,
//   options
// }: {
//   icon: React.ReactNode;
//   label: string;
//   value: string | null;
//   editing?: boolean;
//   name?: string;
//   onChange?: (e: any) => void;
//   type?: string;
//   as?: string;
//   options?: string[];
// }) {
//   if (!value && !editing) return null;

//   return (
//     <li className="mb-2 d-flex align-items-start">
//       <span className="me-2 text-muted" style={{ paddingTop: '2px' }}>{icon}</span>
//       <div className="flex-grow-1">
//         <strong>{label}:</strong>{' '}
//         {editing ? (
//           as === 'select' ? (
//             <Form.Select
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             >
//               <option value="">Select {label}</option>
//               {options?.map(opt => (
//                 <option key={opt} value={opt}>{opt}</option>
//               ))}
//             </Form.Select>
//           ) : (
//             <Form.Control
//               type={type}
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             />
//           )
//         ) : (
//           <span>{value || 'Not specified'}</span>
//         )}
//       </div>
//     </li>
//   );
// }

// function ContactModal({
//   show,
//   onHide,
//   email
// }: {
//   show: boolean;
//   onHide: () => void;
//   email: string;
// }) {
//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Contact Information</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <p>To protect privacy, contact details are only shared with mutual matches.</p>
//         {email && (
//           <Alert variant="info">
//             <p className="mb-1"><strong>Email:</strong> {email}</p>
//           </Alert>
//         )}
//         <p>To view complete contact details, please send an interest request.</p>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Close
//         </Button>
//         <Button variant="primary">Send Interest Request</Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }

// function MessageModal({
//   show,
//   onHide,
//   receiverName,
//   receiverId
// }: {
//   show: boolean;
//   onHide: () => void;
//   receiverName: string;
//   receiverId: number;
// }) {
//   const [message, setMessage] = useState('');
//   const [isSending, setIsSending] = useState(false);

//   const handleSendMessage = async () => {
//     if (!message.trim()) return;
    
//     setIsSending(true);
//     try {
//       const response = await fetch('/api/messages/send', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           receiverId,
//           message: message.trim()
//         })
//       });

//       if (response.ok) {
//         toast.success('Message sent successfully!');
//         setMessage('');
//         onHide();
//       } else {
//         throw new Error('Failed to send message');
//       }
//     } catch (error) {
//       toast.error('Failed to send message');
//     } finally {
//       setIsSending(false);
//     }
//   };

//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Send Message to {receiverName}</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <Form.Group>
//           <Form.Label>Your Message</Form.Label>
//           <Form.Control
//             as="textarea"
//             rows={4}
//             value={message}
//             onChange={(e) => setMessage(e.target.value)}
//             placeholder="Type your message here..."
//             maxLength={500}
//           />
//           <Form.Text className="text-muted">
//             {message.length}/500 characters
//           </Form.Text>
//         </Form.Group>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Cancel
//         </Button>
//         <Button 
//           variant="primary" 
//           onClick={handleSendMessage}
//           disabled={!message.trim() || isSending}
//         >
//           {isSending ? 'Sending...' : 'Send Message'}
//         </Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }






// 'use client';

// import { useSession } from 'next-auth/react';
// import { useParams } from 'next/navigation';
// import { useSocialMediaStore } from '@/lib/stores/useSocialMediaStore';
// import { toast } from 'react-toastify';
// import Navbar from '@/components/layout/Navbar';

// const SocialMediaButton = ({
//   currentUserId,
//   profileUserId,
// }: {
//   currentUserId: string;
//   profileUserId: string;
// }) => {
//   const { sendRequest, getRequestStatus } = useSocialMediaStore();
//   const request = getRequestStatus(currentUserId, profileUserId);

//   const handleRequest = () => {
//     if (!request) {
//       sendRequest(currentUserId, profileUserId);
//       toast.success('Social media request sent!');
//     }
//   };

//   return (
//     <button onClick={handleRequest} disabled={request?.status === 'pending'}>
//       {request ? request.status : 'Request Social Media'}
//     </button>
//   );
// };

// export default function ProfilePage() {
//   const { id } = useParams();
//   const { data: session } = useSession();
//   const currentUserId = session?.user?.id || 'guest';

//   return (
//     <div>
//       <Navbar />
//       <h1>Profile {id}</h1>
//       <SocialMediaButton currentUserId={currentUserId} profileUserId={id as string} />
//     </div>
//   );
// }







// 'use client'

// import { useState, useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { useSession } from 'next-auth/react';
// import { 
//   FaHeart, 
//   FaPhone, 
//   FaEnvelope, 
//   FaMapMarkerAlt, 
//   FaUserGraduate, 
//   FaBriefcase, 
//   FaLanguage, 
//   FaVenusMars,
//   FaBirthdayCake,
//   FaUserTie,
//   FaHome,
//   FaEdit,
//   FaLock,
//   FaPaperPlane,
//   FaCheck,
//   FaTimes,
//   FaBookmark
// } from 'react-icons/fa';
// import { GiFamilyHouse } from 'react-icons/gi';
// import { MdHeight } from 'react-icons/md';
// import { Form, Button, Container, Alert, Card, Row, Col, Badge, Modal, Spinner } from 'react-bootstrap';
// import BackButton from '@/components/ui/BackButton';
// import { toast } from 'react-hot-toast';
// import Image from 'next/image';
// import useProposalStore from '@/store/proposalStore';

// interface Profile {
//   id: number;
//   userId: number;
//   sex: string | null;
//   birthday: string | null;
//   district: string | null;
//   familyDetails: string | null;
//   hobbies: string[] | null;
//   expectations: string | null;
//   education: string | null;
//   occupation: string | null;
//   religion: string | null;
//   caste: string | null;
//   height: number | null;
//   maritalStatus: string | null;
//   motherTongue: string | null;
//   annualIncome: string | null;
//   aboutMe: string | null;
//   photos: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
//   preferences?: {
//     ageRangeMin: number;
//     ageRangeMax: number;
//     heightRangeMin: number;
//     heightRangeMax: number;
//     preferredReligion: string;
//     preferredCaste: string;
//   } | null;
//   user?: {
//     id: number;
//     firstName: string | null;
//     lastName: string | null;
//     email: string | null;
//     isVerified: boolean | null;
//     role: 'ADMIN' | 'USER';
//   };
// }

// export default function ProfilePage({ params }: { params: { id: string } }) {
//   const router = useRouter();
//   const { data: session } = useSession();
//   const [profile, setProfile] = useState<Profile | null>(null);
//   const [formState, setFormState] = useState<Partial<Profile>>({});
//   const [isEditing, setIsEditing] = useState(false);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [showContactModal, setShowContactModal] = useState(false);
//   const [isSaved, setIsSaved] = useState(false);
//   const [isSaveLoading, setIsSaveLoading] = useState(false);
//   const [showMessageModal, setShowMessageModal] = useState(false);

//   // Zustand store
//   const { 
//     sentProposals, 
//     sendProposal, 
//     fetchUserProposals, 
//     isLoading: proposalLoading 
//   } = useProposalStore();

//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         setIsLoading(true);
        
//         // Fetch profile data
//         const profileResponse = await fetch(`/api/profiles/${params.id}`);
//         if (!profileResponse.ok) {
//           throw new Error(profileResponse.status === 404 
//             ? 'Profile not found' 
//             : 'Failed to fetch profile');
//         }
//         const profileData = await profileResponse.json();
        
//         if (!profileData.profile) {
//           throw new Error('Invalid profile data');
//         }

//         setProfile(profileData.profile);
//         setFormState(profileData.profile);
        
//         // Check if profile is saved
//         await checkIfProfileSaved(profileData.profile.id);
        
//         // Fetch user proposals if logged in
//         if (session?.user?.id) {
//           await fetchUserProposals(parseInt(session.user.id));
//         }
//       } catch (err: any) {
//         setError(err.message);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     fetchData();
//   }, [params.id, session?.user?.id, fetchUserProposals]);

//   const checkIfProfileSaved = async (profileId: number) => {
//     if (!session?.user?.id || session.user.id === profile?.userId.toString()) return;

//     try {
//       const response = await fetch(`/api/saved-profiles/check?profileId=${profileId}`);
//       if (response.ok) {
//         const data = await response.json();
//         setIsSaved(data.isSaved);
//       }
//     } catch (error) {
//       console.error('Error checking saved profile status:', error);
//     }
//   };

//   // Get proposal status for current profile
//   const getProposalStatus = () => {
//     if (!profile || !session?.user?.id) return null;
    
//     const proposal = sentProposals.find(
//       p => p.receiverId === profile.userId
//     );
    
//     return proposal?.status || null;
//   };

//   const canViewPhotos = () => {
//     if (!profile) return false;
//     const proposalStatus = getProposalStatus();
//     return (
//       session?.user?.role === 'ADMIN' || 
//       proposalStatus === 'ACCEPTED' || 
//       profile.userId === parseInt(session?.user?.id || '0')
//     );
//   };

//   const canSendMessage = () => {
//     const proposalStatus = getProposalStatus();
//     return proposalStatus === 'ACCEPTED';
//   };

//   const handleSendProposal = async () => {
//     if (!profile || !session?.user?.id) return;
    
//     try {
//       await sendProposal(
//         parseInt(session.user.id), 
//         profile.userId, 
//         'I am interested in your profile'
//       );
//       toast.success('Proposal sent successfully!');
//     } catch (error) {
//       toast.error('Failed to send proposal');
//     }
//   };

//   const getProposalButtonConfig = () => {
//     const status = getProposalStatus();
    
//     switch (status) {
//       case 'PENDING':
//         return {
//           text: 'Sent',
//           variant: 'secondary',
//           disabled: true,
//           icon: <FaPaperPlane className="me-2" />
//         };
//       case 'ACCEPTED':
//         return {
//           text: 'Accepted',
//           variant: 'success',
//           disabled: true,
//           icon: <FaCheck className="me-2" />
//         };
//       case 'REJECTED':
//         return {
//           text: 'Rejected',
//           variant: 'danger',
//           disabled: true,
//           icon: <FaTimes className="me-2" />
//         };
//       default:
//         return {
//           text: 'Send Proposal',
//           variant: 'primary',
//           disabled: false,
//           icon: <FaPaperPlane className="me-2" />
//         };
//     }
//   };

//   const handleSaveProfile = async () => {
//     if (!profile || isSaveLoading || !session?.user?.id) return;

//     setIsSaveLoading(true);
//     try {
//       const method = isSaved ? 'DELETE' : 'POST';
//       const response = await fetch('/api/saved-profiles', {
//         method,
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ 
//           profileId: profile.id,
//           userId: parseInt(session.user.id)
//         }),
//       });

//       if (response.ok) {
//         setIsSaved(!isSaved);
//         toast.success(
//           isSaved 
//             ? 'Profile removed from saved!' 
//             : 'Profile saved!'
//         );
//       } else {
//         throw new Error('Failed to update saved profile');
//       }
//     } catch (error: any) {
//       toast.error(error.message);
//     } finally {
//       setIsSaveLoading(false);
//     }
//   };

//   const handleChange = (
//     e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
//   ) => {
//     const { name, value } = e.target;
//     setFormState(prev => ({
//       ...prev,
//       [name]: name === 'hobbies' ? value.split(',').map(h => h.trim()) : value
//     }));
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!profile) return;

//     setIsLoading(true);
//     try {
//       const response = await fetch(`/api/profiles/${profile.id}`, {
//         method: 'PUT',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(formState),
//       });

//       if (!response.ok) {
//         throw new Error('Failed to update profile');
//       }

//       const updatedProfile = await response.json();
//       setProfile(updatedProfile.profile);
//       setIsEditing(false);
//       toast.success('Profile updated successfully');
//     } catch (err: any) {
//       setError(err.message);
//       toast.error('Failed to update profile');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const calculateAge = (birthday: string | null) => {
//     if (!birthday) return 'Unknown';
//     return new Date().getFullYear() - new Date(birthday).getFullYear();
//   };

//   if (isLoading) {
//     return (
//       <Container className="py-4 text-center">
//         <Spinner animation="border" variant="primary" />
//         <p className="mt-2">Loading profile...</p>
//       </Container>
//     );
//   }

//   if (error) {
//     return (
//       <Container className="py-4">
//         <Alert variant="danger">{error}</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   if (!profile) {
//     return (
//       <Container className="py-4">
//         <Alert variant="warning">Profile not found</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   const mainPhoto = profile.photos?.find(p => p.isMain)?.url || '/default-profile.jpg';
//   const age = calculateAge(profile.birthday);
//   const proposalButtonConfig = getProposalButtonConfig();

//   return (
//     <Container className="py-4">
//       <div className="mb-4">
//         <BackButton />
//       </div>

//       <Row>
//         <Col lg={8}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Body>
//               <Row>
//                 <Col md={4} className="text-center mb-3 mb-md-0">
//                   <div className="position-relative" style={{ height: '300px' }}>
//                     <Image
//                       src={canViewPhotos() ? mainPhoto : '/default-profile.jpg'}
//                       alt={`${profile.user?.firstName}'s profile`}
//                       fill
//                       className="rounded object-cover"
//                       style={{ border: '1px solid #dee2e6' }}
//                     />
//                     {!canViewPhotos() && (
//                       <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-light bg-opacity-75">
//                         <div className="text-center p-3">
//                           <FaLock className="fs-1 mb-2" />
//                           <p className="mb-0">Photos are only visible to approved matches</p>
//                         </div>
//                       </div>
//                     )}
//                     {profile.maritalStatus && (
//                       <Badge bg="primary" className="position-absolute top-0 end-0 m-2">
//                         {profile.maritalStatus}
//                       </Badge>
//                     )}
//                   </div>
//                 </Col>
//                 <Col md={8}>
//                   <div className="d-flex justify-content-between align-items-start">
//                     <h2 className="mb-3">
//                       {profile.user?.firstName} {profile.user?.lastName}, {age}
//                     </h2>
//                     {!isEditing && session?.user?.id === profile.userId.toString() && (
//                       <Button 
//                         variant="outline-primary" 
//                         size="sm"
//                         onClick={() => setIsEditing(true)}
//                       >
//                         <FaEdit className="me-1" /> Edit
//                       </Button>
//                     )}
//                   </div>
                  
//                   <div className="d-flex flex-wrap gap-2 mb-3">
//                     {profile.religion && <Badge bg="primary">{profile.religion}</Badge>}
//                     {profile.caste && <Badge bg="secondary">{profile.caste}</Badge>}
//                     {profile.occupation && <Badge bg="success">{profile.occupation}</Badge>}
//                   </div>
                  
//                   <Row>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaVenusMars />}
//                           label="Gender"
//                           value={profile.sex}
//                           editing={isEditing}
//                           name="sex"
//                           onChange={handleChange}
//                           as="select"
//                           options={['Male', 'Female', 'Other']}
//                         />
//                         <ProfileDetailItem
//                           icon={<MdHeight />}
//                           label="Height"
//                           value={profile.height ? `${profile.height} cm` : null}
//                           editing={isEditing}
//                           name="height"
//                           onChange={handleChange}
//                           type="number"
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBirthdayCake />}
//                           label="Age"
//                           value={age.toString()}
//                           editing={false}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserGraduate />}
//                           label="Education"
//                           value={profile.education}
//                           editing={isEditing}
//                           name="education"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaMapMarkerAlt />}
//                           label="Location"
//                           value={profile.district}
//                           editing={isEditing}
//                           name="district"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBriefcase />}
//                           label="Occupation"
//                           value={profile.occupation}
//                           editing={isEditing}
//                           name="occupation"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaLanguage />}
//                           label="Mother Tongue"
//                           value={profile.motherTongue}
//                           editing={isEditing}
//                           name="motherTongue"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserTie />}
//                           label="Income"
//                           value={profile.annualIncome}
//                           editing={isEditing}
//                           name="annualIncome"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                   </Row>
//                 </Col>
//               </Row>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">About {profile.user?.firstName}</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={5}
//                   name="aboutMe"
//                   value={formState.aboutMe || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.aboutMe || 'No information provided'}</p>
//               )}
              
//               <h4 className="h6 mt-4">Hobbies & Interests</h4>
//               {isEditing ? (
//                 <Form.Control
//                   name="hobbies"
//                   value={formState.hobbies?.join(', ') || ''}
//                   onChange={handleChange}
//                   placeholder="Reading, Traveling, Sports"
//                 />
//               ) : (
//                 <div className="d-flex flex-wrap gap-2">
//                   {profile.hobbies?.length ? (
//                     profile.hobbies.map((hobby, index) => (
//                       <Badge key={index} bg="light" text="dark" className="border">
//                         {hobby}
//                       </Badge>
//                     ))
//                   ) : (
//                     <span>No hobbies listed</span>
//                   )}
//                 </div>
//               )}
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Family Details</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={3}
//                   name="familyDetails"
//                   value={formState.familyDetails || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.familyDetails || 'No family details provided'}</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>

//         <Col lg={4}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Actions</h3>
//             </Card.Header>
//             <Card.Body>
//               <div className="d-grid gap-2">
//                 {session?.user?.id !== profile.userId.toString() && (
//                   <>
//                     <Button 
//                       variant={isSaved ? "success" : "outline-primary"}
//                       onClick={handleSaveProfile}
//                       disabled={isSaveLoading}
//                     >
//                       <FaBookmark className="me-2" /> 
//                       {isSaveLoading ? 'Processing...' : 
//                       isSaved ? 'Profile Saved' : 'Save Profile'}
//                     </Button>
                    
//                     <Button 
//                       variant="outline-primary"
//                       onClick={() => setShowContactModal(true)}
//                     >
//                       <FaPhone className="me-2" /> Contact
//                     </Button>
                    
//                     <Button 
//                       variant={canSendMessage() ? "outline-success" : "outline-secondary"}
//                       disabled={!canSendMessage()}
//                       onClick={() => canSendMessage() && setShowMessageModal(true)}
//                     >
//                       <FaEnvelope className="me-2" /> 
//                       {canSendMessage() ? 'Send Message' : 'Send Message (Match Required)'}
//                     </Button>
                    
//                     <Button 
//                       variant={proposalButtonConfig.variant}
//                       disabled={proposalButtonConfig.disabled || proposalLoading}
//                       onClick={handleSendProposal}
//                     >
//                       {proposalButtonConfig.icon}
//                       {proposalLoading ? 'Sending...' : proposalButtonConfig.text}
//                     </Button>
//                   </>
//                 )}
//               </div>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Partner Preferences</h3>
//             </Card.Header>
//             <Card.Body>
//               {profile.preferences ? (
//                 <ul className="list-unstyled">
//                   <li className="mb-2">
//                     <FaVenusMars className="me-2 text-muted" />
//                     <strong>Age:</strong> {profile.preferences.ageRangeMin} - {profile.preferences.ageRangeMax} years
//                   </li>
//                   <li className="mb-2">
//                     <MdHeight className="me-2 text-muted" />
//                     <strong>Height:</strong> {profile.preferences.heightRangeMin} - {profile.preferences.heightRangeMax} cm
//                   </li>
//                   <li className="mb-2">
//                     <FaHome className="me-2 text-muted" />
//                     <strong>Religion:</strong> {profile.preferences.preferredReligion || 'No preference'}
//                   </li>
//                   <li className="mb-2">
//                     <GiFamilyHouse className="me-2 text-muted" />
//                     <strong>Caste:</strong> {profile.preferences.preferredCaste || 'No preference'}
//                   </li>
//                 </ul>
//               ) : (
//                 <p>No preferences specified</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>
//       </Row>

//       {isEditing && (
//         <div className="mt-4 d-flex justify-content-end gap-2">
//           <Button 
//             variant="outline-secondary" 
//             onClick={() => setIsEditing(false)}
//           >
//             Cancel
//           </Button>
//           <Button 
//             variant="primary" 
//             onClick={handleSubmit}
//             disabled={isLoading}
//           >
//             {isLoading ? 'Saving...' : 'Save Changes'}
//           </Button>
//         </div>
//       )}

//       <ContactModal 
//         show={showContactModal} 
//         onHide={() => setShowContactModal(false)} 
//         email={profile.user?.email || ''}
//       />

//       <MessageModal
//         show={showMessageModal}
//         onHide={() => setShowMessageModal(false)}
//         receiverName={`${profile.user?.firstName} ${profile.user?.lastName}`}
//         receiverId={profile.userId}
//       />
//     </Container>
//   );
// }

// function ProfileDetailItem({
//   icon,
//   label,
//   value,
//   editing = false,
//   name,
//   onChange,
//   type = 'text',
//   as,
//   options
// }: {
//   icon: React.ReactNode;
//   label: string;
//   value: string | null;
//   editing?: boolean;
//   name?: string;
//   onChange?: (e: any) => void;
//   type?: string;
//   as?: string;
//   options?: string[];
// }) {
//   if (!value && !editing) return null;

//   return (
//     <li className="mb-2 d-flex align-items-start">
//       <span className="me-2 text-muted" style={{ paddingTop: '2px' }}>{icon}</span>
//       <div className="flex-grow-1">
//         <strong>{label}:</strong>{' '}
//         {editing ? (
//           as === 'select' ? (
//             <Form.Select
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             >
//               <option value="">Select {label}</option>
//               {options?.map(opt => (
//                 <option key={opt} value={opt}>{opt}</option>
//               ))}
//             </Form.Select>
//           ) : (
//             <Form.Control
//               type={type}
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             />
//           )
//         ) : (
//           <span>{value || 'Not specified'}</span>
//         )}
//       </div>
//     </li>
//   );
// }

// function ContactModal({
//   show,
//   onHide,
//   email
// }: {
//   show: boolean;
//   onHide: () => void;
//   email: string;
// }) {
//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Contact Information</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <p>To protect privacy, contact details are only shared with mutual matches.</p>
//         {email && (
//           <Alert variant="info">
//             <p className="mb-1"><strong>Email:</strong> {email}</p>
//           </Alert>
//         )}
//         <p>To view complete contact details, please send an interest request.</p>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Close
//         </Button>
//         <Button variant="primary">Send Interest Request</Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }

// function MessageModal({
//   show,
//   onHide,
//   receiverName,
//   receiverId
// }: {
//   show: boolean;
//   onHide: () => void;
//   receiverName: string;
//   receiverId: number;
// }) {
//   const [message, setMessage] = useState('');
//   const [isSending, setIsSending] = useState(false);

//   const handleSendMessage = async () => {
//     if (!message.trim()) return;
    
//     setIsSending(true);
//     try {
//       // Add your message sending API call here
//       const response = await fetch('/api/messages/send', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           receiverId,
//           message: message.trim()
//         })
//       });

//       if (response.ok) {
//         toast.success('Message sent successfully!');
//         setMessage('');
//         onHide();
//       } else {
//         throw new Error('Failed to send message');
//       }
//     } catch (error) {
//       toast.error('Failed to send message');
//     } finally {
//       setIsSending(false);
//     }
//   };

//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Send Message to {receiverName}</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <Form.Group>
//           <Form.Label>Your Message</Form.Label>
//           <Form.Control
//             as="textarea"
//             rows={4}
//             value={message}
//             onChange={(e) => setMessage(e.target.value)}
//             placeholder="Type your message here..."
//             maxLength={500}
//           />
//           <Form.Text className="text-muted">
//             {message.length}/500 characters
//           </Form.Text>
//         </Form.Group>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Cancel
//         </Button>
//         <Button 
//           variant="primary" 
//           onClick={handleSendMessage}
//           disabled={!message.trim() || isSending}
//         >
//           {isSending ? 'Sending...' : 'Send Message'}
//         </Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }




// 'use client'

// import { useState, useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { useSession } from 'next-auth/react';
// import { 
//   FaPhone, 
//   FaEnvelope, 
//   FaMapMarkerAlt, 
//   FaUserGraduate, 
//   FaBriefcase, 
//   FaLanguage, 
//   FaVenusMars,
//   FaBirthdayCake,
//   FaUserTie,
//   FaHome,
//   FaEdit,
//   FaLock,
//   FaPaperPlane,
//   FaCheck,
//   FaTimes,
//   FaBookmark,
//   FaFacebook,
//   FaInstagram,
//   FaTwitter,
//   FaLinkedin,
//   FaWhatsapp,
//   FaShareAlt
// } from 'react-icons/fa';
// import { GiFamilyHouse } from 'react-icons/gi';
// import { MdHeight } from 'react-icons/md';
// import { Form, Button, Container, Alert, Card, Row, Col, Badge, Modal, Spinner } from 'react-bootstrap';
// import BackButton from '@/components/ui/BackButton';
// import { toast } from 'react-hot-toast';
// import Image from 'next/image';
// import useRequestStore from '@/store/requestStore';

// interface Profile {
//   id: number;
//   userId: number;
//   sex: string | null;
//   birthday: string | null;
//   district: string | null;
//   familyDetails: string | null;
//   hobbies: string[] | null;
//   expectations: string | null;
//   education: string | null;
//   occupation: string | null;
//   religion: string | null;
//   caste: string | null;
//   height: number | null;
//   maritalStatus: string | null;
//   motherTongue: string | null;
//   annualIncome: string | null;
//   aboutMe: string | null;
//   photos: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
//   preferences?: {
//     ageRangeMin: number;
//     ageRangeMax: number;
//     heightRangeMin: number;
//     heightRangeMax: number;
//     preferredReligion: string;
//     preferredCaste: string;
//   } | null;
//   user?: {
//     id: number;
//     firstName: string | null;
//     lastName: string | null;
//     email: string | null;
//     phoneNumber: string | null;
//     facebookUrl: string | null;
//     instagramUrl: string | null;
//     twitterUrl: string | null;
//     linkedinUrl: string | null;
//     whatsappNumber: string | null;
//     isVerified: boolean | null;
//     role: 'ADMIN' | 'USER';
//   };
// }

// export default function ProfilePage({ params }: { params: { id: string } }) {
//   const router = useRouter();
//   const { data: session } = useSession();
  
//   // Profile state
//   const [profile, setProfile] = useState<Profile | null>(null);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState('');
  
//   // UI state
//   const [showContactModal, setShowContactModal] = useState(false);
//   const [showSocialModal, setShowSocialModal] = useState(false);
//   const [showMessageModal, setShowMessageModal] = useState(false);
//   const [isSaved, setIsSaved] = useState(false);
//   const [isSaveLoading, setIsSaveLoading] = useState(false);

//   // Zustand store
//   const {
//     sentProposals,
//     sentContactRequests,
//     sentSocialRequests,
//     sendProposal,
//     sendContactRequest,
//     sendSocialRequest,
//     fetchAllUserRequests,
//     getProposalStatus,
//     getContactRequestStatus,
//     getSocialRequestStatus,
//     isProposalLoading,
//     isContactRequestLoading,
//     isSocialRequestLoading,
//   } = useRequestStore();

//   // Fetch profile data
//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         setIsLoading(true);
//         const profileRes = await fetch(`/api/profiles/${params.id}`);
//         if (!profileRes.ok) {
//           throw new Error(profileRes.status === 404 ? 'Profile not found' : 'Failed to fetch profile');
//         }
//         const { profile: fetchedProfile } = await profileRes.json();
//         if (!fetchedProfile) throw new Error('Invalid profile data');
        
//         setProfile(fetchedProfile);

//         // Fetch requests if user is logged in
//         if (session?.user?.id) {
//           await fetchAllUserRequests(parseInt(session.user.id));
//           await checkIfProfileSaved(fetchedProfile.id);
//         }
//       } catch (err: any) {
//         setError(err.message);
//       } finally {
//         setIsLoading(false);
//       }
//     };
    
//     fetchData();
//   }, [params.id, session?.user?.id]);

//   // Check if profile is saved
//   const checkIfProfileSaved = async (profileId: number) => {
//     if (!session?.user?.id || session.user.id === profile?.userId.toString()) return;
    
//     try {
//       const res = await fetch(`/api/saved-profiles/check?profileId=${profileId}`);
//       if (res.ok) {
//         const data = await res.json();
//         setIsSaved(data.isSaved);
//       }
//     } catch (error) {
//       console.error('Failed checking saved status', error);
//     }
//   };

//   // Save/unsave profile
//   const handleSaveProfile = async () => {
//     if (!profile || isSaveLoading || !session?.user?.id) return;
    
//     setIsSaveLoading(true);
//     try {
//       const method = isSaved ? 'DELETE' : 'POST';
//       const res = await fetch('/api/saved-profiles', {
//         method,
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ 
//           profileId: profile.id, 
//           userId: parseInt(session.user.id) 
//         }),
//       });
      
//       if (!res.ok) throw new Error('Failed updating saved profile');
      
//       setIsSaved(!isSaved);
//       toast.success(isSaved ? 'Profile removed from saved' : 'Profile saved!');
//     } catch (err: any) {
//       toast.error(err.message);
//     } finally {
//       setIsSaveLoading(false);
//     }
//   };

//   // Request handlers
//   const handleSendProposal = async () => {
//     if (!profile || !session?.user?.id) return;
    
//     try {
//       await sendProposal(
//         parseInt(session.user.id), 
//         profile.userId, 
//         'I am interested in your profile'
//       );
//       toast.success('Proposal sent');
//     } catch (error) {
//       toast.error('Failed to send proposal');
//     }
//   };

//   const handleSendContactRequest = async () => {
//     if (!profile || !session?.user?.id) return;
    
//     try {
//       await sendContactRequest(
//         parseInt(session.user.id), 
//         profile.userId
//       );
//       toast.success('Contact request sent');
//     } catch (error) {
//       toast.error('Failed to send contact request');
//     }
//   };

//   const handleSendSocialRequest = async () => {
//     if (!profile || !session?.user?.id) return;
    
//     try {
//       await sendSocialRequest(
//         parseInt(session.user.id), 
//         profile.userId
//       );
//       toast.success('Social request sent');
//     } catch (error) {
//       toast.error('Failed to send social request');
//     }
//   };

//   // Helper functions
//   const calculateAge = (birthday: string | null) => {
//     if (!birthday) return 'Unknown';
//     return new Date().getFullYear() - new Date(birthday).getFullYear();
//   };

//   // FIXED: Properly checks if photos can be viewed (based on accepted proposals)
//   const canViewPhotos = () => {
//     if (!profile) return false;
//     const proposalStatus = getProposalStatus(profile.userId);
//     return (
//       session?.user?.role === 'ADMIN' || 
//       proposalStatus === 'ACCEPTED' || 
//       profile.userId === parseInt(session?.user?.id || '0')
//     );
//   };

//   // FIXED: Checks if messaging is allowed (only if proposal is accepted)
//   const canSendMessage = () => {
//     if (!profile) return false;
//     const proposalStatus = getProposalStatus(profile.userId);
//     return proposalStatus === 'ACCEPTED';
//   };

//   const getActionButtonConfig = (
//     status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | null,
//     labels: { default: string; pending: string; accepted: string; rejected: string },
//     loading: boolean
//   ) => {
//     switch (status) {
//       case 'PENDING':
//         return { 
//           text: labels.pending, 
//           variant: 'secondary', 
//           disabled: true, 
//           icon: <FaPaperPlane className="me-2" /> 
//         };
//       case 'ACCEPTED':
//         return { 
//           text: labels.accepted, 
//           variant: 'success', 
//           disabled: true, 
//           icon: <FaCheck className="me-2" /> 
//         };
//       case 'REJECTED':
//         return { 
//           text: labels.rejected, 
//           variant: 'danger', 
//           disabled: true, 
//           icon: <FaTimes className="me-2" /> 
//         };
//       default:
//         return { 
//           text: loading ? 'Processing...' : labels.default, 
//           variant: 'primary', 
//           disabled: loading, 
//           icon: <FaPaperPlane className="me-2" /> 
//         };
//     }
//   };

//   // Loading and error states
//   if (isLoading) {
//     return (
//       <Container className="py-4 text-center">
//         <Spinner animation="border" />
//         <p className="mt-2">Loading profile...</p>
//       </Container>
//     );
//   }

//   if (error) {
//     return (
//       <Container className="py-4">
//         <Alert variant="danger">{error}</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   if (!profile) {
//     return (
//       <Container className="py-4">
//         <Alert variant="warning">Profile not found</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   // Profile data
//   const age = calculateAge(profile.birthday);
//   const mainPhoto = profile.photos?.find(p => p.isMain)?.url || '/default-profile.jpg';

//   // Request statuses (FIXED: Now properly checks Zustand store)
//   const proposalStatus = getProposalStatus(profile.userId);
//   const contactStatus = getContactRequestStatus(profile.userId);
//   const socialStatus = getSocialRequestStatus(profile.userId);

//   // Button configurations
//   const proposalBtn = getActionButtonConfig(
//     proposalStatus,
//     {
//       default: 'Send Proposal',
//       pending: 'Sent',
//       accepted: 'Accepted',
//       rejected: 'Rejected',
//     },
//     isProposalLoading
//   );

//   const contactBtn = getActionButtonConfig(
//     contactStatus,
//     {
//       default: 'Request Contact',
//       pending: 'Requested',
//       accepted: 'View Contact',
//       rejected: 'Rejected',
//     },
//     isContactRequestLoading
//   );

//   const socialBtn = getActionButtonConfig(
//     socialStatus,
//     {
//       default: 'Request Social',
//       pending: 'Requested',
//       accepted: 'View Social',
//       rejected: 'Rejected',
//     },
//     isSocialRequestLoading
//   );

//   return (
//     <Container className="py-4">
//       <BackButton className="mb-4" />
      
//       <Row>
//         {/* Profile Info Column */}
//         <Col lg={8}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Body>
//               <Row>
//                 <Col md={4} className="text-center mb-3 mb-md-0">
//                   <div className="position-relative" style={{ height: '300px' }}>
//                     <Image
//                       src={canViewPhotos() ? mainPhoto : '/default-profile.jpg'}
//                       alt={`${profile.user?.firstName}'s profile`}
//                       fill
//                       className="rounded object-cover"
//                       style={{ border: '1px solid #dee2e6' }}
//                     />
//                     {!canViewPhotos() && (
//                       <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-light bg-opacity-75">
//                         <div className="text-center p-3">
//                           <FaLock className="fs-1 mb-2" />
//                           <p className="mb-0">Photos are visible to approved matches</p>
//                         </div>
//                       </div>
//                     )}
//                     {profile.maritalStatus && (
//                       <Badge bg="primary" className="position-absolute top-0 end-0 m-2">
//                         {profile.maritalStatus}
//                       </Badge>
//                     )}
//                   </div>
//                 </Col>
                
//                 <Col md={8}>
//                   <h2 className="mb-3">
//                     {profile.user?.firstName} {profile.user?.lastName}, {age}
//                   </h2>
                  
//                   <div className="d-flex flex-wrap gap-2 mb-3">
//                     {profile.religion && <Badge bg="primary">{profile.religion}</Badge>}
//                     {profile.caste && <Badge bg="secondary">{profile.caste}</Badge>}
//                     {profile.occupation && <Badge bg="success">{profile.occupation}</Badge>}
//                   </div>
                  
//                   <Row>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem icon={<FaVenusMars />} label="Gender" value={profile.sex} />
//                         <ProfileDetailItem icon={<MdHeight />} label="Height" value={profile.height ? `${profile.height} cm` : null} />
//                         <ProfileDetailItem icon={<FaBirthdayCake />} label="Age" value={age.toString()} />
//                         <ProfileDetailItem icon={<FaUserGraduate />} label="Education" value={profile.education} />
//                       </ul>
//                     </Col>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem icon={<FaMapMarkerAlt />} label="Location" value={profile.district} />
//                         <ProfileDetailItem icon={<FaBriefcase />} label="Occupation" value={profile.occupation} />
//                         <ProfileDetailItem icon={<FaLanguage />} label="Mother Tongue" value={profile.motherTongue} />
//                         <ProfileDetailItem icon={<FaUserTie />} label="Income" value={profile.annualIncome} />
//                       </ul>
//                     </Col>
//                   </Row>
//                 </Col>
//               </Row>
//             </Card.Body>
//           </Card>

//           {/* About Section */}
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">About {profile.user?.firstName}</h3>
//             </Card.Header>
//             <Card.Body>
//               <p>{profile.aboutMe || 'No information provided'}</p>
//               <h4 className="h6 mt-4">Hobbies & Interests</h4>
//               <div className="d-flex flex-wrap gap-2">
//                 {profile.hobbies?.length ? 
//                   profile.hobbies.map((h, i) => (
//                     <Badge key={i} bg="light" text="dark" className="border">{h}</Badge>
//                   )) : 
//                   'No hobbies listed'
//                 }
//               </div>
//             </Card.Body>
//           </Card>

//           {/* Family Section */}
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Family Details</h3>
//             </Card.Header>
//             <Card.Body>
//               <p>{profile.familyDetails || 'No family details provided'}</p>
//             </Card.Body>
//           </Card>
//         </Col>

//         {/* Actions Column */}
//         <Col lg={4}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Actions</h3>
//             </Card.Header>
//             <Card.Body>
//               <div className="d-grid gap-2">
//                 {session?.user?.id !== profile.userId.toString() && (
//                   <>
//                     {/* Save Profile Button */}
//                     <Button 
//                       variant={isSaved ? 'success' : 'outline-primary'} 
//                       onClick={handleSaveProfile} 
//                       disabled={isSaveLoading}
//                     >
//                       <FaBookmark className="me-2" /> 
//                       {isSaveLoading ? 'Processing...' : isSaved ? 'Profile Saved' : 'Save Profile'}
//                     </Button>

//                     {/* Contact Request Button */}
//                     <Button
//                       variant={contactBtn.variant}
//                       disabled={contactBtn.disabled}
//                       onClick={() => {
//                         if (contactStatus === 'ACCEPTED') setShowContactModal(true);
//                         else if (!contactStatus) handleSendContactRequest();
//                       }}
//                     >
//                       {contactBtn.icon}
//                       {contactBtn.text}
//                     </Button>

//                     {/* Social Request Button */}
//                     <Button
//                       variant={socialBtn.variant}
//                       disabled={socialBtn.disabled}
//                       onClick={() => {
//                         if (socialStatus === 'ACCEPTED') setShowSocialModal(true);
//                         else if (!socialStatus) handleSendSocialRequest();
//                       }}
//                     >
//                       <FaShareAlt className="me-2" />
//                       {socialBtn.text}
//                     </Button>

//                     {/* Message Button (FIXED: Now properly disabled unless proposal accepted) */}
//                     <Button
//                       variant={canSendMessage() ? 'outline-success' : 'outline-secondary'}
//                       disabled={!canSendMessage()}
//                       onClick={() => setShowMessageModal(true)}
//                     >
//                       <FaEnvelope className="me-2" /> Send Message
//                     </Button>

//                     {/* Proposal Button */}
//                     <Button
//                       variant={proposalBtn.variant}
//                       disabled={proposalBtn.disabled}
//                       onClick={handleSendProposal}
//                     >
//                       {proposalBtn.icon}
//                       {proposalBtn.text}
//                     </Button>
//                   </>
//                 )}
//               </div>
//             </Card.Body>
//           </Card>

//           {/* Preferences Section */}
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Partner Preferences</h3>
//             </Card.Header>
//             <Card.Body>
//               {profile.preferences ? (
//                 <ul className="list-unstyled">
//                   <li className="mb-2">
//                     <FaVenusMars className="me-2 text-muted" />
//                     <strong>Age:</strong> {profile.preferences.ageRangeMin} - {profile.preferences.ageRangeMax}
//                   </li>
//                   <li className="mb-2">
//                     <MdHeight className="me-2 text-muted" />
//                     <strong>Height:</strong> {profile.preferences.heightRangeMin} - {profile.preferences.heightRangeMax} cm
//                   </li>
//                   <li className="mb-2">
//                     <FaHome className="me-2 text-muted" />
//                     <strong>Religion:</strong> {profile.preferences.preferredReligion || 'No preference'}
//                   </li>
//                   <li className="mb-2">
//                     <GiFamilyHouse className="me-2 text-muted" />
//                     <strong>Caste:</strong> {profile.preferences.preferredCaste || 'No preference'}
//                   </li>
//                 </ul>
//               ) : (
//                 <p>No preferences specified</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>
//       </Row>

//       {/* Modals */}
//       <ContactModal 
//         show={showContactModal} 
//         onHide={() => setShowContactModal(false)} 
//         profile={profile} 
//       />
      
//       <SocialModal 
//         show={showSocialModal} 
//         onHide={() => setShowSocialModal(false)} 
//         profile={profile} 
//       />
      
//       <MessageModal 
//         show={showMessageModal} 
//         onHide={() => setShowMessageModal(false)} 
//         receiverName={`${profile.user?.firstName} ${profile.user?.lastName}`} 
//         receiverId={profile.userId} 
//       />
//     </Container>
//   );
// }

// // Reusable Components (unchanged)
// function ProfileDetailItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
//   if (!value) return null;
  
//   return (
//     <li className="mb-2 d-flex align-items-start">
//       <span className="me-2 text-muted" style={{ paddingTop: '2px' }}>{icon}</span>
//       <div className="flex-grow-1">
//         <strong>{label}:</strong> {value}
//       </div>
//     </li>
//   );
// }

// function ContactModal({ show, onHide, profile }: { show: boolean; onHide: () => void; profile: Profile }) {
//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Contact Details</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         {profile.user?.phoneNumber && (
//           <p className="mb-2">
//             <FaPhone className="me-2 text-muted" /> {profile.user.phoneNumber}
//           </p>
//         )}
//         {profile.user?.email && (
//           <p className="mb-2">
//             <FaEnvelope className="me-2 text-muted" /> {profile.user.email}
//           </p>
//         )}
//         {!profile.user?.phoneNumber && !profile.user?.email && (
//           <p>No contact info provided</p>
//         )}
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Close
//         </Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }

// function SocialModal({ show, onHide, profile }: { show: boolean; onHide: () => void; profile: Profile }) {
//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Social Profiles</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         {profile.user?.facebookUrl && (
//           <p className="mb-2">
//             <FaFacebook className="me-2 text-primary" /> 
//             <a href={profile.user.facebookUrl} target="_blank" rel="noopener noreferrer">
//               Facebook
//             </a>
//           </p>
//         )}
//         {profile.user?.instagramUrl && (
//           <p className="mb-2">
//             <FaInstagram className="me-2 text-danger" /> 
//             <a href={profile.user.instagramUrl} target="_blank" rel="noopener noreferrer">
//               Instagram
//             </a>
//           </p>
//         )}
//         {profile.user?.twitterUrl && (
//           <p className="mb-2">
//             <FaTwitter className="me-2 text-info" /> 
//             <a href={profile.user.twitterUrl} target="_blank" rel="noopener noreferrer">
//               Twitter
//             </a>
//           </p>
//         )}
//         {profile.user?.linkedinUrl && (
//           <p className="mb-2">
//             <FaLinkedin className="me-2 text-primary" /> 
//             <a href={profile.user.linkedinUrl} target="_blank" rel="noopener noreferrer">
//               LinkedIn
//             </a>
//           </p>
//         )}
//         {profile.user?.whatsappNumber && (
//           <p className="mb-2">
//             <FaWhatsapp className="me-2 text-success" /> 
//             <a href={`https://wa.me/${profile.user.whatsappNumber}`} target="_blank" rel="noopener noreferrer">
//               WhatsApp
//             </a>
//           </p>
//         )}
//         {!profile.user?.facebookUrl && 
//          !profile.user?.instagramUrl && 
//          !profile.user?.twitterUrl && 
//          !profile.user?.linkedinUrl && 
//          !profile.user?.whatsappNumber && (
//           <p>No social links provided</p>
//         )}
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Close
//         </Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }

// function MessageModal({ show, onHide, receiverName, receiverId }: { show: boolean; onHide: () => void; receiverName: string; receiverId: number }) {
//   const [message, setMessage] = useState('');
//   const [isSending, setIsSending] = useState(false);

//   const handleSend = async () => {
//     if (!message.trim()) return;
    
//     setIsSending(true);
//     try {
//       const res = await fetch('/api/messages/send', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ 
//           receiverId, 
//           message: message.trim() 
//         }),
//       });
      
//       if (!res.ok) throw new Error('Failed to send');
      
//       toast.success('Message sent');
//       setMessage('');
//       onHide();
//     } catch (error) {
//       toast.error('Failed to send message');
//     } finally {
//       setIsSending(false);
//     }
//   };

//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Send Message to {receiverName}</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <Form.Group>
//           <Form.Label>Your Message</Form.Label>
//           <Form.Control 
//             as="textarea" 
//             rows={4} 
//             value={message} 
//             onChange={e => setMessage(e.target.value)} 
//             maxLength={500} 
//           />
//           <Form.Text className="text-muted">
//             {message.length}/500
//           </Form.Text>
//         </Form.Group>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Cancel
//         </Button>
//         <Button 
//           variant="primary" 
//           onClick={handleSend} 
//           disabled={isSending || !message.trim()}
//         >
//           {isSending ? 'Sending...' : 'Send Message'}
//         </Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }

// 'use client'

// import { useState, useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { useSession } from 'next-auth/react';
// import { 
//   FaHeart, 
//   FaPhone, 
//   FaEnvelope, 
//   FaMapMarkerAlt, 
//   FaUserGraduate, 
//   FaBriefcase, 
//   FaLanguage, 
//   FaVenusMars,
//   FaBirthdayCake,
//   FaUserTie,
//   FaHome,
//   FaEdit,
//   FaLock,
//   FaPaperPlane,
//   FaCheck,
//   FaTimes,
//   FaBookmark
// } from 'react-icons/fa';
// import { GiFamilyHouse } from 'react-icons/gi';
// import { MdHeight } from 'react-icons/md';
// import { Form, Button, Container, Alert, Card, Row, Col, Badge, Modal, Spinner } from 'react-bootstrap';
// import BackButton from '@/components/ui/BackButton';
// import { toast } from 'react-hot-toast';
// import Image from 'next/image';
// import useProposalStore from '@/store/proposalStore';

// interface Profile {
//   id: number;
//   userId: number;
//   sex: string | null;
//   birthday: string | null;
//   district: string | null;
//   familyDetails: string | null;
//   hobbies: string[] | null;
//   expectations: string | null;
//   education: string | null;
//   occupation: string | null;
//   religion: string | null;
//   caste: string | null;
//   height: number | null;
//   maritalStatus: string | null;
//   motherTongue: string | null;
//   annualIncome: string | null;
//   aboutMe: string | null;
//   photos: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
//   preferences?: {
//     ageRangeMin: number;
//     ageRangeMax: number;
//     heightRangeMin: number;
//     heightRangeMax: number;
//     preferredReligion: string;
//     preferredCaste: string;
//   } | null;
//   user?: {
//     id: number;
//     firstName: string | null;
//     lastName: string | null;
//     email: string | null;
//     isVerified: boolean | null;
//     role: 'ADMIN' | 'USER';
//   };
// }

// export default function ProfilePage({ params }: { params: { id: string } }) {
//   const router = useRouter();
//   const { data: session } = useSession();
//   const [profile, setProfile] = useState<Profile | null>(null);
//   const [formState, setFormState] = useState<Partial<Profile>>({});
//   const [isEditing, setIsEditing] = useState(false);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [showContactModal, setShowContactModal] = useState(false);
//   const [isSaved, setIsSaved] = useState(false);
//   const [isSaveLoading, setIsSaveLoading] = useState(false);
//   const [showMessageModal, setShowMessageModal] = useState(false);

//   // Zustand store
//   const { 
//     sentProposals, 
//     sendProposal, 
//     fetchUserProposals, 
//     isLoading: proposalLoading 
//   } = useProposalStore();

//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         setIsLoading(true);
        
//         // Fetch profile data
//         const profileResponse = await fetch(`/api/profiles/${params.id}`);
//         if (!profileResponse.ok) {
//           throw new Error(profileResponse.status === 404 
//             ? 'Profile not found' 
//             : 'Failed to fetch profile');
//         }
//         const profileData = await profileResponse.json();
        
//         if (!profileData.profile) {
//           throw new Error('Invalid profile data');
//         }

//         setProfile(profileData.profile);
//         setFormState(profileData.profile);
        
//         // Check if profile is saved
//         await checkIfProfileSaved(profileData.profile.id);
        
//         // Fetch user proposals if logged in
//         if (session?.user?.id) {
//           await fetchUserProposals(parseInt(session.user.id));
//         }
//       } catch (err: any) {
//         setError(err.message);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     fetchData();
//   }, [params.id, session?.user?.id, fetchUserProposals]);

//   const checkIfProfileSaved = async (profileId: number) => {
//     if (!session?.user?.id || session.user.id === profile?.userId.toString()) return;

//     try {
//       const response = await fetch(`/api/saved-profiles/check?profileId=${profileId}`);
//       if (response.ok) {
//         const data = await response.json();
//         setIsSaved(data.isSaved);
//       }
//     } catch (error) {
//       console.error('Error checking saved profile status:', error);
//     }
//   };

//   // Get proposal status for current profile
//   const getProposalStatus = () => {
//     if (!profile || !session?.user?.id) return null;
    
//     const proposal = sentProposals.find(
//       p => p.receiverId === profile.userId
//     );
    
//     return proposal?.status || null;
//   };

//   const canViewPhotos = () => {
//     if (!profile) return false;
//     const proposalStatus = getProposalStatus();
//     return (
//       session?.user?.role === 'ADMIN' || 
//       proposalStatus === 'ACCEPTED' || 
//       profile.userId === parseInt(session?.user?.id || '0')
//     );
//   };

//   const canSendMessage = () => {
//     const proposalStatus = getProposalStatus();
//     return proposalStatus === 'ACCEPTED';
//   };

//   const handleSendProposal = async () => {
//     if (!profile || !session?.user?.id) return;
    
//     try {
//       await sendProposal(
//         parseInt(session.user.id), 
//         profile.userId, 
//         'I am interested in your profile'
//       );
//       toast.success('Proposal sent successfully!');
//     } catch (error) {
//       toast.error('Failed to send proposal');
//     }
//   };

//   const getProposalButtonConfig = () => {
//     const status = getProposalStatus();
    
//     switch (status) {
//       case 'PENDING':
//         return {
//           text: 'Sent',
//           variant: 'secondary',
//           disabled: true,
//           icon: <FaPaperPlane className="me-2" />
//         };
//       case 'ACCEPTED':
//         return {
//           text: 'Accepted',
//           variant: 'success',
//           disabled: true,
//           icon: <FaCheck className="me-2" />
//         };
//       case 'REJECTED':
//         return {
//           text: 'Rejected',
//           variant: 'danger',
//           disabled: true,
//           icon: <FaTimes className="me-2" />
//         };
//       default:
//         return {
//           text: 'Send Proposal',
//           variant: 'primary',
//           disabled: false,
//           icon: <FaPaperPlane className="me-2" />
//         };
//     }
//   };

//   const handleSaveProfile = async () => {
//     if (!profile || isSaveLoading || !session?.user?.id) return;

//     setIsSaveLoading(true);
//     try {
//       const method = isSaved ? 'DELETE' : 'POST';
//       const response = await fetch('/api/saved-profiles', {
//         method,
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ 
//           profileId: profile.id,
//           userId: parseInt(session.user.id)
//         }),
//       });

//       if (response.ok) {
//         setIsSaved(!isSaved);
//         toast.success(
//           isSaved 
//             ? 'Profile removed from saved!' 
//             : 'Profile saved!'
//         );
//       } else {
//         throw new Error('Failed to update saved profile');
//       }
//     } catch (error: any) {
//       toast.error(error.message);
//     } finally {
//       setIsSaveLoading(false);
//     }
//   };

//   const handleChange = (
//     e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
//   ) => {
//     const { name, value } = e.target;
//     setFormState(prev => ({
//       ...prev,
//       [name]: name === 'hobbies' ? value.split(',').map(h => h.trim()) : value
//     }));
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!profile) return;

//     setIsLoading(true);
//     try {
//       const response = await fetch(`/api/profiles/${profile.id}`, {
//         method: 'PUT',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(formState),
//       });

//       if (!response.ok) {
//         throw new Error('Failed to update profile');
//       }

//       const updatedProfile = await response.json();
//       setProfile(updatedProfile.profile);
//       setIsEditing(false);
//       toast.success('Profile updated successfully');
//     } catch (err: any) {
//       setError(err.message);
//       toast.error('Failed to update profile');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const calculateAge = (birthday: string | null) => {
//     if (!birthday) return 'Unknown';
//     return new Date().getFullYear() - new Date(birthday).getFullYear();
//   };

//   if (isLoading) {
//     return (
//       <Container className="py-4 text-center">
//         <Spinner animation="border" variant="primary" />
//         <p className="mt-2">Loading profile...</p>
//       </Container>
//     );
//   }

//   if (error) {
//     return (
//       <Container className="py-4">
//         <Alert variant="danger">{error}</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   if (!profile) {
//     return (
//       <Container className="py-4">
//         <Alert variant="warning">Profile not found</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   const mainPhoto = profile.photos?.find(p => p.isMain)?.url || '/default-profile.jpg';
//   const age = calculateAge(profile.birthday);
//   const proposalButtonConfig = getProposalButtonConfig();

//   return (
//     <Container className="py-4">
//       <div className="mb-4">
//         <BackButton />
//       </div>

//       <Row>
//         <Col lg={8}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Body>
//               <Row>
//                 <Col md={4} className="text-center mb-3 mb-md-0">
//                   <div className="position-relative" style={{ height: '300px' }}>
//                     <Image
//                       src={canViewPhotos() ? mainPhoto : '/default-profile.jpg'}
//                       alt={`${profile.user?.firstName}'s profile`}
//                       fill
//                       className="rounded object-cover"
//                       style={{ border: '1px solid #dee2e6' }}
//                     />
//                     {!canViewPhotos() && (
//                       <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-light bg-opacity-75">
//                         <div className="text-center p-3">
//                           <FaLock className="fs-1 mb-2" />
//                           <p className="mb-0">Photos are only visible to approved matches</p>
//                         </div>
//                       </div>
//                     )}
//                     {profile.maritalStatus && (
//                       <Badge bg="primary" className="position-absolute top-0 end-0 m-2">
//                         {profile.maritalStatus}
//                       </Badge>
//                     )}
//                   </div>
//                 </Col>
//                 <Col md={8}>
//                   <div className="d-flex justify-content-between align-items-start">
//                     <h2 className="mb-3">
//                       {profile.user?.firstName} {profile.user?.lastName}, {age}
//                     </h2>
//                     {!isEditing && session?.user?.id === profile.userId.toString() && (
//                       <Button 
//                         variant="outline-primary" 
//                         size="sm"
//                         onClick={() => setIsEditing(true)}
//                       >
//                         <FaEdit className="me-1" /> Edit
//                       </Button>
//                     )}
//                   </div>
                  
//                   <div className="d-flex flex-wrap gap-2 mb-3">
//                     {profile.religion && <Badge bg="primary">{profile.religion}</Badge>}
//                     {profile.caste && <Badge bg="secondary">{profile.caste}</Badge>}
//                     {profile.occupation && <Badge bg="success">{profile.occupation}</Badge>}
//                   </div>
                  
//                   <Row>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaVenusMars />}
//                           label="Gender"
//                           value={profile.sex}
//                           editing={isEditing}
//                           name="sex"
//                           onChange={handleChange}
//                           as="select"
//                           options={['Male', 'Female', 'Other']}
//                         />
//                         <ProfileDetailItem
//                           icon={<MdHeight />}
//                           label="Height"
//                           value={profile.height ? `${profile.height} cm` : null}
//                           editing={isEditing}
//                           name="height"
//                           onChange={handleChange}
//                           type="number"
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBirthdayCake />}
//                           label="Age"
//                           value={age.toString()}
//                           editing={false}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserGraduate />}
//                           label="Education"
//                           value={profile.education}
//                           editing={isEditing}
//                           name="education"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaMapMarkerAlt />}
//                           label="Location"
//                           value={profile.district}
//                           editing={isEditing}
//                           name="district"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBriefcase />}
//                           label="Occupation"
//                           value={profile.occupation}
//                           editing={isEditing}
//                           name="occupation"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaLanguage />}
//                           label="Mother Tongue"
//                           value={profile.motherTongue}
//                           editing={isEditing}
//                           name="motherTongue"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserTie />}
//                           label="Income"
//                           value={profile.annualIncome}
//                           editing={isEditing}
//                           name="annualIncome"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                   </Row>
//                 </Col>
//               </Row>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">About {profile.user?.firstName}</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={5}
//                   name="aboutMe"
//                   value={formState.aboutMe || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.aboutMe || 'No information provided'}</p>
//               )}
              
//               <h4 className="h6 mt-4">Hobbies & Interests</h4>
//               {isEditing ? (
//                 <Form.Control
//                   name="hobbies"
//                   value={formState.hobbies?.join(', ') || ''}
//                   onChange={handleChange}
//                   placeholder="Reading, Traveling, Sports"
//                 />
//               ) : (
//                 <div className="d-flex flex-wrap gap-2">
//                   {profile.hobbies?.length ? (
//                     profile.hobbies.map((hobby, index) => (
//                       <Badge key={index} bg="light" text="dark" className="border">
//                         {hobby}
//                       </Badge>
//                     ))
//                   ) : (
//                     <span>No hobbies listed</span>
//                   )}
//                 </div>
//               )}
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Family Details</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={3}
//                   name="familyDetails"
//                   value={formState.familyDetails || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.familyDetails || 'No family details provided'}</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>

//         <Col lg={4}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Actions</h3>
//             </Card.Header>
//             <Card.Body>
//               <div className="d-grid gap-2">
//                 {session?.user?.id !== profile.userId.toString() && (
//                   <>
//                     <Button 
//                       variant={isSaved ? "success" : "outline-primary"}
//                       onClick={handleSaveProfile}
//                       disabled={isSaveLoading}
//                     >
//                       <FaBookmark className="me-2" /> 
//                       {isSaveLoading ? 'Processing...' : 
//                       isSaved ? 'Profile Saved' : 'Save Profile'}
//                     </Button>
                    
//                     <Button 
//                       variant="outline-primary"
//                       onClick={() => setShowContactModal(true)}
//                     >
//                       <FaPhone className="me-2" /> Contact
//                     </Button>
                    
//                     <Button 
//                       variant={canSendMessage() ? "outline-success" : "outline-secondary"}
//                       disabled={!canSendMessage()}
//                       onClick={() => canSendMessage() && setShowMessageModal(true)}
//                     >
//                       <FaEnvelope className="me-2" /> 
//                       {canSendMessage() ? 'Send Message' : 'Send Message (Match Required)'}
//                     </Button>
                    
//                     <Button 
//                       variant={proposalButtonConfig.variant}
//                       disabled={proposalButtonConfig.disabled || proposalLoading}
//                       onClick={handleSendProposal}
//                     >
//                       {proposalButtonConfig.icon}
//                       {proposalLoading ? 'Sending...' : proposalButtonConfig.text}
//                     </Button>
//                   </>
//                 )}
//               </div>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Partner Preferences</h3>
//             </Card.Header>
//             <Card.Body>
//               {profile.preferences ? (
//                 <ul className="list-unstyled">
//                   <li className="mb-2">
//                     <FaVenusMars className="me-2 text-muted" />
//                     <strong>Age:</strong> {profile.preferences.ageRangeMin} - {profile.preferences.ageRangeMax} years
//                   </li>
//                   <li className="mb-2">
//                     <MdHeight className="me-2 text-muted" />
//                     <strong>Height:</strong> {profile.preferences.heightRangeMin} - {profile.preferences.heightRangeMax} cm
//                   </li>
//                   <li className="mb-2">
//                     <FaHome className="me-2 text-muted" />
//                     <strong>Religion:</strong> {profile.preferences.preferredReligion || 'No preference'}
//                   </li>
//                   <li className="mb-2">
//                     <GiFamilyHouse className="me-2 text-muted" />
//                     <strong>Caste:</strong> {profile.preferences.preferredCaste || 'No preference'}
//                   </li>
//                 </ul>
//               ) : (
//                 <p>No preferences specified</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>
//       </Row>

//       {isEditing && (
//         <div className="mt-4 d-flex justify-content-end gap-2">
//           <Button 
//             variant="outline-secondary" 
//             onClick={() => setIsEditing(false)}
//           >
//             Cancel
//           </Button>
//           <Button 
//             variant="primary" 
//             onClick={handleSubmit}
//             disabled={isLoading}
//           >
//             {isLoading ? 'Saving...' : 'Save Changes'}
//           </Button>
//         </div>
//       )}

//       <ContactModal 
//         show={showContactModal} 
//         onHide={() => setShowContactModal(false)} 
//         email={profile.user?.email || ''}
//       />

//       <MessageModal
//         show={showMessageModal}
//         onHide={() => setShowMessageModal(false)}
//         receiverName={`${profile.user?.firstName} ${profile.user?.lastName}`}
//         receiverId={profile.userId}
//       />
//     </Container>
//   );
// }

// function ProfileDetailItem({
//   icon,
//   label,
//   value,
//   editing = false,
//   name,
//   onChange,
//   type = 'text',
//   as,
//   options
// }: {
//   icon: React.ReactNode;
//   label: string;
//   value: string | null;
//   editing?: boolean;
//   name?: string;
//   onChange?: (e: any) => void;
//   type?: string;
//   as?: string;
//   options?: string[];
// }) {
//   if (!value && !editing) return null;

//   return (
//     <li className="mb-2 d-flex align-items-start">
//       <span className="me-2 text-muted" style={{ paddingTop: '2px' }}>{icon}</span>
//       <div className="flex-grow-1">
//         <strong>{label}:</strong>{' '}
//         {editing ? (
//           as === 'select' ? (
//             <Form.Select
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             >
//               <option value="">Select {label}</option>
//               {options?.map(opt => (
//                 <option key={opt} value={opt}>{opt}</option>
//               ))}
//             </Form.Select>
//           ) : (
//             <Form.Control
//               type={type}
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             />
//           )
//         ) : (
//           <span>{value || 'Not specified'}</span>
//         )}
//       </div>
//     </li>
//   );
// }

// function ContactModal({
//   show,
//   onHide,
//   email
// }: {
//   show: boolean;
//   onHide: () => void;
//   email: string;
// }) {
//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Contact Information</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <p>To protect privacy, contact details are only shared with mutual matches.</p>
//         {email && (
//           <Alert variant="info">
//             <p className="mb-1"><strong>Email:</strong> {email}</p>
//           </Alert>
//         )}
//         <p>To view complete contact details, please send an interest request.</p>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Close
//         </Button>
//         <Button variant="primary">Send Interest Request</Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }

// function MessageModal({
//   show,
//   onHide,
//   receiverName,
//   receiverId
// }: {
//   show: boolean;
//   onHide: () => void;
//   receiverName: string;
//   receiverId: number;
// }) {
//   const [message, setMessage] = useState('');
//   const [isSending, setIsSending] = useState(false);

//   const handleSendMessage = async () => {
//     if (!message.trim()) return;
    
//     setIsSending(true);
//     try {
//       // Add your message sending API call here
//       const response = await fetch('/api/messages/send', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           receiverId,
//           message: message.trim()
//         })
//       });

//       if (response.ok) {
//         toast.success('Message sent successfully!');
//         setMessage('');
//         onHide();
//       } else {
//         throw new Error('Failed to send message');
//       }
//     } catch (error) {
//       toast.error('Failed to send message');
//     } finally {
//       setIsSending(false);
//     }
//   };

//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Send Message to {receiverName}</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <Form.Group>
//           <Form.Label>Your Message</Form.Label>
//           <Form.Control
//             as="textarea"
//             rows={4}
//             value={message}
//             onChange={(e) => setMessage(e.target.value)}
//             placeholder="Type your message here..."
//             maxLength={500}
//           />
//           <Form.Text className="text-muted">
//             {message.length}/500 characters
//           </Form.Text>
//         </Form.Group>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Cancel
//         </Button>
//         <Button 
//           variant="primary" 
//           onClick={handleSendMessage}
//           disabled={!message.trim() || isSending}
//         >
//           {isSending ? 'Sending...' : 'Send Message'}
//         </Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }

// 'use client'

// import { useState, useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { useSession } from 'next-auth/react';
// import { 
//   FaHeart, 
//   FaPhone, 
//   FaEnvelope, 
//   FaMapMarkerAlt, 
//   FaUserGraduate, 
//   FaBriefcase, 
//   FaLanguage, 
//   FaVenusMars,
//   FaBirthdayCake,
//   FaUserTie,
//   FaHome,
//   FaEdit,
//   FaLock
// } from 'react-icons/fa';
// import { GiFamilyHouse } from 'react-icons/gi';
// import { MdHeight } from 'react-icons/md';
// import { Form, Button, Container, Alert, Card, Row, Col, Badge, Modal, Spinner } from 'react-bootstrap';
// import BackButton from '@/components/ui/BackButton';
// import SendProposalButton from '@/components/proposals/SendProposalButton';
// import { toast } from 'react-hot-toast';
// import Image from 'next/image';

// interface Profile {
//   id: number;
//   userId: number;
//   sex: string | null;
//   birthday: string | null;
//   district: string | null;
//   familyDetails: string | null;
//   hobbies: string[] | null;
//   expectations: string | null;
//   education: string | null;
//   occupation: string | null;
//   religion: string | null;
//   caste: string | null;
//   height: number | null;
//   maritalStatus: string | null;
//   motherTongue: string | null;
//   annualIncome: string | null;
//   aboutMe: string | null;
//   photos: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
//   preferences?: {
//     ageRangeMin: number;
//     ageRangeMax: number;
//     heightRangeMin: number;
//     heightRangeMax: number;
//     preferredReligion: string;
//     preferredCaste: string;
//   } | null;
//   user?: {
//     id: number;
//     firstName: string | null;
//     lastName: string | null;
//     email: string | null;
//     isVerified: boolean | null;
//     role: 'ADMIN' | 'USER';
//   };
// }

// export default function ProfilePage({ params }: { params: { id: string } }) {
//   const router = useRouter();
//   const { data: session } = useSession();
//   const [profile, setProfile] = useState<Profile | null>(null);
//   const [formState, setFormState] = useState<Partial<Profile>>({});
//   const [isEditing, setIsEditing] = useState(false);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [showContactModal, setShowContactModal] = useState(false);
//   const [isShortlisted, setIsShortlisted] = useState(false);
//   const [isShortlistLoading, setIsShortlistLoading] = useState(false);
//   const [proposalStatus, setProposalStatus] = useState<string | null>(null);

//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         setIsLoading(true);
        
//         // Fetch profile data
//         const profileResponse = await fetch(`/api/profiles/${params.id}`);
//         if (!profileResponse.ok) {
//           throw new Error(profileResponse.status === 404 
//             ? 'Profile not found' 
//             : 'Failed to fetch profile');
//         }
//         const profileData = await profileResponse.json();
        
//         if (!profileData.profile) {
//           throw new Error('Invalid profile data');
//         }

//         setProfile(profileData.profile);
//         setFormState(profileData.profile);
        
//         // Check shortlist status
//         await checkIfShortlisted(profileData.profile.id);
        
//         // Check proposal status if logged in
//         if (session?.user?.id) {
//           const statusResponse = await fetch(
//             `/api/proposals/status?receiverId=${profileData.profile.userId}`
//           );
//           if (statusResponse.ok) {
//             const statusData = await statusResponse.json();
//             setProposalStatus(statusData.status);
//           }
//         }
//       } catch (err: any) {
//         setError(err.message);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     fetchData();
//   }, [params.id, session?.user?.id]);

//   const checkIfShortlisted = async (profileId: number) => {
//     try {
//       const response = await fetch(`/api/shortlists/check?profileId=${profileId}`);
//       if (response.ok) {
//         const data = await response.json();
//         setIsShortlisted(data.isShortlisted);
//       }
//     } catch (error) {
//       console.error('Error checking shortlist status:', error);
//     }
//   };

//   const canViewPhotos = () => {
//     if (!profile) return false;
//     return (
//       session?.user?.role === 'ADMIN' || 
//       proposalStatus === 'APPROVED' || 
//       profile.userId === parseInt(session?.user?.id || '0')
//     );
//   };

//   const handleShortlist = async () => {
//     if (!profile || isShortlistLoading) return;

//     setIsShortlistLoading(true);
//     try {
//       const method = isShortlisted ? 'DELETE' : 'POST';
//       const response = await fetch('/api/shortlists', {
//         method,
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ profileId: profile.id }),
//       });

//       if (response.ok) {
//         setIsShortlisted(!isShortlisted);
//         toast.success(
//           isShortlisted 
//             ? 'Removed from shortlist' 
//             : 'Added to shortlist'
//         );
//       } else {
//         throw new Error('Failed to update shortlist');
//       }
//     } catch (error: any) {
//       toast.error(error.message);
//     } finally {
//       setIsShortlistLoading(false);
//     }
//   };

//   const handleChange = (
//     e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
//   ) => {
//     const { name, value } = e.target;
//     setFormState(prev => ({
//       ...prev,
//       [name]: name === 'hobbies' ? value.split(',').map(h => h.trim()) : value
//     }));
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!profile) return;

//     setIsLoading(true);
//     try {
//       const response = await fetch(`/api/profiles/${profile.id}`, {
//         method: 'PUT',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(formState),
//       });

//       if (!response.ok) {
//         throw new Error('Failed to update profile');
//       }

//       const updatedProfile = await response.json();
//       setProfile(updatedProfile.profile);
//       setIsEditing(false);
//       toast.success('Profile updated successfully');
//     } catch (err: any) {
//       setError(err.message);
//       toast.error('Failed to update profile');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const calculateAge = (birthday: string | null) => {
//     if (!birthday) return 'Unknown';
//     return new Date().getFullYear() - new Date(birthday).getFullYear();
//   };

//   if (isLoading) {
//     return (
//       <Container className="py-4 text-center">
//         <Spinner animation="border" variant="primary" />
//         <p className="mt-2">Loading profile...</p>
//       </Container>
//     );
//   }

//   if (error) {
//     return (
//       <Container className="py-4">
//         <Alert variant="danger">{error}</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   if (!profile) {
//     return (
//       <Container className="py-4">
//         <Alert variant="warning">Profile not found</Alert>
//         <BackButton />
//       </Container>
//     );
//   }

//   const mainPhoto = profile.photos?.find(p => p.isMain)?.url || '/default-profile.jpg';
//   const age = calculateAge(profile.birthday);

//   return (
//     <Container className="py-4">
//       <div className="mb-4">
//         <BackButton />
//       </div>

//       <Row>
//         <Col lg={8}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Body>
//               <Row>
//                 <Col md={4} className="text-center mb-3 mb-md-0">
//                   <div className="position-relative" style={{ height: '300px' }}>
//                     <Image
//                       src={canViewPhotos() ? mainPhoto : '/default-profile.jpg'}
//                       alt={`${profile.user?.firstName}'s profile`}
//                       fill
//                       className="rounded object-cover"
//                       style={{ border: '1px solid #dee2e6' }}
//                     />
//                     {!canViewPhotos() && (
//                       <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-light bg-opacity-75">
//                         <div className="text-center p-3">
//                           <FaLock className="fs-1 mb-2" />
//                           <p className="mb-0">Photos are only visible to approved matches</p>
//                         </div>
//                       </div>
//                     )}
//                     {profile.maritalStatus && (
//                       <Badge bg="primary" className="position-absolute top-0 end-0 m-2">
//                         {profile.maritalStatus}
//                       </Badge>
//                     )}
//                   </div>
//                 </Col>
//                 <Col md={8}>
//                   <div className="d-flex justify-content-between align-items-start">
//                     <h2 className="mb-3">
//                       {profile.user?.firstName} {profile.user?.lastName}, {age}
//                     </h2>
//                     {!isEditing && session?.user?.id === profile.userId.toString() && (
//                       <Button 
//                         variant="outline-primary" 
//                         size="sm"
//                         onClick={() => setIsEditing(true)}
//                       >
//                         <FaEdit className="me-1" /> Edit
//                       </Button>
//                     )}
//                   </div>
                  
//                   <div className="d-flex flex-wrap gap-2 mb-3">
//                     {profile.religion && <Badge bg="primary">{profile.religion}</Badge>}
//                     {profile.caste && <Badge bg="secondary">{profile.caste}</Badge>}
//                     {profile.occupation && <Badge bg="success">{profile.occupation}</Badge>}
//                   </div>
                  
//                   <Row>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaVenusMars />}
//                           label="Gender"
//                           value={profile.sex}
//                           editing={isEditing}
//                           name="sex"
//                           onChange={handleChange}
//                           as="select"
//                           options={['Male', 'Female', 'Other']}
//                         />
//                         <ProfileDetailItem
//                           icon={<MdHeight />}
//                           label="Height"
//                           value={profile.height ? `${profile.height} cm` : null}
//                           editing={isEditing}
//                           name="height"
//                           onChange={handleChange}
//                           type="number"
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBirthdayCake />}
//                           label="Age"
//                           value={age.toString()}
//                           editing={false}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserGraduate />}
//                           label="Education"
//                           value={profile.education}
//                           editing={isEditing}
//                           name="education"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                     <Col md={6}>
//                       <ul className="list-unstyled">
//                         <ProfileDetailItem
//                           icon={<FaMapMarkerAlt />}
//                           label="Location"
//                           value={profile.district}
//                           editing={isEditing}
//                           name="district"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaBriefcase />}
//                           label="Occupation"
//                           value={profile.occupation}
//                           editing={isEditing}
//                           name="occupation"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaLanguage />}
//                           label="Mother Tongue"
//                           value={profile.motherTongue}
//                           editing={isEditing}
//                           name="motherTongue"
//                           onChange={handleChange}
//                         />
//                         <ProfileDetailItem
//                           icon={<FaUserTie />}
//                           label="Income"
//                           value={profile.annualIncome}
//                           editing={isEditing}
//                           name="annualIncome"
//                           onChange={handleChange}
//                         />
//                       </ul>
//                     </Col>
//                   </Row>
//                 </Col>
//               </Row>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">About {profile.user?.firstName}</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={5}
//                   name="aboutMe"
//                   value={formState.aboutMe || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.aboutMe || 'No information provided'}</p>
//               )}
              
//               <h4 className="h6 mt-4">Hobbies & Interests</h4>
//               {isEditing ? (
//                 <Form.Control
//                   name="hobbies"
//                   value={formState.hobbies?.join(', ') || ''}
//                   onChange={handleChange}
//                   placeholder="Reading, Traveling, Sports"
//                 />
//               ) : (
//                 <div className="d-flex flex-wrap gap-2">
//                   {profile.hobbies?.length ? (
//                     profile.hobbies.map((hobby, index) => (
//                       <Badge key={index} bg="light" text="dark" className="border">
//                         {hobby}
//                       </Badge>
//                     ))
//                   ) : (
//                     <span>No hobbies listed</span>
//                   )}
//                 </div>
//               )}
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Family Details</h3>
//             </Card.Header>
//             <Card.Body>
//               {isEditing ? (
//                 <Form.Control
//                   as="textarea"
//                   rows={3}
//                   name="familyDetails"
//                   value={formState.familyDetails || ''}
//                   onChange={handleChange}
//                 />
//               ) : (
//                 <p>{profile.familyDetails || 'No family details provided'}</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>

//         <Col lg={4}>
//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Actions</h3>
//             </Card.Header>
//             <Card.Body>
//               <div className="d-grid gap-2">
//                 {session?.user?.id !== profile.userId.toString() && (
//                   <>
//                     <Button 
//                       variant={isShortlisted ? "danger" : "outline-danger"}
//                       onClick={handleShortlist}
//                       disabled={isShortlistLoading}
//                     >
//                       <FaHeart className="me-2" /> 
//                       {isShortlistLoading ? 'Processing...' : 
//                       isShortlisted ? 'Shortlisted' : 'Shortlist'}
//                     </Button>
//                     <Button 
//                       variant="outline-primary"
//                       onClick={() => setShowContactModal(true)}
//                     >
//                       <FaPhone className="me-2" /> Contact
//                     </Button>
//                     <Button variant="outline-secondary">
//                       <FaEnvelope className="me-2" /> Send Message
//                     </Button>
//                   </>
//                 )}
//               </div>
//             </Card.Body>
//           </Card>

//           <Card className="mb-4 shadow-sm">
//             <Card.Header className="bg-light">
//               <h3 className="h5 mb-0">Partner Preferences</h3>
//             </Card.Header>
//             <Card.Body>
//               {profile.preferences ? (
//                 <ul className="list-unstyled">
//                   <li className="mb-2">
//                     <FaVenusMars className="me-2 text-muted" />
//                     <strong>Age:</strong> {profile.preferences.ageRangeMin} - {profile.preferences.ageRangeMax} years
//                   </li>
//                   <li className="mb-2">
//                     <MdHeight className="me-2 text-muted" />
//                     <strong>Height:</strong> {profile.preferences.heightRangeMin} - {profile.preferences.heightRangeMax} cm
//                   </li>
//                   <li className="mb-2">
//                     <FaHome className="me-2 text-muted" />
//                     <strong>Religion:</strong> {profile.preferences.preferredReligion || 'No preference'}
//                   </li>
//                   <li className="mb-2">
//                     <GiFamilyHouse className="me-2 text-muted" />
//                     <strong>Caste:</strong> {profile.preferences.preferredCaste || 'No preference'}
//                   </li>
//                 </ul>
//               ) : (
//                 <p>No preferences specified</p>
//               )}
//             </Card.Body>
//           </Card>
//         </Col>
//       </Row>

//       {isEditing && (
//         <div className="mt-4 d-flex justify-content-end gap-2">
//           <Button 
//             variant="outline-secondary" 
//             onClick={() => setIsEditing(false)}
//           >
//             Cancel
//           </Button>
//           <Button 
//             variant="primary" 
//             onClick={handleSubmit}
//             disabled={isLoading}
//           >
//             {isLoading ? 'Saving...' : 'Save Changes'}
//           </Button>
//         </div>
//       )}

//       {session?.user?.id !== profile.userId.toString() && (
//         <div className="mt-4 d-flex justify-content-between">
//           <SendProposalButton receiverId={profile.userId} />
//         </div>
//       )}

//       <ContactModal 
//         show={showContactModal} 
//         onHide={() => setShowContactModal(false)} 
//         email={profile.user?.email || ''}
//       />
//     </Container>
//   );
// }

// function ProfileDetailItem({
//   icon,
//   label,
//   value,
//   editing = false,
//   name,
//   onChange,
//   type = 'text',
//   as,
//   options
// }: {
//   icon: React.ReactNode;
//   label: string;
//   value: string | null;
//   editing?: boolean;
//   name?: string;
//   onChange?: (e: any) => void;
//   type?: string;
//   as?: string;
//   options?: string[];
// }) {
//   if (!value && !editing) return null;

//   return (
//     <li className="mb-2 d-flex align-items-start">
//       <span className="me-2 text-muted" style={{ paddingTop: '2px' }}>{icon}</span>
//       <div className="flex-grow-1">
//         <strong>{label}:</strong>{' '}
//         {editing ? (
//           as === 'select' ? (
//             <Form.Select
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             >
//               <option value="">Select {label}</option>
//               {options?.map(opt => (
//                 <option key={opt} value={opt}>{opt}</option>
//               ))}
//             </Form.Select>
//           ) : (
//             <Form.Control
//               type={type}
//               name={name}
//               value={value || ''}
//               onChange={onChange}
//               className="mt-1"
//             />
//           )
//         ) : (
//           <span>{value || 'Not specified'}</span>
//         )}
//       </div>
//     </li>
//   );
// }

// function ContactModal({
//   show,
//   onHide,
//   email
// }: {
//   show: boolean;
//   onHide: () => void;
//   email: string;
// }) {
//   return (
//     <Modal show={show} onHide={onHide}>
//       <Modal.Header closeButton>
//         <Modal.Title>Contact Information</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <p>To protect privacy, contact details are only shared with mutual matches.</p>
//         {email && (
//           <Alert variant="info">
//             <p className="mb-1"><strong>Email:</strong> {email}</p>
//           </Alert>
//         )}
//         <p>To view complete contact details, please send an interest request.</p>
//       </Modal.Body>
//       <Modal.Footer>
//         <Button variant="secondary" onClick={onHide}>
//           Close
//         </Button>
//         <Button variant="primary">Send Interest Request</Button>
//       </Modal.Footer>
//     </Modal>
//   );
// }
