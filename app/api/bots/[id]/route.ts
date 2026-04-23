import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { botManager } from '@/lib/botManager';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const updatedBot = await prisma.bot.update({
      where: { id },
      data: {
        name: body.name,
        provider: body.provider,
        settings: body.settings ? JSON.stringify(body.settings) : undefined,
      }
    });
    
    return NextResponse.json(updatedBot);
  } catch (error) {
    console.error('Failed to update bot', error);
    return NextResponse.json({ error: 'Failed to update bot' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Stop the bot first if it's running
    await botManager.stopBot(id);
    
    // Delete from database (memories will be deleted due to Cascade)
    await prisma.bot.delete({
      where: { id }
    });
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Failed to delete bot', error);
    return NextResponse.json({ error: error.message || 'Failed to delete bot' }, { status: 500 });
  }
}
