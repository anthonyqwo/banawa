import { Client, GatewayIntentBits, Partials, Message } from 'discord.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import prisma from './prisma';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });

class BotManager {
  private clients: Map<string, Client> = new Map();

  public async startBot(botId: string) {
    if (this.clients.has(botId)) {
      console.log(`Bot ${botId} is already running.`);
      return;
    }

    const botConfig = await prisma.bot.findUnique({
      where: { id: botId },
      include: { character: true },
    });

    if (!botConfig || !botConfig.token) {
      throw new Error(`找不到機器人設定或 Token (ID: ${botId})`);
    }

    const client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
      ],
      partials: [Partials.Message, Partials.Channel],
    });

    client.once('ready', async () => {
      const tag = client.user?.tag || 'Unknown Bot';
      console.log(`Logged in as ${tag}!`);
      await prisma.bot.update({
        where: { id: botId },
        data: { 
          status: 'ONLINE',
          discordTag: tag 
        },
      });
    });

    client.on('messageCreate', async (message: Message) => {
      if (message.author.bot) return;
      if (!client.user) return;

      // 取得設定
      const settings = JSON.parse(botConfig.settings || '{}');

      // 如果開啟了「僅限標記」，但訊息沒有標記機器人，則不予理會
      if (settings.mentionOnly && !message.mentions.has(client.user.id)) {
        return;
      }

      await this.handleMessage(botId, botConfig, message);
    });

    try {
      await client.login(botConfig.token);
      this.clients.set(botId, client);
    } catch (error) {
      console.error(`Failed to login bot ${botId}`, error);
      await prisma.bot.update({
        where: { id: botId },
        data: { status: 'ERROR' },
      });
      throw error;
    }
  }

  public async stopBot(botId: string) {
    const client = this.clients.get(botId);
    if (client) {
      client.destroy();
      this.clients.delete(botId);
    }
    await prisma.bot.update({
      where: { id: botId },
      data: { status: 'OFFLINE' },
    });
  }

  /**
   * 系統化處理對話上下文與生成回應 (支援串流與身份識別)
   */
  private async handleMessage(botId: string, botConfig: any, message: Message) {
    const channelId = message.channel.id;
    const userId = message.author.id;
    const userName = message.member?.displayName || message.author.username;
    const settings = JSON.parse(botConfig.settings || '{}');
    
    const cleanContent = message.cleanContent.trim();
    if (!cleanContent) return;

    const contentWithIdentity = `[${userName}]: ${cleanContent}`;

    // 儲存使用者訊息
    await prisma.memory.create({
      data: {
        botId,
        channelId,
        userId,
        role: 'user',
        content: contentWithIdentity,
      },
    });

    // 根據設定顯示「正在輸入中」
    if (settings.showTyping && 'sendTyping' in message.channel) {
      await message.channel.sendTyping();
    }

    // 1. 獲取上下文與摘要
    const [history, summary] = await Promise.all([
      prisma.memory.findMany({
        where: { botId, channelId },
        orderBy: { createdAt: 'desc' },
        take: 20, // 短期精確記憶
      }),
      prisma.channelSummary.findUnique({
        where: { botId_channelId: { botId, channelId } }
      })
    ]);
    
    const sortedHistory = history.reverse();
    const char = botConfig.character;

    // 2. 建造結構化系統提示詞 (XML 標籤化)
    const structuredSystemPrompt = `
<system_instruction>
  <bot_identity>
    <name>${botConfig.name}</name>
    <role_name>${char?.name || 'Assistant'}</role_name>
    <background>${char?.background || 'A helpful AI assistant.'}</background>
    <personality_traits>${char?.traits || 'Kind, helpful, and logical.'}</personality_traits>
  </bot_identity>

  <operational_constraints>
    <rule>永遠不要跳脫角色。不要承認自己是 AI。</rule>
    <rule>使用符合角色身份的語氣與用詞，保持對話自然、像真人一樣。</rule>
    <rule>你會在對話歷史中看到 [使用者名稱] 標籤，這僅供你識別說話者，請勿在回覆中輸出中括號 []。</rule>
    <rule>不需要在每句話都直呼使用者的名字。只有在必要時（如打招呼、強調或對話轉折）才自然地提及對方的名字。</rule>
    ${char?.rules ? `<additional_rules>${char.rules}</additional_rules>` : ''}
  </operational_constraints>

  ${char?.exampleDialogues ? `
  <example_dialogues>
    ${char.exampleDialogues}
  </example_dialogues>` : ''}

  ${summary ? `
  <conversation_summary>
    這是在這段對話之前的劇情大綱：
    ${summary.content}
  </conversation_summary>` : ''}
</system_instruction>
`.trim();

    try {
      let fullResponse = '';
      
      if (botConfig.provider === 'OPENAI') {
        // --- OpenAI 實作 ---
        const openaiHistory: any[] = [
          { role: 'system', content: structuredSystemPrompt },
          ...sortedHistory.slice(0, -1).map(h => ({
            role: h.role === 'model' ? 'assistant' : 'user',
            content: h.content
          })),
          { role: 'user', content: contentWithIdentity }
        ];

        if (settings.streaming !== false) {
          const stream = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: openaiHistory,
            stream: true,
          });

          let lastSentResponse = '';
          let replyMessage: Message | null = null;
          let updateTimer = setInterval(async () => {
            if (!replyMessage || fullResponse === lastSentResponse) return;
            try {
              await replyMessage.edit(fullResponse.substring(0, 2000));
              lastSentResponse = fullResponse;
            } catch (e) {}
          }, 1500);

          for await (const chunk of stream) {
            fullResponse += chunk.choices[0]?.delta?.content || '';
            if (!replyMessage && fullResponse) {
              replyMessage = await message.reply('*(正在思考...)*');
            }
          }

          clearInterval(updateTimer);
          if (replyMessage) await replyMessage.edit(fullResponse.substring(0, 2000));
        } else {
          const completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: openaiHistory,
          });
          fullResponse = completion.choices[0].message.content || '';
          await message.reply(fullResponse);
        }
      } else {
        // --- Gemini 實作 (現有邏輯) ---
        const model = genAI.getGenerativeModel({ 
          model: 'gemini-2.5-flash', 
          systemInstruction: structuredSystemPrompt,
        });

        const geminiHistory = [];
        let lastRole = null;
        for (const h of sortedHistory.slice(0, -1)) {
          const currentRole = h.role === 'model' ? 'model' : 'user';
          if (currentRole === lastRole) {
            (geminiHistory[geminiHistory.length - 1].parts[0] as any).text += `\n${h.content}`;
          } else {
            geminiHistory.push({ role: currentRole, parts: [{ text: h.content }] });
            lastRole = currentRole;
          }
        }

        const chat = model.startChat({ history: geminiHistory });

        if (settings.streaming !== false) {
          const result = await chat.sendMessageStream(contentWithIdentity);
          let lastSentResponse = '';
          let replyMessage: Message | null = null;
          let updateTimer = setInterval(async () => {
            if (!replyMessage || fullResponse === lastSentResponse) return;
            try {
              await replyMessage.edit(fullResponse.substring(0, 2000));
              lastSentResponse = fullResponse;
            } catch (e) {}
          }, 1500);

          for await (const chunk of result.stream) {
            fullResponse += chunk.text();
            if (!replyMessage) replyMessage = await message.reply('*(正在思考...)*');
          }

          clearInterval(updateTimer);
          if (replyMessage) await replyMessage.edit(fullResponse.substring(0, 2000));
        } else {
          const result = await chat.sendMessage(contentWithIdentity);
          fullResponse = result.response.text();
          await message.reply(fullResponse);
        }
      }

      // 共通後續處理 (儲存記憶、觸發摘要)
      this.saveResponseToMemory(botId, channelId, botConfig.id, fullResponse);
      this.checkAndTriggerSummary(history, botId, channelId, structuredSystemPrompt, sortedHistory, botConfig.provider);

    } catch (error: any) {
      console.error('生成錯誤:', error);
      const errorMsg = error.status === 429 ? '配額用完了，請稍後再試。' : '思緒混亂中...';
      await message.reply(errorMsg);
    }
  }

  private async saveResponseToMemory(botId: string, channelId: string, botIdInConfig: string, content: string) {
    await prisma.memory.create({
      data: { botId, channelId, userId: botIdInConfig, role: 'model', content },
    });
  }

  private checkAndTriggerSummary(history: any[], botId: string, channelId: string, prompt: string, sorted: any[], provider: string) {
    if (history.length >= 20) {
      this.updateChannelSummary(botId, channelId, prompt, sorted, provider);
    }
  }

  /**
   * 背景執行：更新對話摘要以節省 Context 並保持長線記憶
   */
  private async updateChannelSummary(botId: string, channelId: string, systemPrompt: string, history: any[], provider: string) {
    try {
      const dialogueText = history.map(h => `${h.role}: ${h.content}`).join('\n');
      const prompt = `
請為以下對話撰寫一個簡短的大綱摘要（100字以內），保留關鍵的劇情進展與重要事實。
這將作為機器人未來的長線記憶。

現有背景設定：
${systemPrompt}

近期對話內容：
${dialogueText}

摘要：`;

      let summaryContent = '';
      if (provider === 'OPENAI') {
        const res = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }]
        });
        summaryContent = res.choices[0].message.content || '';
      } else {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const result = await model.generateContent(prompt);
        summaryContent = result.response.text();
      }

      await prisma.channelSummary.upsert({
        where: { botId_channelId: { botId, channelId } },
        update: { content: summaryContent },
        create: { botId, channelId, content: summaryContent }
      });
      
      console.log(`[Summary Updated] Bot: ${botId}, Channel: ${channelId}`);
    } catch (err) {
      console.error('更新摘要失敗:', err);
    }
  }
}

const globalForBotManager = global as unknown as { botManager: BotManager }
export const botManager = globalForBotManager.botManager || new BotManager()

if (process.env.NODE_ENV !== 'production') globalForBotManager.botManager = botManager

export default botManager;
