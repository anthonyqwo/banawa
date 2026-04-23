import prisma from '@/lib/prisma';
import BotManagerUI from './components/BotManagerUI';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const bots = await prisma.bot.findMany({
    include: { character: true }
  });
  
  const characters = await prisma.character.findMany();

  return (
    <main className="container animate-fade-in">
      <div className="header">
        <h1>Discord RP Bot Manager</h1>
        <p>Manage your AI personas and Discord instances seamlessly.</p>
      </div>
      
      <BotManagerUI initialBots={bots} initialCharacters={characters} />
    </main>
  );
}
