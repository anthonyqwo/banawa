import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const bots = await prisma.bot.findMany({
      include: { character: true }
    });
    return NextResponse.json(bots);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch bots' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const bot = await prisma.bot.create({
      data: {
        name: body.name,
        token: body.token,
        characterId: body.characterId || null,
      }
    });
    return NextResponse.json(bot);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create bot' }, { status: 500 });
  }
}
