import { useState, useEffect } from 'react';
import { ProfileWithDetails, calculatePreferenceMatchScore, sortProfilesByMatchScore } from '@/profileScoring';
import { UserPreferences } from '@/types/preferences';
import PreferenceForm from '@/components/PreferenceForm';
import ProfileCard from './ProfileCard';

// If you use a Dialog/Modal component, import it here
import Dialog from '@mui/material/Dialog'; // or your preferred dialog/modal

interface ProfileListProps {
  initialProfiles: ProfileWithDetails[];
  initialPreferences: UserPreferences;
  districts: string[];
  religions: string[];
  castes: string[];
  educationLevels: string[];
  currentUserId: number;
}

export default function ProfileList({
  initialProfiles,
  initialPreferences,
  districts,
  religions,
  castes,
  educationLevels,
  currentUserId,
}: ProfileListProps) {
  const [profiles, setProfiles] = useState<ProfileWithDetails[]>(initialProfiles);
  const [preferences, setPreferences] = useState<UserPreferences>(initialPreferences);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    console.log('Preferences changed:', preferences);
    if (profiles.length > 0) {
      console.log('Updating scores with current profiles');
      updateProfileScores(profiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences]);

  const updateProfileScores = (profilesToScore: ProfileWithDetails[]) => {
    console.log('Starting score update with prefs:', preferences);
    const scoredProfiles = profilesToScore.map(profile => {
      const { totalScore, breakdown } = calculatePreferenceMatchScore(preferences, profile);
      console.log(`Profile ${profile.id} score:`, totalScore, breakdown);
      return { ...profile, matchScore: totalScore, scoreBreakdown: breakdown };
    });

    const sortedProfiles = sortProfilesByMatchScore(scoredProfiles);
    console.log('Sorted profiles:', sortedProfiles.map(p => `${p.id}:${p.matchScore}`));
    setProfiles(sortedProfiles);
  };

  const handlePreferencesChange = (newPreferences: UserPreferences) => {
    setPreferences(newPreferences);
    setDialogOpen(false); // close dialog after save
    // updateProfileScores(profiles); // Not needed, useEffect will trigger
  };

  return (
    <div>
      <button onClick={() => setDialogOpen(true)}>Edit Preferences</button>
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
        <div style={{ padding: '1rem', minWidth: 350 }}>
          <PreferenceForm
            initialPreferences={preferences}
            onPreferencesChange={handlePreferencesChange}
            districts={districts}
            religions={religions}
            castes={castes}
            educationLevels={educationLevels}
            userId={currentUserId}
          />
        </div>
      </Dialog>
      <div className="profile-list-grid">
        {profiles.map(profile => (
          <ProfileCard key={profile.id} profile={profile} currentUserId={currentUserId} />
        ))}
      </div>
    </div>
  );
}


