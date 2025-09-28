'use client';
import { useProfileStore } from '@/store/profileStore';
import { useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

export default function RefusedProfilesPage() {
  const {
    refusedProfiles = [], // Default to empty array if undefined
    fetchProfiles,
    loading,
    error
  } = useProfileStore();

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  if (loading) {
    return (
      <div className="container mx-auto p-4 space-y-6">
        <h1 className="text-3xl font-bold">Refused Profiles</h1>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Loading refused profiles...
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center py-8 text-gray-500">
              Loading profiles...
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-4">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-3xl font-bold">Refused Profiles</h1>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Refused Profiles
            <Badge variant="outline">{refusedProfiles.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {refusedProfiles.length > 0 ? (
            refusedProfiles.map((profile) => (
              <div key={profile.id} className="flex justify-between items-start p-4 border rounded-lg">
                <div className="space-y-2">
                  <h3 className="font-medium">{profile.user?.name || 'No name'}</h3>
                  {profile.user?.email && <p className="text-sm text-gray-600">{profile.user.email}</p>}
                  <div className="flex gap-4 text-sm text-gray-500">
                    <p>Refused: {profile.rejectedAt ? format(new Date(profile.rejectedAt), 'MMM dd, yyyy') : 'N/A'}</p>
                    {profile.rejectedBy && <p>By: {profile.rejectedBy}</p>}
                  </div>
                  {profile.rejectionReason && (
                    <p className="text-sm text-red-500">
                      Reason: {profile.rejectionReason}
                    </p>
                  )}
                </div>
                <div className="space-x-2">
                  <Button variant="outline" size="sm">
                    View Details
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              No refused profiles found
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}