'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import ProfileCard from '@/components/ProfileCard';
import { useProfileStore } from '@/store/profileStore';

export default function ProfilesPage() {
  const { data: session } = useSession();
  const { approvedProfiles, fetchProfiles, loading, error } = useProfileStore();

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  if (!session?.user) return <div>Please sign in to view profiles.</div>;
  if (loading) return <div>Loading profiles...</div>;
  if (error) return <div className="text-danger">{error}</div>;

  return (
    <Container className="py-4">
      <h1 className="mb-4">Profiles</h1>
      <Row>
        {approvedProfiles.map((profile) => (
          <Col key={profile.id} sm={12} md={6} lg={4} className="mb-4">
            <ProfileCard
              profile={{
                id: parseInt(profile.id),
                profileId: profile.profileId,
                lastLogin: profile.lastLogin,
                isVerified: profile.isVerified,
                isProfileComplete: profile.isProfileComplete,
                email: profile.email,
                phone: profile.phoneNumber,
                profile: {
                  id: parseInt(profile.id),
                  status: profile.status,
                  photos: profile.photos,
                  sex: profile.sex,
                  birthday: profile.birthday,
                  district: profile.district,
                  maritalStatus: profile.maritalStatus,
                  religion: profile.religion,
                  caste: profile.caste,
                  height: profile.height,
                  motherTongue: profile.motherTongue,
                  education: profile.education,
                  occupation: profile.occupation,
                  annualIncome: profile.annualIncome,
                  aboutMe: profile.aboutMe,
                  familyDetails: profile.familyDetails,
                  hobbies: profile.hobbies,
                  expectations: profile.expectations,
                },
                subscriptions: profile.subscriptions,
              }}
              isCurrentUser={parseInt(profile.id) === session.user.id}
              currentUserId={session.user.id}
              isAdmin={session.user.role === 'ADMIN'}
            />
          </Col>
        ))}
      </Row>
      {approvedProfiles.length === 0 && !loading && (
        <p className="text-gray-500">No profiles available</p>
      )}
    </Container>
  );
}


// // app/profiles/page.tsx
// 'use client';

// import { useProfileStore } from '@/store/profileStore';
// import { useEffect } from 'react';

// export default function ProfilesPage() {
//   const { approvedProfiles, fetchProfiles, loading, error } = useProfileStore();
  
//   useEffect(() => {
//     fetchProfiles();
//   }, [fetchProfiles]);
  
//   return (
//     <div className="container mx-auto p-4">
//       <h1 className="text-2xl font-bold mb-6">Browse Profiles</h1>
      
//       {loading && <p>Loading profiles...</p>}
//       {error && <p className="text-red-500">{error}</p>}
      
//       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//         {approvedProfiles.map((profile) => (
//           <div key={profile.id} className="bg-white shadow rounded-lg p-6">
//             <h2 className="text-xl font-semibold">{profile.name}</h2>
//             {/* Render other profile details */}
//           </div>
//         ))}
//       </div>
      
//       {approvedProfiles.length === 0 && !loading && (
//         <p className="text-gray-500">No profiles available</p>
//       )}
//     </div>
//   );
// }