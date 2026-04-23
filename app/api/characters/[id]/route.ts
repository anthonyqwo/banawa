import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const updatedCharacter = await prisma.character.update({
      where: { id },
      data: {
        name: body.name,
        background: body.background,
        traits: body.traits,
        rules: body.rules,
        exampleDialogues: body.exampleDialogues,
      }
    });
    
    return NextResponse.json(updatedCharacter);
  } catch (error: any) {
    console.error('Failed to update character', error);
    return NextResponse.json({ error: 'Failed to update character' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.character.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to delete character' }, { status: 500 });
  }
}
