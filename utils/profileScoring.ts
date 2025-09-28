

// utils/profileScoring.ts
import { UserPreferences } from '@/types/preferences';

export interface ProfileWithDetails {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth?: string | Date;
  education?: string;
  occupation?: string;
  religion?: string;
  caste?: string;
  profilePicture?: string;
  receivedProposals?: Array<{
    senderId: number;
    receiverId: number;
    status: string;
  }>;
  sentProposals?: Array<{
    senderId: number;
    receiverId: number;
    status: string;
  }>;
  profile?: {
    profileId?: string;
    district?: string;
    aboutMe?: string;
    height?: number;
    photos?: Array<{
      url: string;
      isMain: boolean;
    }>;
  };
  matchScore?: number;
  age?: number;
}

export function calculateAge(dateOfBirth: string | Date): number {
  const dob = typeof dateOfBirth === 'string' ? new Date(dateOfBirth) : dateOfBirth;
  const today = new Date();
  
  let age = today.getFullYear() - dob.getFullYear();
  const monthDifference = today.getMonth() - dob.getMonth();
  
  if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  
  return age;
}

export function calculatePreferenceMatchScore(preferences: UserPreferences, profile: ProfileWithDetails): number {
  let score = 0;
  let totalPossibleScore = 0;

  // Helper function for flexible matching with partial scores
  const calculateMatchScore = (
    value: any,
    preferredValue: any,
    weight: number,
    options?: {
      isRange?: boolean;
      min?: number;
      max?: number;
      buffer?: number;
    }
  ) => {
    if (!value || (!preferredValue && !options?.isRange)) return 0;

    // Exact match for non-range values
    if (!options?.isRange) {
      return value === preferredValue ? weight : 0;
    }

    // Range matching with buffer zone
    if (options?.isRange && typeof value === 'number') {
      if (value >= options.min! && value <= options.max!) {
        return weight; // Full score for exact match
      }
      if (options.buffer && (
        (value >= options.min! - options.buffer && value < options.min!) ||
        (value > options.max! && value <= options.max! + options.buffer)
      )) {
        return weight * 0.5; // Half score for buffer zone
      }
    }
    
    return 0;
  };

  // Age matching (uses cached age if available, otherwise calculates)
  if (preferences.ageRange.weight.enabled) {
    const age = profile.age || (profile.dateOfBirth ? calculateAge(profile.dateOfBirth) : 0);
    if (age > 0) { // Only score if we have a valid age
      score += calculateMatchScore(
        age,
        null, // Not used for range matching
        preferences.ageRange.weight.weight,
        {
          isRange: true,
          min: preferences.ageRange.min,
          max: preferences.ageRange.max,
          buffer: 5 // 5 year buffer zone
        }
      );
    }
    totalPossibleScore += preferences.ageRange.weight.weight;
  }

  // Height matching
  if (preferences.heightRange.weight.enabled && profile.profile?.height) {
    score += calculateMatchScore(
      profile.profile.height,
      null, // Not used for range matching
      preferences.heightRange.weight.weight,
      {
        isRange: true,
        min: preferences.heightRange.min,
        max: preferences.heightRange.max,
        buffer: 5 // 5cm buffer zone
      }
    );
    totalPossibleScore += preferences.heightRange.weight.weight;
  }

  // Location matching
  if (preferences.locations.weight.enabled && profile.profile?.district) {
    const isLocationMatch = preferences.locations.districts.length === 0 || 
                           preferences.locations.districts.includes(profile.profile.district);
    score += isLocationMatch ? preferences.locations.weight.weight : 0;
    totalPossibleScore += preferences.locations.weight.weight;
  }

  // Religion matching
  if (preferences.religion.weight.enabled && preferences.religion.value && profile.religion) {
    score += calculateMatchScore(
      profile.religion,
      preferences.religion.value,
      preferences.religion.weight.weight
    );
    totalPossibleScore += preferences.religion.weight.weight;
  }

  // Caste matching
  if (preferences.caste.weight.enabled && preferences.caste.value && profile.caste) {
    score += calculateMatchScore(
      profile.caste,
      preferences.caste.value,
      preferences.caste.weight.weight
    );
    totalPossibleScore += preferences.caste.weight.weight;
  }

  // Education matching
  if (preferences.education.weight.enabled && preferences.education.value && profile.education) {
    score += calculateMatchScore(
      profile.education,
      preferences.education.value,
      preferences.education.weight.weight
    );
    totalPossibleScore += preferences.education.weight.weight;
  }

  // Return 0 if no criteria were evaluated
  if (totalPossibleScore === 0) return 0;

  // Calculate percentage score (rounded to nearest integer)
  return Math.min(100, Math.round((score / totalPossibleScore) * 100));
}

// MISSING FUNCTION - This was the cause of your error
export function sortProfilesByMatchScore(profiles: ProfileWithDetails[]): ProfileWithDetails[] {
  return [...profiles].sort((a, b) => {
    const scoreA = a.matchScore || 0;
    const scoreB = b.matchScore || 0;
    
    // Sort by match score descending (highest first)
    if (scoreA !== scoreB) {
      return scoreB - scoreA;
    }
    
    // If match scores are equal, sort by name as secondary criteria
    const nameA = `${a.firstName} ${a.lastName}`.toLowerCase();
    const nameB = `${b.firstName} ${b.lastName}`.toLowerCase();
    return nameA.localeCompare(nameB);
  });
}

