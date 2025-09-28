
import { UserPreferences } from '@/types/preferences';
export function convertPreferenceFromDB(dbPreference: any): UserPreferences {
  return {
    ageRange: {
      min: dbPreference.ageMin || 18,
      max: dbPreference.ageMax || 50,
      weight: {
        weight: dbPreference.ageWeight || 70,
        enabled: dbPreference.ageEnabled ?? true
      }
    },
    heightRange: {
      min: dbPreference.heightMin || 150,
      max: dbPreference.heightMax || 190,
      weight: {
        weight: dbPreference.heightWeight || 50,
        enabled: dbPreference.heightEnabled ?? true
      }
    },
    locations: {
      districts: dbPreference.locations ? JSON.parse(dbPreference.locations) : [],
      weight: {
        weight: dbPreference.locationsWeight || 80,
        enabled: dbPreference.locationsEnabled ?? true
      }
    },
    religion: {
      value: dbPreference.religion || null,
      weight: {
        weight: dbPreference.religionWeight || 60,
        enabled: dbPreference.religionEnabled ?? false
      }
    },
    caste: {
      value: dbPreference.caste || null,
      weight: {
        weight: dbPreference.casteWeight || 40,
        enabled: dbPreference.casteEnabled ?? false
      }
    },
    education: {
      value: dbPreference.education || null,
      weight: {
        weight: dbPreference.educationWeight || 50,
        enabled: dbPreference.educationEnabled ?? false
      }
    }
  };
}
