'use client';

import { useState, useRef, ChangeEvent } from 'react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import { FaTrash, FaUpload, FaSave } from 'react-icons/fa';
import { Button, Form, Alert, Spinner } from 'react-bootstrap';
import { toast } from 'react-hot-toast';
import { useProfileStore } from '@/store/profileStore';

type Profile = {
  id?: number;
  userId?: number;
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
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  twitterUrl?: string | null;
  linkedinUrl?: string | null;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  isActive?: boolean;
  photos?: {
    id: number;
    url: string;
    isMain: boolean;
    isApproved: boolean;
  }[];
};

export default function ProfileForm({ profile }: { profile?: Profile }) {
  const { data: session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [photos, setPhotos] = useState(profile?.photos || []);
  const [formData, setFormData] = useState<Omit<Profile, 'photos' | 'status' | 'isActive'>>({
    familyDetails: profile?.familyDetails || '',
    hobbies: profile?.hobbies || '',
    expectations: profile?.expectations || '',
    education: profile?.education || '',
    occupation: profile?.occupation || '',
    religion: profile?.religion || '',
    caste: profile?.caste || '',
    height: profile?.height || null,
    maritalStatus: profile?.maritalStatus || '',
    motherTongue: profile?.motherTongue || '',
    annualIncome: profile?.annualIncome || '',
    aboutMe: profile?.aboutMe || '',
    sex: profile?.sex || null,
    birthday: profile?.birthday || '',
    district: profile?.district || '',
    facebookUrl: profile?.facebookUrl || '',
    instagramUrl: profile?.instagramUrl || '',
    twitterUrl: profile?.twitterUrl || '',
    linkedinUrl: profile?.linkedinUrl || '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { addProfile, updateProfile } = useProfileStore();

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      toast.error('No files selected');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      const validFiles = Array.from(files).filter(file => {
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name}: Only image files allowed`);
          return false;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name}: File must be <5MB`);
          return false;
        }
        return true;
      });

      if (validFiles.length === 0) {
        toast.error('No valid files to upload');
        return;
      }

      validFiles.forEach(file => {
        formData.append('files', file);
      });

      const response = await fetch('/api/profile/photos/upload', {
        method: 'POST',
        body: formData,
      });

      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        let errorMessage = 'Failed to upload photos';
        if (Array.isArray(responseData?.details)) {
          errorMessage = responseData.details.join('\n');
        } else if (typeof responseData?.details === 'string') {
          errorMessage = responseData.details;
        } else if (responseData?.error) {
          errorMessage = responseData.error;
        } else if (responseData?.message) {
          errorMessage = responseData.message;
        }
        throw new Error(errorMessage);
      }

      if (!responseData.photos) {
        throw new Error('Invalid response from server');
      }

      setPhotos(prev => [...prev, ...responseData.photos]);
      toast.success('Photos uploaded successfully');
    } catch (error: any) {
      console.error('Upload error:', error);
      const displayError = error.message || 'Failed to upload photos';
      setError(displayError);
      toast.error(displayError);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSetMainPhoto = async (photoId: number) => {
    try {
      const response = await fetch('/api/profile/photos/main', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoId }),
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData?.error || 'Failed to set main photo');
      }

      const updatedPhotos = photos.map(photo => ({
        ...photo,
        isMain: photo.id === photoId,
      }));
      setPhotos(updatedPhotos);
      toast.success('Main photo updated');
    } catch (error: any) {
      console.error('Error setting main photo:', error);
      toast.error(error.message || 'Failed to set main photo');
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    if (!confirm('Are you sure you want to delete this photo?')) return;

    try {
      const response = await fetch(`/api/profile/photos/${photoId}`, {
        method: 'DELETE',
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData?.error || 'Failed to delete photo');
      }

      setPhotos(photos.filter(photo => photo.id !== photoId));
      toast.success('Photo deleted');
    } catch (error: any) {
      console.error('Error deleting photo:', error);
      toast.error(error.message || 'Failed to delete photo');
    }
  };

  const validateUrl = (url: string): string | null => {
    if (!url) return null;
    try {
      new URL(url);
      return url;
    } catch {
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    // Client-side validation
    if (!formData.sex || !formData.birthday || !formData.district) {
      setError('Please fill in all required fields (Sex, Birthday, District)');
      setIsSubmitting(false);
      toast.error('Please fill in all required fields');
      return;
    }

    // Validate social media URLs
    const validatedFormData = {
      ...formData,
      facebookUrl: validateUrl(formData.facebookUrl || ''),
      instagramUrl: validateUrl(formData.instagramUrl || ''),
      twitterUrl: validateUrl(formData.twitterUrl || ''),
      linkedinUrl: validateUrl(formData.linkedinUrl || ''),
      height: formData.height ? parseFloat(formData.height.toString()) : null,
      familyDetails: formData.familyDetails || null,
      hobbies: formData.hobbies || null,
      expectations: formData.expectations || null,
      education: formData.education || null,
      occupation: formData.occupation || null,
      religion: formData.religion || null,
      caste: formData.caste || null,
      maritalStatus: formData.maritalStatus || null,
      motherTongue: formData.motherTongue || null,
      annualIncome: formData.annualIncome || null,
      aboutMe: formData.aboutMe || null,
      status: 'PENDING', // Always set to PENDING on user save
    };

    // Check for invalid URLs
    const socialMediaFields = ['facebookUrl', 'instagramUrl', 'twitterUrl', 'linkedinUrl'];
    const invalidUrls = socialMediaFields.filter(
      field => formData[field] && validatedFormData[field] === null
    );
    if (invalidUrls.length > 0) {
      setError(`Invalid URLs provided for: ${invalidUrls.join(', ')}`);
      setIsSubmitting(false);
      toast.error('Please provide valid URLs for social media links');
      return;
    }

    try {
      const response = await fetch('/api/profile', {
        method: profile?.id ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validatedFormData),
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData?.error || responseData?.details || 'Failed to save profile');
      }

      // Update Zustand store
      const updatedProfile = {
        ...responseData,
        id: responseData.id.toString(),
        profileId: responseData.id.toString(),
        photos: photos,
        status: 'PENDING',
        isActive: responseData.isActive || false,
      };

      if (profile?.id) {
        updateProfile(profile.id.toString(), updatedProfile);
      } else {
        addProfile(updatedProfile);
      }

      toast.success('Profile saved successfully');
      window.location.reload();
    } catch (error: any) {
      console.error('Save error:', error);
      const errorMessage = error.message || 'Failed to save profile';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value === '' ? '' : value,
    }));
  };

  const calculateAge = (birthday: string | null | undefined) => {
    if (!birthday) return '';
    const birthDate = new Date(birthday);
    const diff = Date.now() - birthDate.getTime();
    const ageDate = new Date(diff);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  return (
    <form onSubmit={handleSubmit} className="card shadow-sm">
      <div className="card-header bg-primary text-white">
        <h4 className="mb-0">Edit Profile</h4>
      </div>

      <div className="card-body">
        {error && <Alert variant="danger">{error}</Alert>}

        <div className="row g-3">
          {/* Basic Information Section */}
          <div className="col-12">
            <h5 className="text-primary border-bottom pb-2">Basic Information</h5>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Sex*</Form.Label>
              <Form.Select
                name="sex"
                value={formData.sex || ''}
                onChange={handleInputChange}
                required
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </Form.Select>
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Birthday*</Form.Label>
              <Form.Control
                type="date"
                name="birthday"
                value={formData.birthday || ''}
                onChange={handleInputChange}
                max={new Date().toISOString().split('T')[0]}
                required
              />
              {formData.birthday && (
                <Form.Text className="text-muted">
                  Age: {calculateAge(formData.birthday)} years
                </Form.Text>
              )}
            </Form.Group>
          </div>

          <div className="col-12">
            <Form.Group>
              <Form.Label>District*</Form.Label>
              <Form.Control
                type="text"
                name="district"
                value={formData.district || ''}
                onChange={handleInputChange}
                required
              />
            </Form.Group>
          </div>

          {/* Personal Details Section */}
          <div className="col-12 mt-4">
            <h5 className="text-primary border-bottom pb-2">Personal Details</h5>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Height (cm)</Form.Label>
              <Form.Control
                type="number"
                name="height"
                value={formData.height ?? ''}
                onChange={handleInputChange}
                min="100"
                max="250"
                step="0.1"
              />
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Marital Status</Form.Label>
              <Form.Select
                name="maritalStatus"
                value={formData.maritalStatus || ''}
                onChange={handleInputChange}
              >
                <option value="">Select Status</option>
                <option value="Single">Single</option>
                <option value="Separated">Separated</option>
                <option value="Divorced">Divorced</option>
                <option value="Widowed">Widowed</option>
              </Form.Select>
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Religion</Form.Label>
              <Form.Control
                type="text"
                name="religion"
                value={formData.religion || ''}
                onChange={handleInputChange}
                placeholder="Your religion"
              />
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Caste</Form.Label>
              <Form.Control
                type="text"
                name="caste"
                value={formData.caste || ''}
                onChange={handleInputChange}
                placeholder="Your caste"
              />
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Mother Tongue</Form.Label>
              <Form.Control
                type="text"
                name="motherTongue"
                value={formData.motherTongue || ''}
                onChange={handleInputChange}
                placeholder="Your mother tongue"
              />
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Annual Income</Form.Label>
              <Form.Control
                type="text"
                name="annualIncome"
                value={formData.annualIncome || ''}
                onChange={handleInputChange}
                placeholder="Your annual income"
              />
            </Form.Group>
          </div>

          <div className="col-12">
            <Form.Group>
              <Form.Label>About Me</Form.Label>
              <Form.Control
                as="textarea"
                name="aboutMe"
                value={formData.aboutMe || ''}
                onChange={handleInputChange}
                rows={4}
                placeholder="Describe yourself..."
              />
            </Form.Group>
          </div>

          <div className="col-12">
            <Form.Group>
              <Form.Label>Hobbies & Interests</Form.Label>
              <Form.Control
                as="textarea"
                name="hobbies"
                value={formData.hobbies || ''}
                onChange={handleInputChange}
                rows={2}
                placeholder="Reading, Traveling, Sports (comma separated)"
              />
            </Form.Group>
          </div>

          <div className="col-12">
            <Form.Group>
              <Form.Label>Family Details</Form.Label>
              <Form.Control
                as="textarea"
                name="familyDetails"
                value={formData.familyDetails || ''}
                onChange={handleInputChange}
                rows={2}
                placeholder="Details about your family"
              />
            </Form.Group>
          </div>

          <div className="col-12">
            <Form.Group>
              <Form.Label>Expectations</Form.Label>
              <Form.Control
                as="textarea"
                name="expectations"
                value={formData.expectations || ''}
                onChange={handleInputChange}
                rows={2}
                placeholder="Your expectations"
              />
            </Form.Group>
          </div>

          {/* Social Media Links Section */}
          <div className="col-12 mt-4">
            <h5 className="text-primary border-bottom pb-2">Social Media Links</h5>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Facebook URL</Form.Label>
              <Form.Control
                type="url"
                name="facebookUrl"
                value={formData.facebookUrl || ''}
                onChange={handleInputChange}
                placeholder="https://facebook.com/yourprofile"
              />
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Instagram URL</Form.Label>
              <Form.Control
                type="url"
                name="instagramUrl"
                value={formData.instagramUrl || ''}
                onChange={handleInputChange}
                placeholder="https://instagram.com/yourprofile"
              />
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>Twitter URL</Form.Label>
              <Form.Control
                type="url"
                name="twitterUrl"
                value={formData.twitterUrl || ''}
                onChange={handleInputChange}
                placeholder="https://twitter.com/yourprofile"
              />
            </Form.Group>
          </div>

          <div className="col-md-6">
            <Form.Group>
              <Form.Label>LinkedIn URL</Form.Label>
              <Form.Control
                type="url"
                name="linkedinUrl"
                value={formData.linkedinUrl || ''}
                onChange={handleInputChange}
                placeholder="https://linkedin.com/in/yourprofile"
              />
            </Form.Group>
          </div>

          {/* Photo Upload Section */}
          <div className="col-12 mt-3">
            <h5 className="text-primary border-bottom pb-2">Profile Photos</h5>
            <div className="mb-3">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
                multiple
                accept="image/*"
                className="d-none"
                disabled={uploading}
              />
              <Button
                variant="outline-primary"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <FaUpload className="me-2" />
                {uploading ? 'Uploading...' : 'Upload Photos'}
              </Button>
              <Form.Text className="d-block mt-1 text-muted">
                JPEG, PNG under 5MB. First photo becomes main profile picture.
              </Form.Text>
            </div>

            <div className="d-flex flex-wrap gap-3">
              {photos.length === 0 ? (
                <div className="text-muted">No photos uploaded yet</div>
              ) : (
                photos.map(photo => (
                  <div key={photo.id} className="position-relative" style={{ width: '150px', height: '150px' }}>
                    <Image
                      src={photo.url}
                      alt="Profile photo"
                      fill
                      className="rounded object-cover border"
                      style={{ borderColor: photo.isMain ? 'var(--bs-primary)' : '#dee2e6' }}
                    />
                    <div className="position-absolute top-0 end-0 p-1">
                      <Button
                        variant={photo.isMain ? 'primary' : 'secondary'}
                        size="sm"
                        className="rounded-circle p-1"
                        onClick={() => handleSetMainPhoto(photo.id)}
                        title={photo.isMain ? 'Main photo' : 'Set as main'}
                      >
                        {photo.isMain ? '★' : '☆'}
                      </Button>
                    </div>
                    <Button
                      variant="danger"
                      size="sm"
                      className="position-absolute bottom-0 end-0 m-1 rounded-circle p-1"
                      onClick={() => handleDeletePhoto(photo.id)}
                      title="Delete photo"
                    >
                      <FaTrash size={12} />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="col-12 mt-4">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Saving...
                </>
              ) : (
                <>
                  <FaSave className="me-2" />
                  Save Profile
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}


// 'use client';

// import { useState, useRef, ChangeEvent } from 'react';
// import { useSession } from 'next-auth/react';
// import Image from 'next/image';
// import { FaTrash, FaUpload, FaSave } from 'react-icons/fa';
// import { Button, Form, Alert, Spinner } from 'react-bootstrap';
// import { toast } from 'react-hot-toast';

// type Profile = {
//   id?: number;
//   userId?: number;
//   sex?: string | null;
//   birthday?: string | null;
//   district?: string | null;
//   familyDetails?: string | null;
//   hobbies?: string | null;
//   expectations?: string | null;
//   education?: string | null;
//   occupation?: string | null;
//   religion?: string | null;
//   caste?: string | null;
//   height?: number | null;
//   maritalStatus?: string | null;
//   motherTongue?: string | null;
//   annualIncome?: string | null;
//   aboutMe?: string | null;
//   facebookUrl?: string | null;
//   instagramUrl?: string | null;
//   twitterUrl?: string | null;
//   linkedinUrl?: string | null;
//   photos?: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
// };

// export default function ProfileForm({ profile }: { profile?: Profile }) {
//   const { data: session } = useSession();
//   const fileInputRef = useRef<HTMLInputElement>(null);
//   const [uploading, setUploading] = useState(false);
//   const [photos, setPhotos] = useState(profile?.photos || []);
//   const [formData, setFormData] = useState<Omit<Profile, 'photos'>>({
//     familyDetails: profile?.familyDetails || '',
//     hobbies: profile?.hobbies || '',
//     expectations: profile?.expectations || '',
//     education: profile?.education || '',
//     occupation: profile?.occupation || '',
//     religion: profile?.religion || '',
//     caste: profile?.caste || '',
//     height: profile?.height || null,
//     maritalStatus: profile?.maritalStatus || '',
//     motherTongue: profile?.motherTongue || '',
//     annualIncome: profile?.annualIncome || '',
//     aboutMe: profile?.aboutMe || '',
//     sex: profile?.sex || null,
//     birthday: profile?.birthday || '',
//     district: profile?.district || '',
//     facebookUrl: profile?.facebookUrl || '',
//     instagramUrl: profile?.instagramUrl || '',
//     twitterUrl: profile?.twitterUrl || '',
//     linkedinUrl: profile?.linkedinUrl || '',
//   });
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [error, setError] = useState('');

//   const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
//     const files = e.target.files;
//     if (!files || files.length === 0) {
//       toast.error('No files selected');
//       return;
//     }

//     setUploading(true);
//     setError('');

//     try {
//       const formData = new FormData();
//       const validFiles = Array.from(files).filter(file => {
//         if (!file.type.startsWith('image/')) {
//           toast.error(`${file.name}: Only image files allowed`);
//           return false;
//         }
//         if (file.size > 5 * 1024 * 1024) {
//           toast.error(`${file.name}: File must be <5MB`);
//           return false;
//         }
//         return true;
//       });

//       if (validFiles.length === 0) {
//         toast.error('No valid files to upload');
//         return;
//       }

//       validFiles.forEach(file => {
//         formData.append('files', file);
//       });

//       const response = await fetch('/api/profile/photos/upload', {
//         method: 'POST',
//         body: formData,
//       });

//       const responseData = await response.json().catch(() => ({}));

//       if (!response.ok) {
//         let errorMessage = 'Failed to upload photos';
//         if (Array.isArray(responseData?.details)) {
//           errorMessage = responseData.details.join('\n');
//         } else if (typeof responseData?.details === 'string') {
//           errorMessage = responseData.details;
//         } else if (responseData?.error) {
//           errorMessage = responseData.error;
//         } else if (responseData?.message) {
//           errorMessage = responseData.message;
//         }
//         throw new Error(errorMessage);
//       }

//       if (!responseData.photos) {
//         throw new Error('Invalid response from server');
//       }

//       setPhotos(prev => [...prev, ...responseData.photos]);
//       toast.success('Photos uploaded successfully');
//     } catch (error: any) {
//       console.error('Upload error:', error);
//       const displayError = error.message || 'Failed to upload photos';
//       setError(displayError);
//       toast.error(displayError);
//     } finally {
//       setUploading(false);
//       if (fileInputRef.current) {
//         fileInputRef.current.value = '';
//       }
//     }
//   };

//   const handleSetMainPhoto = async (photoId: number) => {
//     try {
//       const response = await fetch('/api/profile/photos/main', {
//         method: 'PUT',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ photoId }),
//       });

//       const responseData = await response.json();

//       if (!response.ok) {
//         throw new Error(responseData?.error || 'Failed to set main photo');
//       }

//       const updatedPhotos = photos.map(photo => ({
//         ...photo,
//         isMain: photo.id === photoId,
//       }));
//       setPhotos(updatedPhotos);
//       toast.success('Main photo updated');
//     } catch (error: any) {
//       console.error('Error setting main photo:', error);
//       toast.error(error.message || 'Failed to set main photo');
//     }
//   };

//   const handleDeletePhoto = async (photoId: number) => {
//     if (!confirm('Are you sure you want to delete this photo?')) return;

//     try {
//       const response = await fetch(`/api/profile/photos/${photoId}`, {
//         method: 'DELETE',
//       });

//       const responseData = await response.json();

//       if (!response.ok) {
//         throw new Error(responseData?.error || 'Failed to delete photo');
//       }

//       setPhotos(photos.filter(photo => photo.id !== photoId));
//       toast.success('Photo deleted');
//     } catch (error: any) {
//       console.error('Error deleting photo:', error);
//       toast.error(error.message || 'Failed to delete photo');
//     }
//   };

//   const validateUrl = (url: string): string | null => {
//     if (!url) return null;
//     try {
//       new URL(url);
//       return url;
//     } catch {
//       return null;
//     }
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setIsSubmitting(true);
//     setError('');

//     // Client-side validation
//     if (!formData.sex || !formData.birthday || !formData.district) {
//       setError('Please fill in all required fields (Sex, Birthday, District)');
//       setIsSubmitting(false);
//       toast.error('Please fill in all required fields');
//       return;
//     }

//     // Validate social media URLs
//     const validatedFormData = {
//       ...formData,
//       facebookUrl: validateUrl(formData.facebookUrl || ''),
//       instagramUrl: validateUrl(formData.instagramUrl || ''),
//       twitterUrl: validateUrl(formData.twitterUrl || ''),
//       linkedinUrl: validateUrl(formData.linkedinUrl || ''),
//       height: formData.height ? parseFloat(formData.height.toString()) : null,
//       familyDetails: formData.familyDetails || null,
//       hobbies: formData.hobbies || null,
//       expectations: formData.expectations || null,
//       education: formData.education || null,
//       occupation: formData.occupation || null,
//       religion: formData.religion || null,
//       caste: formData.caste || null,
//       maritalStatus: formData.maritalStatus || null,
//       motherTongue: formData.motherTongue || null,
//       annualIncome: formData.annualIncome || null,
//       aboutMe: formData.aboutMe || null,
//     };

//     // Check for invalid URLs
//     const socialMediaFields = ['facebookUrl', 'instagramUrl', 'twitterUrl', 'linkedinUrl'];
//     const invalidUrls = socialMediaFields.filter(
//       field => formData[field] && validatedFormData[field] === null
//     );
//     if (invalidUrls.length > 0) {
//       setError(`Invalid URLs provided for: ${invalidUrls.join(', ')}`);
//       setIsSubmitting(false);
//       toast.error('Please provide valid URLs for social media links');
//       return;
//     }

//     try {
//       const response = await fetch('/api/profile', {
//         method: profile?.id ? 'PUT' : 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify(validatedFormData),
//       });

//       const responseData = await response.json();

//       if (!response.ok) {
//         throw new Error(responseData?.error || responseData?.details || 'Failed to save profile');
//       }

//       toast.success('Profile saved successfully');
//       window.location.reload();
//     } catch (error: any) {
//       console.error('Save error:', error);
//       const errorMessage = error.message || 'Failed to save profile';
//       setError(errorMessage);
//       toast.error(errorMessage);
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   const handleInputChange = (
//     e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
//   ) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value === '' ? '' : value, // Keep empty strings for URL inputs to allow validation
//     }));
//   };

//   const calculateAge = (birthday: string | null | undefined) => {
//     if (!birthday) return '';
//     const birthDate = new Date(birthday);
//     const diff = Date.now() - birthDate.getTime();
//     const ageDate = new Date(diff);
//     return Math.abs(ageDate.getUTCFullYear() - 1970);
//   };

//   return (
//     <form onSubmit={handleSubmit} className="card shadow-sm">
//       <div className="card-header bg-primary text-white">
//         <h4 className="mb-0">Edit Profile</h4>
//       </div>

//       <div className="card-body">
//         {error && <Alert variant="danger">{error}</Alert>}

//         <div className="row g-3">
//           {/* Basic Information Section */}
//           <div className="col-12">
//             <h5 className="text-primary border-bottom pb-2">Basic Information</h5>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Sex*</Form.Label>
//               <Form.Select
//                 name="sex"
//                 value={formData.sex || ''}
//                 onChange={handleInputChange}
//                 required
//               >
//                 <option value="">Select Gender</option>
//                 <option value="Male">Male</option>
//                 <option value="Female">Female</option>
//                 <option value="Other">Other</option>
//               </Form.Select>
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Birthday*</Form.Label>
//               <Form.Control
//                 type="date"
//                 name="birthday"
//                 value={formData.birthday || ''}
//                 onChange={handleInputChange}
//                 max={new Date().toISOString().split('T')[0]}
//                 required
//               />
//               {formData.birthday && (
//                 <Form.Text className="text-muted">
//                   Age: {calculateAge(formData.birthday)} years
//                 </Form.Text>
//               )}
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>District*</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="district"
//                 value={formData.district || ''}
//                 onChange={handleInputChange}
//                 required
//               />
//             </Form.Group>
//           </div>

//           {/* Personal Details Section */}
//           <div className="col-12 mt-4">
//             <h5 className="text-primary border-bottom pb-2">Personal Details</h5>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Height (cm)</Form.Label>
//               <Form.Control
//                 type="number"
//                 name="height"
//                 value={formData.height ?? ''}
//                 onChange={handleInputChange}
//                 min="100"
//                 max="250"
//                 step="0.1"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Marital Status</Form.Label>
//               <Form.Select
//                 name="maritalStatus"
//                 value={formData.maritalStatus || ''}
//                 onChange={handleInputChange}
//               >
//                 <option value="">Select Status</option>
//                 <option value="Single">Single</option>
//                 <option value="Separated">Separated</option>
//                 <option value="Divorced">Divorced</option>
//                 <option value="Widowed">Widowed</option>
//               </Form.Select>
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Religion</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="religion"
//                 value={formData.religion || ''}
//                 onChange={handleInputChange}
//                 placeholder="Your religion"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Caste</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="caste"
//                 value={formData.caste || ''}
//                 onChange={handleInputChange}
//                 placeholder="Your caste"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Mother Tongue</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="motherTongue"
//                 value={formData.motherTongue || ''}
//                 onChange={handleInputChange}
//                 placeholder="Your mother tongue"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Annual Income</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="annualIncome"
//                 value={formData.annualIncome || ''}
//                 onChange={handleInputChange}
//                 placeholder="Your annual income"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>About Me</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="aboutMe"
//                 value={formData.aboutMe || ''}
//                 onChange={handleInputChange}
//                 rows={4}
//                 placeholder="Describe yourself..."
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>Hobbies & Interests</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="hobbies"
//                 value={formData.hobbies || ''}
//                 onChange={handleInputChange}
//                 rows={2}
//                 placeholder="Reading, Traveling, Sports (comma separated)"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>Family Details</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="familyDetails"
//                 value={formData.familyDetails || ''}
//                 onChange={handleInputChange}
//                 rows={2}
//                 placeholder="Details about your family"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>Expectations</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="expectations"
//                 value={formData.expectations || ''}
//                 onChange={handleInputChange}
//                 rows={2}
//                 placeholder="Your expectations"
//               />
//             </Form.Group>
//           </div>

//           {/* Social Media Links Section */}
//           <div className="col-12 mt-4">
//             <h5 className="text-primary border-bottom pb-2">Social Media Links</h5>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Facebook URL</Form.Label>
//               <Form.Control
//                 type="url"
//                 name="facebookUrl"
//                 value={formData.facebookUrl || ''}
//                 onChange={handleInputChange}
//                 placeholder="https://facebook.com/yourprofile"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Instagram URL</Form.Label>
//               <Form.Control
//                 type="url"
//                 name="instagramUrl"
//                 value={formData.instagramUrl || ''}
//                 onChange={handleInputChange}
//                 placeholder="https://instagram.com/yourprofile"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Twitter URL</Form.Label>
//               <Form.Control
//                 type="url"
//                 name="twitterUrl"
//                 value={formData.twitterUrl || ''}
//                 onChange={handleInputChange}
//                 placeholder="https://twitter.com/yourprofile"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>LinkedIn URL</Form.Label>
//               <Form.Control
//                 type="url"
//                 name="linkedinUrl"
//                 value={formData.linkedinUrl || ''}
//                 onChange={handleInputChange}
//                 placeholder="https://linkedin.com/in/yourprofile"
//               />
//             </Form.Group>
//           </div>

//           {/* Photo Upload Section */}
//           <div className="col-12 mt-3">
//             <h5 className="text-primary border-bottom pb-2">Profile Photos</h5>
//             <div className="mb-3">
//               <input
//                 type="file"
//                 ref={fileInputRef}
//                 onChange={handlePhotoUpload}
//                 multiple
//                 accept="image/*"
//                 className="d-none"
//                 disabled={uploading}
//               />
//               <Button
//                 variant="outline-primary"
//                 onClick={() => fileInputRef.current?.click()}
//                 disabled={uploading}
//               >
//                 <FaUpload className="me-2" />
//                 {uploading ? 'Uploading...' : 'Upload Photos'}
//               </Button>
//               <Form.Text className="d-block mt-1 text-muted">
//                 JPEG, PNG under 5MB. First photo becomes main profile picture.
//               </Form.Text>
//             </div>

//             <div className="d-flex flex-wrap gap-3">
//               {photos.length === 0 ? (
//                 <div className="text-muted">No photos uploaded yet</div>
//               ) : (
//                 photos.map(photo => (
//                   <div key={photo.id} className="position-relative" style={{ width: '150px', height: '150px' }}>
//                     <Image
//                       src={photo.url}
//                       alt="Profile photo"
//                       fill
//                       className="rounded object-cover border"
//                       style={{ borderColor: photo.isMain ? 'var(--bs-primary)' : '#dee2e6' }}
//                     />
//                     <div className="position-absolute top-0 end-0 p-1">
//                       <Button
//                         variant={photo.isMain ? 'primary' : 'secondary'}
//                         size="sm"
//                         className="rounded-circle p-1"
//                         onClick={() => handleSetMainPhoto(photo.id)}
//                         title={photo.isMain ? 'Main photo' : 'Set as main'}
//                       >
//                         {photo.isMain ? '★' : '☆'}
//                       </Button>
//                     </div>
//                     <Button
//                       variant="danger"
//                       size="sm"
//                       className="position-absolute bottom-0 end-0 m-1 rounded-circle p-1"
//                       onClick={() => handleDeletePhoto(photo.id)}
//                       title="Delete photo"
//                     >
//                       <FaTrash size={12} />
//                     </Button>
//                   </div>
//                 ))
//               )}
//             </div>
//           </div>

//           <div className="col-12 mt-4">
//             <Button
//               type="submit"
//               variant="primary"
//               size="lg"
//               disabled={isSubmitting}
//             >
//               {isSubmitting ? (
//                 <>
//                   <Spinner animation="border" size="sm" className="me-2" />
//                   Saving...
//                 </>
//               ) : (
//                 <>
//                   <FaSave className="me-2" />
//                   Save Profile
//                 </>
//               )}
//             </Button>
//           </div>
//         </div>
//       </div>
//     </form>
//   );
// }


// 'use client';

// import { useState, useRef, ChangeEvent } from 'react';
// import { useSession } from 'next-auth/react';
// import Image from 'next/image';
// import { FaTrash, FaUpload, FaSave } from 'react-icons/fa';
// import { Button, Form, Alert, Spinner } from 'react-bootstrap';
// import { toast } from 'react-hot-toast';

// // Align TypeScript type with Prisma Profile model
// type Profile = {
//   id?: number;
//   userId?: number;
//   sex?: string | null;
//   birthday?: string | null;
//   district?: string | null;
//   familyDetails?: string | null;
//   hobbies?: string | null;
//   expectations?: string | null;
//   education?: string | null;
//   occupation?: string | null;
//   religion?: string | null;
//   caste?: string | null;
//   height?: number | null; // Changed to number to handle float (Prisma Float is number in JS)
//   maritalStatus?: string | null;
//   motherTongue?: string | null;
//   annualIncome?: string | null;
//   aboutMe?: string | null;
//   facebookUrl?: string | null;
//   instagramUrl?: string | null;
//   twitterUrl?: string | null;
//   linkedinUrl?: string | null;
//   photos?: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
// };

// export default function ProfileForm({ profile }: { profile?: Profile }) {
//   const { data: session } = useSession();
//   const fileInputRef = useRef<HTMLInputElement>(null);
//   const [uploading, setUploading] = useState(false);
//   const [photos, setPhotos] = useState(profile?.photos || []);
//   const [formData, setFormData] = useState<Omit<Profile, 'photos'>>({
//     familyDetails: profile?.familyDetails || '',
//     hobbies: profile?.hobbies || '',
//     expectations: profile?.expectations || '',
//     education: profile?.education || '',
//     occupation: profile?.occupation || '',
//     religion: profile?.religion || '',
//     caste: profile?.caste || '',
//     height: profile?.height || null,
//     maritalStatus: profile?.maritalStatus || '',
//     motherTongue: profile?.motherTongue || '',
//     annualIncome: profile?.annualIncome || '',
//     aboutMe: profile?.aboutMe || '',
//     sex: profile?.sex || null,
//     birthday: profile?.birthday || '',
//     district: profile?.district || '',
//     facebookUrl: profile?.facebookUrl || '',
//     instagramUrl: profile?.instagramUrl || '',
//     twitterUrl: profile?.twitterUrl || '',
//     linkedinUrl: profile?.linkedinUrl || '',
//   });
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [error, setError] = useState('');

//   const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
//     const files = e.target.files;
//     if (!files || files.length === 0) {
//       toast.error('No files selected');
//       return;
//     }

//     setUploading(true);
//     setError('');

//     try {
//       const formData = new FormData();
//       const validFiles = Array.from(files).filter(file => {
//         if (!file.type.startsWith('image/')) {
//           toast.error(`${file.name}: Only image files allowed`);
//           return false;
//         }
//         if (file.size > 5 * 1024 * 1024) {
//           toast.error(`${file.name}: File must be <5MB`);
//           return false;
//         }
//         return true;
//       });

//       if (validFiles.length === 0) {
//         toast.error('No valid files to upload');
//         return;
//       }

//       validFiles.forEach(file => {
//         formData.append('files', file);
//       });

//       const response = await fetch('/api/profile/photos/upload', {
//         method: 'POST',
//         body: formData,
//       });

//       const responseData = await response.json().catch(() => ({}));

//       if (!response.ok) {
//         let errorMessage = 'Failed to upload photos';
//         if (Array.isArray(responseData?.details)) {
//           errorMessage = responseData.details.join('\n');
//         } else if (typeof responseData?.details === 'string') {
//           errorMessage = responseData.details;
//         } else if (responseData?.error) {
//           errorMessage = responseData.error;
//         } else if (responseData?.message) {
//           errorMessage = responseData.message;
//         }
//         throw new Error(errorMessage);
//       }

//       if (!responseData.photos) {
//         throw new Error('Invalid response from server');
//       }

//       setPhotos(prev => [...prev, ...responseData.photos]);
//       toast.success('Photos uploaded successfully');
//     } catch (error: any) {
//       console.error('Upload error:', error);
//       const displayError = error.message || 'Failed to upload photos';
//       setError(displayError);
//       toast.error(displayError);
//     } finally {
//       setUploading(false);
//       if (fileInputRef.current) {
//         fileInputRef.current.value = '';
//       }
//     }
//   };

//   const handleSetMainPhoto = async (photoId: number) => {
//     try {
//       const response = await fetch('/api/profile/photos/main', {
//         method: 'PUT',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ photoId }),
//       });

//       const responseData = await response.json();

//       if (!response.ok) {
//         throw new Error(responseData?.error || 'Failed to set main photo');
//       }

//       const updatedPhotos = photos.map(photo => ({
//         ...photo,
//         isMain: photo.id === photoId,
//       }));
//       setPhotos(updatedPhotos);
//       toast.success('Main photo updated');
//     } catch (error: any) {
//       console.error('Error setting main photo:', error);
//       toast.error(error.message || 'Failed to set main photo');
//     }
//   };

//   const handleDeletePhoto = async (photoId: number) => {
//     if (!confirm('Are you sure you want to delete this photo?')) return;

//     try {
//       const response = await fetch(`/api/profile/photos/${photoId}`, {
//         method: 'DELETE',
//       });

//       const responseData = await response.json();

//       if (!response.ok) {
//         throw new Error(responseData?.error || 'Failed to delete photo');
//       }

//       setPhotos(photos.filter(photo => photo.id !== photoId));
//       toast.success('Photo deleted');
//     } catch (error: any) {
//       console.error('Error deleting photo:', error);
//       toast.error(error.message || 'Failed to delete photo');
//     }
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setIsSubmitting(true);
//     setError('');

//     // Client-side validation for required fields
//     if (!formData.sex || !formData.birthday || !formData.district) {
//       setError('Please fill in all required fields (Sex, Birthday, District)');
//       setIsSubmitting(false);
//       toast.error('Please fill in all required fields');
//       return;
//     }

//     try {
//       const response = await fetch('/api/profile', {
//         method: profile?.id ? 'PUT' : 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({
//           ...formData,
//           height: formData.height ? parseFloat(formData.height.toString()) : null, // Ensure height is a float
//           // Ensure optional fields are sent as null if empty
//           familyDetails: formData.familyDetails || null,
//           hobbies: formData.hobbies || null,
//           expectations: formData.expectations || null,
//           education: formData.education || null,
//           occupation: formData.occupation || null,
//           religion: formData.religion || null,
//           caste: formData.caste || null,
//           maritalStatus: formData.maritalStatus || null,
//           motherTongue: formData.motherTongue || null,
//           annualIncome: formData.annualIncome || null,
//           aboutMe: formData.aboutMe || null,
//           facebookUrl: formData.facebookUrl || null,
//           instagramUrl: formData.instagramUrl || null,
//           twitterUrl: formData.twitterUrl || null,
//           linkedinUrl: formData.linkedinUrl || null,
//         }),
//       });

//       const responseData = await response.json();

//       if (!response.ok) {
//         throw new Error(responseData?.error || responseData?.details || 'Failed to save profile');
//       }

//       toast.success('Profile saved successfully');
//       window.location.reload();
//     } catch (error: any) {
//       console.error('Save error:', error);
//       const errorMessage = error.message || 'Failed to save profile';
//       setError(errorMessage);
//       toast.error(errorMessage);
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   const handleInputChange = (
//     e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
//   ) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value === '' ? null : value, // Convert empty strings to null for optional fields
//     }));
//   };

//   const calculateAge = (birthday: string | null | undefined) => {
//     if (!birthday) return '';
//     const birthDate = new Date(birthday);
//     const diff = Date.now() - birthDate.getTime();
//     const ageDate = new Date(diff);
//     return Math.abs(ageDate.getUTCFullYear() - 1970);
//   };

//   return (
//     <form onSubmit={handleSubmit} className="card shadow-sm">
//       <div className="card-header bg-primary text-white">
//         <h4 className="mb-0">Edit Profile</h4>
//       </div>

//       <div className="card-body">
//         {error && <Alert variant="danger">{error}</Alert>}

//         <div className="row g-3">
//           {/* Basic Information Section */}
//           <div className="col-12">
//             <h5 className="text-primary border-bottom pb-2">Basic Information</h5>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Sex*</Form.Label>
//               <Form.Select
//                 name="sex"
//                 value={formData.sex || ''}
//                 onChange={handleInputChange}
//                 required
//               >
//                 <option value="">Select Gender</option>
//                 <option value="Male">Male</option>
//                 <option value="Female">Female</option>
//                 <option value="Other">Other</option>
//               </Form.Select>
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Birthday*</Form.Label>
//               <Form.Control
//                 type="date"
//                 name="birthday"
//                 value={formData.birthday || ''}
//                 onChange={handleInputChange}
//                 max={new Date().toISOString().split('T')[0]}
//                 required
//               />
//               {formData.birthday && (
//                 <Form.Text className="text-muted">
//                   Age: {calculateAge(formData.birthday)} years
//                 </Form.Text>
//               )}
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>District*</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="district"
//                 value={formData.district || ''}
//                 onChange={handleInputChange}
//                 required
//               />
//             </Form.Group>
//           </div>

//           {/* Personal Details Section */}
//           <div className="col-12 mt-4">
//             <h5 className="text-primary border-bottom pb-2">Personal Details</h5>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Height (cm)</Form.Label>
//               <Form.Control
//                 type="number"
//                 name="height"
//                 value={formData.height ?? ''} // Use ?? to handle null explicitly
//                 onChange={handleInputChange}
//                 min="100"
//                 max="250"
//                 step="0.1" // Allow decimal input for float
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Marital Status</Form.Label>
//               <Form.Select
//                 name="maritalStatus"
//                 value={formData.maritalStatus || ''}
//                 onChange={handleInputChange}
//               >
//                 <option value="">Select Status</option>
//                 <option value="Single">Single</option>
//                 <option value="Separated">Separated</option>
//                 <option value="Divorced">Divorced</option>
//                 <option value="Widowed">Widowed</option>
//               </Form.Select>
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Religion</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="religion"
//                 value={formData.religion || ''}
//                 onChange={handleInputChange}
//                 placeholder="Your religion"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Caste</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="caste"
//                 value={formData.caste || ''}
//                 onChange={handleInputChange}
//                 placeholder="Your caste"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Mother Tongue</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="motherTongue"
//                 value={formData.motherTongue || ''}
//                 onChange={handleInputChange}
//                 placeholder="Your mother tongue"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Annual Income</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="annualIncome"
//                 value={formData.annualIncome || ''}
//                 onChange={handleInputChange}
//                 placeholder="Your annual income"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>About Me</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="aboutMe"
//                 value={formData.aboutMe || ''}
//                 onChange={handleInputChange}
//                 rows={4}
//                 placeholder="Describe yourself..."
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>Hobbies & Interests</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="hobbies"
//                 value={formData.hobbies || ''}
//                 onChange={handleInputChange}
//                 rows={2}
//                 placeholder="Reading, Traveling, Sports (comma separated)"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>Family Details</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="familyDetails"
//                 value={formData.familyDetails || ''}
//                 onChange={handleInputChange}
//                 rows={2}
//                 placeholder="Details about your family"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>Expectations</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="expectations"
//                 value={formData.expectations || ''}
//                 onChange={handleInputChange}
//                 rows={2}
//                 placeholder="Your expectations"
//               />
//             </Form.Group>
//           </div>

//           {/* Social Media Links Section */}
//           <div className="col-12 mt-4">
//             <h5 className="text-primary border-bottom pb-2">Social Media Links</h5>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Facebook URL</Form.Label>
//               <Form.Control
//                 type="url"
//                 name="facebookUrl"
//                 value={formData.facebookUrl || ''}
//                 onChange={handleInputChange}
//                 placeholder="https://facebook.com/yourprofile"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Instagram URL</Form.Label>
//               <Form.Control
//                 type="url"
//                 name="instagramUrl"
//                 value={formData.instagramUrl || ''}
//                 onChange={handleInputChange}
//                 placeholder="https://instagram.com/yourprofile"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Twitter URL</Form.Label>
//               <Form.Control
//                 type="url"
//                 name="twitterUrl"
//                 value={formData.twitterUrl || ''}
//                 onChange={handleInputChange}
//                 placeholder="https://twitter.com/yourprofile"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>LinkedIn URL</Form.Label>
//               <Form.Control
//                 type="url"
//                 name="linkedinUrl"
//                 value={formData.linkedinUrl || ''}
//                 onChange={handleInputChange}
//                 placeholder="https://linkedin.com/in/yourprofile"
//               />
//             </Form.Group>
//           </div>

//           {/* Photo Upload Section */}
//           <div className="col-12 mt-3">
//             <h5 className="text-primary border-bottom pb-2">Profile Photos</h5>
//             <div className="mb-3">
//               <input
//                 type="file"
//                 ref={fileInputRef}
//                 onChange={handlePhotoUpload}
//                 multiple
//                 accept="image/*"
//                 className="d-none"
//                 disabled={uploading}
//               />
//               <Button
//                 variant="outline-primary"
//                 onClick={() => fileInputRef.current?.click()}
//                 disabled={uploading}
//               >
//                 <FaUpload className="me-2" />
//                 {uploading ? 'Uploading...' : 'Upload Photos'}
//               </Button>
//               <Form.Text className="d-block mt-1 text-muted">
//                 JPEG, PNG under 5MB. First photo becomes main profile picture.
//               </Form.Text>
//             </div>

//             <div className="d-flex flex-wrap gap-3">
//               {photos.length === 0 ? (
//                 <div className="text-muted">No photos uploaded yet</div>
//               ) : (
//                 photos.map(photo => (
//                   <div key={photo.id} className="position-relative" style={{ width: '150px', height: '150px' }}>
//                     <Image
//                       src={photo.url}
//                       alt="Profile photo"
//                       fill
//                       className="rounded object-cover border"
//                       style={{ borderColor: photo.isMain ? 'var(--bs-primary)' : '#dee2e6' }}
//                     />
//                     <div className="position-absolute top-0 end-0 p-1">
//                       <Button
//                         variant={photo.isMain ? 'primary' : 'secondary'}
//                         size="sm"
//                         className="rounded-circle p-1"
//                         onClick={() => handleSetMainPhoto(photo.id)}
//                         title={photo.isMain ? 'Main photo' : 'Set as main'}
//                       >
//                         {photo.isMain ? '★' : '☆'}
//                       </Button>
//                     </div>
//                     <Button
//                       variant="danger"
//                       size="sm"
//                       className="position-absolute bottom-0 end-0 m-1 rounded-circle p-1"
//                       onClick={() => handleDeletePhoto(photo.id)}
//                       title="Delete photo"
//                     >
//                       <FaTrash size={12} />
//                     </Button>
//                   </div>
//                 ))
//               )}
//             </div>
//           </div>

//           <div className="col-12 mt-4">
//             <Button
//               type="submit"
//               variant="primary"
//               size="lg"
//               disabled={isSubmitting}
//             >
//               {isSubmitting ? (
//                 <>
//                   <Spinner animation="border" size="sm" className="me-2" />
//                   Saving...
//                 </>
//               ) : (
//                 <>
//                   <FaSave className="me-2" />
//                   Save Profile
//                 </>
//               )}
//             </Button>
//           </div>
//         </div>
//       </div>
//     </form>
//   );
// }






// 'use client';

// import { useState, useRef, ChangeEvent } from 'react';
// import { useSession } from 'next-auth/react';
// import Image from 'next/image';
// import { FaTrash, FaUpload, FaLock, FaEdit, FaSave } from 'react-icons/fa';
// import { Button, Form, Alert, Spinner } from 'react-bootstrap';
// import { toast } from 'react-hot-toast';

// type Profile = {
//   id?: number;
//   userId?: number;
//   sex?: 'Male' | 'Female' | 'Other' | null;
//   birthday?: string | null;
//   district?: string | null;
//   familyDetails?: string | null;
//   hobbies?: string | null; // Changed from string[] to string
//   expectations?: string | null;
//   education?: string | null;
//   occupation?: string | null;
//   religion?: string | null;
//   caste?: string | null;
//   height?: number | null;
//   maritalStatus?: string | null;
//   motherTongue?: string | null;
//   annualIncome?: string | null;
//   aboutMe?: string | null;
//   photos?: {
//     id: number;
//     url: string;
//     isMain: boolean;
//     isApproved: boolean;
//   }[];
// };

// export default function ProfileForm({ profile }: { profile?: Profile }) {
//   const { data: session } = useSession();
//   const fileInputRef = useRef<HTMLInputElement>(null);
//   const [uploading, setUploading] = useState(false);
//   const [photos, setPhotos] = useState(profile?.photos || []);
//   const [formData, setFormData] = useState<Omit<Profile, 'photos'>>({
//     familyDetails: profile?.familyDetails || '',
//     hobbies: profile?.hobbies || '', // Changed from array to string
//     expectations: profile?.expectations || '',
//     education: profile?.education || '',
//     occupation: profile?.occupation || '',
//     religion: profile?.religion || '',
//     caste: profile?.caste || '',
//     height: profile?.height || null,
//     maritalStatus: profile?.maritalStatus || '',
//     motherTongue: profile?.motherTongue || '',
//     annualIncome: profile?.annualIncome || '',
//     aboutMe: profile?.aboutMe || '',
//     sex: profile?.sex || null,
//     birthday: profile?.birthday || '',
//     district: profile?.district || '',
//   });
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [error, setError] = useState('');

//   const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
//     const files = e.target.files;
//     if (!files || files.length === 0) {
//       toast.error('No files selected');
//       return;
//     }

//     setUploading(true);
//     setError('');
    
//     try {
//       const formData = new FormData();
//       const validFiles = Array.from(files).filter(file => {
//         if (!file.type.startsWith('image/')) {
//           toast.error(`${file.name}: Only image files allowed`);
//           return false;
//         }
//         if (file.size > 5 * 1024 * 1024) {
//           toast.error(`${file.name}: File must be <5MB`);
//           return false;
//         }
//         return true;
//       });

//       if (validFiles.length === 0) {
//         toast.error('No valid files to upload');
//         return;
//       }

//       validFiles.forEach(file => {
//         formData.append('files', file);
//       });

//       const response = await fetch('/api/profile/photos/upload', {
//         method: 'POST',
//         body: formData,
//       });

//       const responseData = await response.json().catch(() => ({}));

//       if (!response.ok) {
//         let errorMessage = 'Failed to upload photos';
        
//         // Handle different error response formats
//         if (Array.isArray(responseData?.details)) {
//           errorMessage = responseData.details.join('\n');
//         } else if (typeof responseData?.details === 'string') {
//           errorMessage = responseData.details;
//         } else if (responseData?.error) {
//           errorMessage = responseData.error;
//         } else if (responseData?.message) {
//           errorMessage = responseData.message;
//         }

//         throw new Error(errorMessage);
//       }

//       if (!responseData.photos) {
//         throw new Error('Invalid response from server');
//       }

//       setPhotos(prev => [...prev, ...responseData.photos]);
//       toast.success('Photos uploaded successfully');
//     } catch (error: any) {
//       console.error('Upload error:', error);
//       const displayError = error.message || 'Failed to upload photos';
//       setError(displayError);
//       toast.error(displayError);
//     } finally {
//       setUploading(false);
//       if (fileInputRef.current) {
//         fileInputRef.current.value = '';
//       }
//     }
//   };

//   const handleSetMainPhoto = async (photoId: number) => {
//     try {
//       const response = await fetch('/api/profile/photos/main', {
//         method: 'PUT',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ photoId }),
//       });

//       const responseData = await response.json();

//       if (!response.ok) {
//         throw new Error(responseData?.error || 'Failed to set main photo');
//       }

//       const updatedPhotos = photos.map(photo => ({
//         ...photo,
//         isMain: photo.id === photoId,
//       }));
//       setPhotos(updatedPhotos);
//       toast.success('Main photo updated');
//     } catch (error: any) {
//       console.error('Error setting main photo:', error);
//       toast.error(error.message || 'Failed to set main photo');
//     }
//   };

//   const handleDeletePhoto = async (photoId: number) => {
//     if (!confirm('Are you sure you want to delete this photo?')) return;
    
//     try {
//       const response = await fetch(`/api/profile/photos/${photoId}`, {
//         method: 'DELETE',
//       });

//       const responseData = await response.json();

//       if (!response.ok) {
//         throw new Error(responseData?.error || 'Failed to delete photo');
//       }

//       setPhotos(photos.filter(photo => photo.id !== photoId));
//       toast.success('Photo deleted');
//     } catch (error: any) {
//       console.error('Error deleting photo:', error);
//       toast.error(error.message || 'Failed to delete photo');
//     }
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setIsSubmitting(true);
//     setError('');

//     // Client-side validation
//     if (!formData.sex || !formData.birthday || !formData.district) {
//       setError('Please fill in all required fields (Sex, Birthday, District)');
//       setIsSubmitting(false);
//       toast.error('Please fill in all required fields');
//       return;
//     }

//     try {
//       console.log('Submitting form data:', formData); // Debug log

//       const response = await fetch('/api/profile', {
//         method: profile?.id ? 'PUT' : 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({
//           ...formData,
//           height: formData.height ? Number(formData.height) : null,
//         }),
//       });

//       const responseData = await response.json();
//       console.log('Server response:', responseData); // Debug log

//       if (!response.ok) {
//         throw new Error(responseData?.error || responseData?.details || 'Failed to save profile');
//       }

//       toast.success('Profile saved successfully');
//       window.location.reload();
//     } catch (error: any) {
//       console.error('Save error:', error);
//       const errorMessage = error.message || 'Failed to save profile';
//       setError(errorMessage);
//       toast.error(errorMessage);
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   const handleInputChange = (
//     e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
//   ) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value // Removed the hobbies array conversion
//     }));
//   };

//   const calculateAge = (birthday: string | null | undefined) => {
//     if (!birthday) return '';
//     const birthDate = new Date(birthday);
//     const diff = Date.now() - birthDate.getTime();
//     const ageDate = new Date(diff);
//     return Math.abs(ageDate.getUTCFullYear() - 1970);
//   };

//   return (
//     <form onSubmit={handleSubmit} className="card shadow-sm">
//       <div className="card-header bg-primary text-white">
//         <h4 className="mb-0">Edit Profile</h4>
//       </div>
      
//       <div className="card-body">
//         {error && <Alert variant="danger">{error}</Alert>}

//         <div className="row g-3">
//           {/* Basic Information Section */}
//           <div className="col-12">
//             <h5 className="text-primary border-bottom pb-2">Basic Information</h5>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Sex*</Form.Label>
//               <Form.Select
//                 name="sex"
//                 value={formData.sex || ''}
//                 onChange={handleInputChange}
//                 required
//               >
//                 <option value="">Select Gender</option>
//                 <option value="Male">Male</option>
//                 <option value="Female">Female</option>
//                 <option value="Other">Other</option>
//               </Form.Select>
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Birthday*</Form.Label>
//               <Form.Control
//                 type="date"
//                 name="birthday"
//                 value={formData.birthday || ''}
//                 onChange={handleInputChange}
//                 max={new Date().toISOString().split('T')[0]}
//                 required
//               />
//               {formData.birthday && (
//                 <Form.Text className="text-muted">
//                   Age: {calculateAge(formData.birthday)} years
//                 </Form.Text>
//               )}
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>District*</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="district"
//                 value={formData.district || ''}
//                 onChange={handleInputChange}
//                 required
//               />
//             </Form.Group>
//           </div>

//           {/* Personal Details Section */}
//           <div className="col-12 mt-4">
//             <h5 className="text-primary border-bottom pb-2">Personal Details</h5>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Height (cm)</Form.Label>
//               <Form.Control
//                 type="number"
//                 name="height"
//                 value={formData.height || ''}
//                 onChange={handleInputChange}
//                 min="100"
//                 max="250"
//                 step="0.1"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Marital Status</Form.Label>
//               <Form.Select
//                 name="maritalStatus"
//                 value={formData.maritalStatus || ''}
//                 onChange={handleInputChange}
//               >
//                 <option value="">Select Status</option>
//                 <option value="Single">Single</option>
//                 <option value="Separated">Separated</option>
//                 <option value="Divorced">Divorced</option>
//                 <option value="Widowed">Widowed</option>
//               </Form.Select>
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Education</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="education"
//                 value={formData.education || ''}
//                 onChange={handleInputChange}
//                 placeholder="Highest education level"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-md-6">
//             <Form.Group>
//               <Form.Label>Occupation</Form.Label>
//               <Form.Control
//                 type="text"
//                 name="occupation"
//                 value={formData.occupation || ''}
//                 onChange={handleInputChange}
//                 placeholder="Current profession"
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>About Me</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="aboutMe"
//                 value={formData.aboutMe || ''}
//                 onChange={handleInputChange}
//                 rows={4}
//                 placeholder="Describe yourself..."
//               />
//             </Form.Group>
//           </div>

//           <div className="col-12">
//             <Form.Group>
//               <Form.Label>Hobbies & Interests</Form.Label>
//               <Form.Control
//                 as="textarea"
//                 name="hobbies"
//                 value={formData.hobbies || ''} // Removed the join() call
//                 onChange={handleInputChange}
//                 rows={2}
//                 placeholder="Reading, Traveling, Sports (comma separated)"
//               />
//             </Form.Group>
//           </div>

//           {/* Photo Upload Section */}
//           <div className="col-12 mt-3">
//             <h5 className="text-primary border-bottom pb-2">Profile Photos</h5>
//             <div className="mb-3">
//               <input
//                 type="file"
//                 ref={fileInputRef}
//                 onChange={handlePhotoUpload}
//                 multiple
//                 accept="image/*"
//                 className="d-none"
//                 disabled={uploading}
//               />
//               <Button
//                 variant="outline-primary"
//                 onClick={() => fileInputRef.current?.click()}
//                 disabled={uploading}
//               >
//                 <FaUpload className="me-2" />
//                 {uploading ? 'Uploading...' : 'Upload Photos'}
//               </Button>
//               <Form.Text className="d-block mt-1 text-muted">
//                 JPEG, PNG under 5MB. First photo becomes main profile picture.
//               </Form.Text>
//             </div>

//             <div className="d-flex flex-wrap gap-3">
//               {photos.length === 0 ? (
//                 <div className="text-muted">No photos uploaded yet</div>
//               ) : (
//                 photos.map(photo => (
//                   <div key={photo.id} className="position-relative" style={{ width: '150px', height: '150px' }}>
//                     <Image
//                       src={photo.url}
//                       alt="Profile photo"
//                       fill
//                       className="rounded object-cover border"
//                       style={{ borderColor: photo.isMain ? 'var(--bs-primary)' : '#dee2e6' }}
//                     />
//                     <div className="position-absolute top-0 end-0 p-1">
//                       <Button
//                         variant={photo.isMain ? 'primary' : 'secondary'}
//                         size="sm"
//                         className="rounded-circle p-1"
//                         onClick={() => handleSetMainPhoto(photo.id)}
//                         title={photo.isMain ? 'Main photo' : 'Set as main'}
//                       >
//                         {photo.isMain ? '★' : '☆'}
//                       </Button>
//                     </div>
//                     <Button
//                       variant="danger"
//                       size="sm"
//                       className="position-absolute bottom-0 end-0 m-1 rounded-circle p-1"
//                       onClick={() => handleDeletePhoto(photo.id)}
//                       title="Delete photo"
//                     >
//                       <FaTrash size={12} />
//                     </Button>
//                   </div>
//                 ))
//               )}
//             </div>
//           </div>

//           <div className="col-12 mt-4">
//             <Button
//               type="submit"
//               variant="primary"
//               size="lg"
//               disabled={isSubmitting}
//             >
//               {isSubmitting ? (
//                 <>
//                   <Spinner animation="border" size="sm" className="me-2" />
//                   Saving...
//                 </>
//               ) : (
//                 <>
//                   <FaSave className="me-2" />
//                   Save Profile
//                 </>
//               )}
//             </Button>
//           </div>
//         </div>
//       </div>
//     </form>
//   );
// }
