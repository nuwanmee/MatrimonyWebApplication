
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const plans = [
      {
        id: 1,
        name: 'Free',
        description: 'Basic access to MatrimonyMatch features',
        price: 0,
        duration: 7,
        features: 'Profile viewing,Limited messaging',
        isPopular: false,
        isActive: true,
      },
      {
        id: 2,
        name: 'Premium',
        description: 'Enhanced features for better matchmaking',
        price: 1000,
        duration: 30,
        features: 'Unlimited messaging,Advanced search filters,Profile highlighting',
        isPopular: true,
        isActive: true,
      },
      {
        id: 3,
        name: 'Gold',
        description: 'Premium features with extended duration',
        price: 2000,
        duration: 90,
        features: 'Unlimited messaging,Advanced search filters,Profile highlighting,Priority support',
        isPopular: false,
        isActive: true,
      },
    ];

    for (const plan of plans) {
      await prisma.plan.upsert({
        where: { id: plan.id },
        update: plan,
        create: plan,
      });
    }

    const activePlans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });

    return NextResponse.json(activePlans);
  } catch (error) {
    console.error('Error fetching plans:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
