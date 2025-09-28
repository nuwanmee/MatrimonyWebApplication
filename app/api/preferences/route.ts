// app/api/preferences/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UserPreferences } from '@/types/preferences';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = parseInt(session.user.id);
  const preferences: UserPreferences = await request.json();

  try {
    const weightSettings = {
      weights: {
        age: preferences.ageRange.weight,
        height: preferences.heightRange.weight,
        location: preferences.locations.weight,
        religion: preferences.religion.weight,
        caste: preferences.caste.weight,
        education: preferences.education.weight
      }
    };

    const savedPreferences = await prisma.preference.upsert({
      where: { userId },
      update: {
        ageRangeMin: preferences.ageRange.min,
        ageRangeMax: preferences.ageRange.max,
        heightRangeMin: preferences.heightRange.min,
        heightRangeMax: preferences.heightRange.max,
        preferredLocation: preferences.locations.districts.join(','),
        preferredReligion: preferences.religion.value || null,
        preferredCaste: preferences.caste.value || null,
        preferredEducation: preferences.education.value || null,
        otherPreferences: JSON.stringify(weightSettings)
      },
      create: {
        userId,
        ageRangeMin: preferences.ageRange.min,
        ageRangeMax: preferences.ageRange.max,
        heightRangeMin: preferences.heightRange.min,
        heightRangeMax: preferences.heightRange.max,
        preferredLocation: preferences.locations.districts.join(','),
        preferredReligion: preferences.religion.value || null,
        preferredCaste: preferences.caste.value || null,
        preferredEducation: preferences.education.value || null,
        otherPreferences: JSON.stringify(weightSettings)
      }
    });

    return NextResponse.json(savedPreferences);
  } catch (error) {
    console.error('Error saving preferences:', error);
    return NextResponse.json(
      { error: 'Failed to save preferences' },
      { status: 500 }
    );
  }
}
