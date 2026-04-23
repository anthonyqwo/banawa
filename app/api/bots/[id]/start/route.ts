import { NextResponse } from 'next/server';
import { botManager } from '@/lib/botManager';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await botManager.startBot(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Failed to start bot', error);
    return NextResponse.json({ error: error.message || 'Failed to start bot' }, { status: 500 });
  }
}
