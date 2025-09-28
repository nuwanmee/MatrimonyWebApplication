import React from 'react';

type Profile = {
  education?: string | null;
  occupation?: string | null;
  religion?: string | null;
  caste?: string | null;
  height?: number | null;
  maritalStatus?: string | null;
  motherTongue?: string | null;
  annualIncome?: string | null;
  aboutMe?: string | null;
  familyDetails?: string | null;
  hobbies?: string | null;
  expectations?: string | null;
  sex?: string | null;
  birthday?: string | null;
  district?: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  twitterUrl?: string | null;
  linkedinUrl?: string | null;
  status?: string; // Added for display (server-managed)
  isActive?: boolean; // Added for display (server-managed)
};

const ProfileInfoCard = ({ profile }: { profile?: Profile }) => {
  if (!profile) {
    return (
      <div className="card border-primary">
        <div className="card-body">
          <h5 className="card-title text-center">No Profile Information Yet</h5>
          <p className="card-text text-center">Fill out the form to create your profile</p>
        </div>
      </div>
    );
  }

  const calculateAge = (birthday: string | null) => {
    if (!birthday) return 'Not specified';
    const birthDate = new Date(birthday);
    const diff = Date.now() - birthDate.getTime();
    const ageDate = new Date(diff);
    return Math.abs(ageDate.getUTCFullYear() - 1970) + ' years';
  };

  return (
    <div className="card shadow-sm">
      <div className="card-header bg-primary text-white">
        <h4 className="mb-0">Current Profile Information</h4>
      </div>
      <div className="card-body">
        {/* Profile Status */}
        <div className="mb-3">
          <h5 className="text-primary">Profile Status</h5>
          <ul className="list-group list-group-flush">
            <li className="list-group-item d-flex justify-content-between align-items-center">
              <span>Status</span>
              <strong>{profile.status || 'Not specified'}</strong>
            </li>
            <li className="list-group-item d-flex justify-content-between align-items-center">
              <span>Active</span>
              <strong>{profile.isActive ? 'Yes' : 'No'}</strong>
            </li>
          </ul>
        </div>

        <div className="row">
          <div className="col-md-6">
            <h5 className="text-primary">Basic Information</h5>
            <ul className="list-group list-group-flush mb-3">
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Gender</span>
                <strong>{profile.sex || 'Not specified'}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Age</span>
                <strong>{calculateAge(profile.birthday)}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>District</span>
                <strong>{profile.district || 'Not specified'}</strong>
              </li>
            </ul>
          </div>

          <div className="col-md-6">
            <h5 className="text-primary">Personal Details</h5>
            <ul className="list-group list-group-flush mb-3">
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Height</span>
                <strong>{profile.height ? `${profile.height} cm` : 'Not specified'}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Marital Status</span>
                <strong>{profile.maritalStatus || 'Not specified'}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Religion</span>
                <strong>{profile.religion || 'Not specified'}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Caste</span>
                <strong>{profile.caste || 'Not specified'}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Mother Tongue</span>
                <strong>{profile.motherTongue || 'Not specified'}</strong>
              </li>
            </ul>
          </div>
        </div>

        <div className="row">
          <div className="col-md-6">
            <h5 className="text-primary">Professional Details</h5>
            <ul className="list-group list-group-flush mb-3">
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Education</span>
                <strong>{profile.education || 'Not specified'}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Occupation</span>
                <strong>{profile.occupation || 'Not specified'}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Annual Income</span>
                <strong>{profile.annualIncome || 'Not specified'}</strong>
              </li>
            </ul>
          </div>

          <div className="col-md-6">
            <h5 className="text-primary">Social Media</h5>
            <ul className="list-group list-group-flush mb-3">
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Facebook</span>
                <strong>
                  {profile.facebookUrl ? (
                    <a href={profile.facebookUrl} target="_blank" rel="noopener noreferrer">
                      Profile
                    </a>
                  ) : (
                    'Not specified'
                  )}
                </strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Instagram</span>
                <strong>
                  {profile.instagramUrl ? (
                    <a href={profile.instagramUrl} target="_blank" rel="noopener noreferrer">
                      Profile
                    </a>
                  ) : (
                    'Not specified'
                  )}
                </strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>Twitter</span>
                <strong>
                  {profile.twitterUrl ? (
                    <a href={profile.twitterUrl} target="_blank" rel="noopener noreferrer">
                      Profile
                    </a>
                  ) : (
                    'Not specified'
                  )}
                </strong>
              </li>
              <li className="list-group-item d-flex justify-content-between align-items-center">
                <span>LinkedIn</span>
                <strong>
                  {profile.linkedinUrl ? (
                    <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">
                      Profile
                    </a>
                  ) : (
                    'Not specified'
                  )}
                </strong>
              </li>
            </ul>
          </div>
        </div>

        {profile.aboutMe && (
          <div className="mt-3">
            <h5 className="text-primary">About Me</h5>
            <div className="p-3 bg-light rounded">
              <p className="mb-0">{profile.aboutMe}</p>
            </div>
          </div>
        )}

        {profile.hobbies && (
          <div className="mt-3">
            <h5 className="text-primary">Hobbies</h5>
            <div className="p-3 bg-light rounded">
              <p className="mb-0">{profile.hobbies}</p>
            </div>
          </div>
        )}

        {profile.familyDetails && (
          <div className="mt-3">
            <h5 className="text-primary">Family Details</h5>
            <div className="p-3 bg-light rounded">
              <p className="mb-0">{profile.familyDetails}</p>
            </div>
          </div>
        )}

        {profile.expectations && (
          <div className="mt-3">
            <h5 className="text-primary">Expectations</h5>
            <div className="p-3 bg-light rounded">
              <p className="mb-0">{profile.expectations}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileInfoCard;


// // components/ProfileInfoCard.tsx
// import React from 'react';

// type Profile = {
//   education?: string;
//   occupation?: string;
//   religion?: string;
//   caste?: string;
//   height?: number;
//   maritalStatus?: string;
//   motherTongue?: string;
//   annualIncome?: string;
//   aboutMe?: string;
//   familyDetails?: string;
//   hobbies?: string;
//   expectations?: string;
//   sex?: 'Male' | 'Female' | 'Other';
//   birthday?: string;
//   district?: string;
// };

// const ProfileInfoCard = ({ profile }: { profile?: Profile }) => {
//   if (!profile) {
//     return (
//       <div className="card border-primary">
//         <div className="card-body">
//           <h5 className="card-title text-center">No Profile Information Yet</h5>
//           <p className="card-text text-center">Fill out the form to create your profile</p>
//         </div>
//       </div>
//     );
//   }

//   const calculateAge = (birthday: string) => {
//     if (!birthday) return '';
//     const birthDate = new Date(birthday);
//     const diff = Date.now() - birthDate.getTime();
//     const ageDate = new Date(diff);
//     return Math.abs(ageDate.getUTCFullYear() - 1970);
//   };

//   return (
//     <div className="card shadow-sm">
//       <div className="card-header bg-primary text-white">
//         <h4 className="mb-0">Current Profile Information</h4>
//       </div>
//       <div className="card-body">
//         <div className="row">
//           <div className="col-md-6">
//             <h5 className="text-primary">Basic Information</h5>
//             <ul className="list-group list-group-flush mb-3">
//               <li className="list-group-item d-flex justify-content-between align-items-center">
//                 <span>Gender</span>
//                 <strong>{profile.sex || 'Not specified'}</strong>
//               </li>
//               <li className="list-group-item d-flex justify-content-between align-items-center">
//                 <span>Age</span>
//                 <strong>{profile.birthday ? calculateAge(profile.birthday) + ' years' : 'Not specified'}</strong>
//               </li>
//               <li className="list-group-item d-flex justify-content-between align-items-center">
//                 <span>District</span>
//                 <strong>{profile.district || 'Not specified'}</strong>
//               </li>
//             </ul>
//           </div>
          
//           <div className="col-md-6">
//             <h5 className="text-primary">Personal Details</h5>
//             <ul className="list-group list-group-flush mb-3">
//               <li className="list-group-item d-flex justify-content-between align-items-center">
//                 <span>Height</span>
//                 <strong>{profile.height ? `${profile.height} cm` : 'Not specified'}</strong>
//               </li>
//               <li className="list-group-item d-flex justify-content-between align-items-center">
//                 <span>Marital Status</span>
//                 <strong>{profile.maritalStatus || 'Not specified'}</strong>
//               </li>
//               <li className="list-group-item d-flex justify-content-between align-items-center">
//                 <span>Religion</span>
//                 <strong>{profile.religion || 'Not specified'}</strong>
//               </li>
//             </ul>
//           </div>
//         </div>
        
//         {profile.aboutMe && (
//           <div className="mt-3">
//             <h5 className="text-primary">About Me</h5>
//             <div className="p-3 bg-light rounded">
//               <p className="mb-0">{profile.aboutMe}</p>
//             </div>
//           </div>
//         )}
        
//         {profile.hobbies && (
//           <div className="mt-3">
//             <h5 className="text-primary">Hobbies</h5>
//             <div className="p-3 bg-light rounded">
//               <p className="mb-0">{profile.hobbies}</p>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default ProfileInfoCard;