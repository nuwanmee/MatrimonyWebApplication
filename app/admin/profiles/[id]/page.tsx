
'use client'

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
  FaBookmark
} from 'react-icons/fa';
import { GiFamilyHouse } from 'react-icons/gi';
import { MdHeight } from 'react-icons/md';
import { Form, Button, Container, Alert, Card, Row, Col, Badge, Modal, Spinner } from 'react-bootstrap';
import BackButton from '@/components/ui/BackButton';
import { toast } from 'react-hot-toast';
import Image from 'next/image';
import useProposalStore from '@/store/proposalStore';

interface Profile {
  id: number;
  userId: number;
  sex: string | null;
  birthday: string | null;
  district: string | null;
  familyDetails: string | null;
  hobbies: string[] | null;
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
  photos: {
    id: number;
    url: string;
    isMain: boolean;
    isApproved: boolean;
  }[];
  preferences?: {
    ageRangeMin: number;
    ageRangeMax: number;
    heightRangeMin: number;
    heightRangeMax: number;
    preferredReligion: string;
    preferredCaste: string;
  } | null;
  user?: {
    id: number;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    isVerified: boolean | null;
    role: 'ADMIN' | 'USER';
  };
}

export default function ProfilePage({ params }: { params: { id: string } }) {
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

  // Zustand store
  const { 
    sentProposals, 
    sendProposal, 
    fetchUserProposals, 
    isLoading: proposalLoading 
  } = useProposalStore();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // Fetch profile data
        const profileResponse = await fetch(`/api/profiles/${params.id}`);
        if (!profileResponse.ok) {
          throw new Error(profileResponse.status === 404 
            ? 'Profile not found' 
            : 'Failed to fetch profile');
        }
        const profileData = await profileResponse.json();
        
        if (!profileData.profile) {
          throw new Error('Invalid profile data');
        }

        setProfile(profileData.profile);
        setFormState(profileData.profile);
        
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
  }, [params.id, session?.user?.id, fetchUserProposals]);

  const checkIfProfileSaved = async (profileId: number) => {
    if (!session?.user?.id || session.user.id === profile?.userId.toString()) return;

    try {
      const response = await fetch(`/api/saved-profiles/check?profileId=${profileId}`);
      if (response.ok) {
        const data = await response.json();
        setIsSaved(data.isSaved);
      }
    } catch (error) {
      console.error('Error checking saved profile status:', error);
    }
  };

  // Get proposal status for current profile
  const getProposalStatus = () => {
    if (!profile || !session?.user?.id) return null;
    
    const proposal = sentProposals.find(
      p => p.receiverId === profile.userId
    );
    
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
      await sendProposal(
        parseInt(session.user.id), 
        profile.userId, 
        'I am interested in your profile'
      );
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
          icon: <FaPaperPlane className="me-2" />
        };
      case 'ACCEPTED':
        return {
          text: 'Accepted',
          variant: 'success',
          disabled: true,
          icon: <FaCheck className="me-2" />
        };
      case 'REJECTED':
        return {
          text: 'Rejected',
          variant: 'danger',
          disabled: true,
          icon: <FaTimes className="me-2" />
        };
      default:
        return {
          text: 'Send Proposal',
          variant: 'primary',
          disabled: false,
          icon: <FaPaperPlane className="me-2" />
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
          userId: parseInt(session.user.id)
        }),
      });

      if (response.ok) {
        setIsSaved(!isSaved);
        toast.success(
          isSaved 
            ? 'Profile removed from saved!' 
            : 'Profile saved!'
        );
      } else {
        throw new Error('Failed to update saved profile');
      }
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
      [name]: name === 'hobbies' ? value.split(',').map(h => h.trim()) : value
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
        body: JSON.stringify(formState),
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
                      <Button 
                        variant="outline-primary" 
                        size="sm"
                        onClick={() => setIsEditing(true)}
                      >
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
                  value={formState.hobbies?.join(', ') || ''}
                  onChange={handleChange}
                  placeholder="Reading, Traveling, Sports"
                />
              ) : (
                <div className="d-flex flex-wrap gap-2">
                  {profile.hobbies?.length ? (
                    profile.hobbies.map((hobby, index) => (
                      <Badge key={index} bg="light" text="dark" className="border">
                        {hobby}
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
                      variant={isSaved ? "success" : "outline-primary"}
                      onClick={handleSaveProfile}
                      disabled={isSaveLoading}
                    >
                      <FaBookmark className="me-2" /> 
                      {isSaveLoading ? 'Processing...' : 
                      isSaved ? 'Profile Saved' : 'Save Profile'}
                    </Button>
                    
                    <Button 
                      variant="outline-primary"
                      onClick={() => setShowContactModal(true)}
                    >
                      <FaPhone className="me-2" /> Contact
                    </Button>
                    
                    <Button 
                      variant={canSendMessage() ? "outline-success" : "outline-secondary"}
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
                    <strong>Age:</strong> {profile.preferences.ageRangeMin} - {profile.preferences.ageRangeMax} years
                  </li>
                  <li className="mb-2">
                    <MdHeight className="me-2 text-muted" />
                    <strong>Height:</strong> {profile.preferences.heightRangeMin} - {profile.preferences.heightRangeMax} cm
                  </li>
                  <li className="mb-2">
                    <FaHome className="me-2 text-muted" />
                    <strong>Religion:</strong> {profile.preferences.preferredReligion || 'No preference'}
                  </li>
                  <li className="mb-2">
                    <GiFamilyHouse className="me-2 text-muted" />
                    <strong>Caste:</strong> {profile.preferences.preferredCaste || 'No preference'}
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
          <Button 
            variant="outline-secondary" 
            onClick={() => setIsEditing(false)}
          >
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      )}

      <ContactModal 
        show={showContactModal} 
        onHide={() => setShowContactModal(false)} 
        email={profile.user?.email || ''}
      />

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
  options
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
      <span className="me-2 text-muted" style={{ paddingTop: '2px' }}>{icon}</span>
      <div className="flex-grow-1">
        <strong>{label}:</strong>{' '}
        {editing ? (
          as === 'select' ? (
            <Form.Select
              name={name}
              value={value || ''}
              onChange={onChange}
              className="mt-1"
            >
              <option value="">Select {label}</option>
              {options?.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </Form.Select>
          ) : (
            <Form.Control
              type={type}
              name={name}
              value={value || ''}
              onChange={onChange}
              className="mt-1"
            />
          )
        ) : (
          <span>{value || 'Not specified'}</span>
        )}
      </div>
    </li>
  );
}

function ContactModal({
  show,
  onHide,
  email
}: {
  show: boolean;
  onHide: () => void;
  email: string;
}) {
  return (
    <Modal show={show} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>Contact Information</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>To protect privacy, contact details are only shared with mutual matches.</p>
        {email && (
          <Alert variant="info">
            <p className="mb-1"><strong>Email:</strong> {email}</p>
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
  receiverId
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
      // Add your message sending API call here
      const response = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId,
          message: message.trim()
        })
      });

      if (response.ok) {
        toast.success('Message sent successfully!');
        setMessage('');
        onHide();
      } else {
        throw new Error('Failed to send message');
      }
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
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your message here..."
            maxLength={500}
          />
          <Form.Text className="text-muted">
            {message.length}/500 characters
          </Form.Text>
        </Form.Group>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Cancel
        </Button>
        <Button 
          variant="primary" 
          onClick={handleSendMessage}
          disabled={!message.trim() || isSending}
        >
          {isSending ? 'Sending...' : 'Send Message'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
