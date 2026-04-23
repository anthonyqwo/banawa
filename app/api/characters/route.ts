import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const characters = await prisma.character.findMany();
    return NextResponse.json(characters);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch characters' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const character = await prisma.character.create({
      data: {
        name: body.name,
        systemPrompt: body.systemPrompt || '', // 作為後備
        background: body.background || '',
        traits: body.traits || '',
        rules: body.rules || '',
        exampleDialogues: body.exampleDialogues || '',
        avatarUrl: body.avatarUrl || null,
      }
    });
    return NextResponse.json(character);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create character' }, { status: 500 });
  }
}
