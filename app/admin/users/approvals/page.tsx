'use client';

import { useEffect, useState } from 'react';
import { useProfileStore } from '@/store/profileStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'react-hot-toast';
import { 
  Eye, 
  User, 
  Calendar, 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Heart, 
  Clock, 
  CheckCircle, 
  XCircle,
  RefreshCw,
  AlertCircle 
} from 'lucide-react';

export default function ProfileApprovalsPage() {
  const {
    pendingProfiles,
    fetchProfiles,
    approveProfile,
    rejectProfile,
    loading,
    error,
    pendingCount,
    clearError
  } = useProfileStore();

  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const [mounted, setMounted] = useState(false);

  // Handle hydration
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    console.log('ProfileApprovalsPage: Component mounted, fetching profiles...');
    fetchProfiles().catch((error) => {
      console.error('ProfileApprovalsPage: Initial fetch failed:', error);
    });
  }, [fetchProfiles, mounted]);

  useEffect(() => {
    if (mounted) {
      console.log('ProfileApprovalsPage: Pending profiles updated:', {
        count: pendingProfiles.length,
        profiles: pendingProfiles.map(p => ({ id: p.id, name: p.name, status: p.status }))
      });
    }
  }, [pendingProfiles, mounted]);

  const handleRetry = async () => {
    console.log(`ProfileApprovalsPage: Retry attempt ${retryCount + 1}`);
    setRetryCount(prev => prev + 1);
    clearError();
    
    try {
      await fetchProfiles();
      toast.success('Data refreshed successfully!');
    } catch (error: any) {
      console.error('ProfileApprovalsPage: Retry failed:', error);
      toast.error('Failed to refresh data. Please try again.');
    }
  };

  const handleApprove = async (id: string) => {
    if (processingId || !id) return;
    
    console.log(`ProfileApprovalsPage: Approving profile ${id}`);
    setProcessingId(id);
    
    try {
      await approveProfile(id);
      toast.success('Profile approved successfully!');
      
      // Refresh the data to ensure consistency
      await fetchProfiles();
    } catch (error: any) {
      console.error('ProfileApprovalsPage: Approve failed:', error);
      toast.error(error.message || 'Failed to approve profile');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    if (processingId || !id) return;
    
    console.log(`ProfileApprovalsPage: Rejecting profile ${id} with reason: ${rejectionReason}`);
    setProcessingId(id);
    
    try {
      await rejectProfile(id, rejectionReason || 'No reason provided');
      toast.success('Profile rejected successfully!');
      
      setShowRejectModal(null);
      setRejectionReason('');
      
      // Refresh the data to ensure consistency
      await fetchProfiles();
    } catch (error: any) {
      console.error('ProfileApprovalsPage: Reject failed:', error);
      toast.error(error.message || 'Failed to reject profile');
    } finally {
      setProcessingId(null);
    }
  };

  const openRejectModal = (id: string) => {
    console.log(`ProfileApprovalsPage: Opening reject modal for profile ${id}`);
    setShowRejectModal(id);
    setRejectionReason('');
  };

  const closeRejectModal = () => {
    console.log('ProfileApprovalsPage: Closing reject modal');
    setShowRejectModal(null);
    setRejectionReason('');
  };

  const toggleProfileDetails = (id: string) => {
    console.log(`ProfileApprovalsPage: Toggling details for profile ${id}`);
    setSelectedProfile(selectedProfile === id ? null : id);
  };

  // Don't render anything until hydrated
  if (!mounted) {
    return (
      <div className="p-4">
        <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <span className="ms-3">Initializing...</span>
        </div>
      </div>
    );
  }

  if (loading && pendingProfiles.length === 0) {
    return (
      <div className="p-4">
        <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <span className="ms-3">Loading approvals...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="alert alert-danger" role="alert">
          <div className="d-flex align-items-center mb-2">
            <AlertCircle className="me-2" size={20} />
            <h4 className="alert-heading mb-0">Error Loading Profiles</h4>
          </div>
          <p className="mb-3">{error}</p>
          {retryCount > 0 && (
            <p className="small text-muted mb-3">Retry attempts: {retryCount}</p>
          )}
          <hr />
          <div className="d-flex gap-2">
            <Button 
              variant="outline"
              onClick={handleRetry}
              disabled={loading}
              className="btn btn-outline-danger"
            >
              {loading ? (
                <>
                  <RefreshCw className="me-2 animate-spin" size={16} />
                  Retrying...
                </>
              ) : (
                <>
                  <RefreshCw className="me-2" size={16} />
                  Try Again
                </>
              )}
            </Button>
            <Button 
              variant="ghost"
              onClick={clearError}
              className="btn btn-outline-secondary"
            >
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="container-fluid">
        <div className="row mb-4">
          <div className="col-12">
            <h1 className="display-5 fw-bold mb-3">Profile Approvals</h1>
            <div className="d-flex align-items-center gap-3">
              <Badge 
                className="fs-6 px-3 py-2" 
                variant={pendingCount > 0 ? "destructive" : "secondary"}
              >
                {pendingCount} Pending Approval{pendingCount !== 1 ? 's' : ''}
              </Badge>
              <Button 
                variant="outline" 
                onClick={handleRetry}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <RefreshCw className="me-2 animate-spin" size={16} />
                    Refreshing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="me-2" size={16} />
                    Refresh
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-12">
            <Card>
              <CardHeader>
                <CardTitle className="d-flex align-items-center gap-2">
                  <Clock size={24} />
                  Pending Approvals
                  <Badge variant="outline">{pendingProfiles.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pendingProfiles.length > 0 ? (
                  <div className="row g-4">
                    {pendingProfiles.map((profile) => (
                      <div key={profile.id} className="col-lg-6 col-xl-4">
                        <div className="card h-100 border-warning">
                          <div className="card-header bg-warning bg-opacity-10 d-flex justify-content-between align-items-center">
                            <h5 className="card-title mb-0 d-flex align-items-center">
                              <User className="me-2" size={18} />
                              {profile.name || 'Unknown User'}
                            </h5>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleProfileDetails(profile.id)}
                              className="p-1"
                            >
                              <Eye size={16} />
                            </Button>
                          </div>
                          <div className="card-body">
                            <div className="mb-3">
                              <p className="text-muted mb-1">
                                <strong>Profile ID:</strong> {profile.profileId}
                              </p>
                              {profile.email && (
                                <p className="text-muted mb-1">
                                  <strong>Email:</strong> {profile.email}
                                </p>
                              )}
                              {profile.createdAt && (
                                <p className="text-muted mb-1 d-flex align-items-center">
                                  <Calendar className="me-1" size={14} />
                                  <strong>Created:</strong> {new Date(profile.createdAt).toLocaleDateString()}
                                </p>
                              )}
                              {profile.district && (
                                <p className="text-muted mb-1 d-flex align-items-center">
                                  <MapPin className="me-1" size={14} />
                                  <strong>District:</strong> {profile.district}
                                </p>
                              )}
                              <div className="d-flex gap-2 mt-2">
                                <Badge variant={profile.isVerified ? "success" : "secondary"}>
                                  {profile.isVerified ? 'Verified' : 'Unverified'}
                                </Badge>
                                <Badge variant={profile.isProfileComplete ? "success" : "warning"}>
                                  {profile.isProfileComplete ? 'Complete' : 'Incomplete'}
                                </Badge>
                              </div>
                            </div>

                            {selectedProfile === profile.id && (
                              <div className="border-top pt-3 mb-3">
                                <div className="row g-2">
                                  {profile.sex && (
                                    <div className="col-6">
                                      <small className="text-muted">Gender:</small>
                                      <p className="mb-1">{profile.sex}</p>
                                    </div>
                                  )}
                                  {profile.birthday && (
                                    <div className="col-6">
                                      <small className="text-muted">Birthday:</small>
                                      <p className="mb-1">{new Date(profile.birthday).toLocaleDateString()}</p>
                                    </div>
                                  )}
                                  {profile.religion && (
                                    <div className="col-6">
                                      <small className="text-muted">Religion:</small>
                                      <p className="mb-1">{profile.religion}</p>
                                    </div>
                                  )}
                                  {profile.caste && (
                                    <div className="col-6">
                                      <small className="text-muted">Caste:</small>
                                      <p className="mb-1">{profile.caste}</p>
                                    </div>
                                  )}
                                  {profile.education && (
                                    <div className="col-12">
                                      <small className="text-muted d-flex align-items-center">
                                        <GraduationCap className="me-1" size={12} />
                                        Education:
                                      </small>
                                      <p className="mb-1">{profile.education}</p>
                                    </div>
                                  )}
                                  {profile.occupation && (
                                    <div className="col-12">
                                      <small className="text-muted d-flex align-items-center">
                                        <Briefcase className="me-1" size={12} />
                                        Occupation:
                                      </small>
                                      <p className="mb-1">{profile.occupation}</p>
                                    </div>
                                  )}
                                  {profile.height && (
                                    <div className="col-6">
                                      <small className="text-muted">Height:</small>
                                      <p className="mb-1">{profile.height} cm</p>
                                    </div>
                                  )}
                                  {profile.maritalStatus && (
                                    <div className="col-6">
                                      <small className="text-muted d-flex align-items-center">
                                        <Heart className="me-1" size={12} />
                                        Marital Status:
                                      </small>
                                      <p className="mb-1">{profile.maritalStatus}</p>
                                    </div>
                                  )}
                                  {profile.aboutMe && (
                                    <div className="col-12">
                                      <small className="text-muted">About:</small>
                                      <p className="mb-1 small">{profile.aboutMe}</p>
                                    </div>
                                  )}
                                  {profile.photos && profile.photos.length > 0 && (
                                    <div className="col-12">
                                      <small className="text-muted">Photos:</small>
                                      <p className="mb-1">{profile.photos.length} photo(s) uploaded</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="d-flex gap-2 mt-auto">
                              <Button
                                onClick={() => handleApprove(profile.id)}
                                disabled={processingId !== null || loading}
                                className="btn btn-success flex-fill"
                                size="sm"
                              >
                                {processingId === profile.id ? (
                                  <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                      <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Approving...
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="me-1" size={16} />
                                    Approve
                                  </>
                                )}
                              </Button>
                              <Button
                                onClick={() => openRejectModal(profile.id)}
                                disabled={processingId !== null || loading}
                                className="btn btn-danger flex-fill"
                                size="sm"
                              >
                                {processingId === profile.id ? (
                                  <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                      <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Rejecting...
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="me-1" size={16} />
                                    Reject
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-5">
                    <CheckCircle className="text-success mb-3" size={48} />
                    <h4 className="text-muted">No Pending Approvals</h4>
                    <p className="text-muted">All profiles have been reviewed!</p>
                    <Button 
                      variant="outline" 
                      onClick={handleRetry}
                      className="mt-3"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="me-2 animate-spin" size={16} />
                          Refreshing...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="me-2" size={16} />
                          Refresh
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title d-flex align-items-center">
                  <XCircle className="me-2 text-danger" size={20} />
                  Reject Profile
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={closeRejectModal}
                  disabled={processingId !== null}
                ></button>
              </div>
              <div className="modal-body">
                <p className="mb-3">Please provide a reason for rejecting this profile:</p>
                <textarea
                  className="form-control"
                  rows={4}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter rejection reason..."
                  disabled={processingId !== null}
                />
                <div className="form-text">
                  This reason will be stored and may be shown to the user.
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeRejectModal}
                  disabled={processingId !== null}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleReject(showRejectModal)}
                  disabled={processingId !== null || !rejectionReason.trim()}
                >
                  {processingId === showRejectModal ? (
                    <>
                      <div className="spinner-border spinner-border-sm me-2" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      Rejecting...
                    </>
                  ) : (
                    <>
                      <XCircle className="me-2" size={16} />
                      Reject Profile
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}