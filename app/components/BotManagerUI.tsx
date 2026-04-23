'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Character = {
  id: string;
  name: string;
  systemPrompt: string;
};

type Bot = {
  id: string;
  name: string;
  token: string;
  status: string;
  characterId: string | null;
  character?: Character | null;
};

export default function BotManagerUI({ initialBots, initialCharacters }: { initialBots: Bot[], initialCharacters: Character[] }) {
  const router = useRouter();
  const [bots, setBots] = useState<Bot[]>(initialBots);
  const [characters, setCharacters] = useState<Character[]>(initialCharacters);

  // Form states
  const [newBotName, setNewBotName] = useState('');
  const [newBotToken, setNewBotToken] = useState('');
  const [selectedCharForBot, setSelectedCharForBot] = useState('');
  
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [newCharName, setNewCharName] = useState('');
  const [newCharBackground, setNewCharBackground] = useState('');
  const [newCharTraits, setNewCharTraits] = useState('');
  const [newCharRules, setNewCharRules] = useState('');
  const [newCharExamples, setNewCharExamples] = useState('');

  const handleAddCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { 
        name: newCharName, 
        background: newCharBackground,
        traits: newCharTraits,
        rules: newCharRules,
        exampleDialogues: newCharExamples
      };

      const url = editingCharId ? `/api/characters/${editingCharId}` : '/api/characters';
      const method = editingCharId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        resetCharForm();
        window.location.reload();
      } else {
        const data = await res.json();
        alert('操作失敗: ' + (data.error || '原因不明'));
      }
    } catch (err) {
      alert('網路請求失敗');
    }
  };

  const resetCharForm = () => {
    setEditingCharId(null);
    setNewCharName('');
    setNewCharBackground('');
    setNewCharTraits('');
    setNewCharRules('');
    setNewCharExamples('');
  };

  const startEditCharacter = (char: Character) => {
    setEditingCharId(char.id);
    setNewCharName(char.name);
    setNewCharBackground(char.background || '');
    setNewCharTraits(char.traits || '');
    setNewCharRules(char.rules || '');
    setNewCharExamples(char.exampleDialogues || '');
    // 捲動到表單
    document.getElementById('char-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAddBot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newBotName, token: newBotToken, characterId: selectedCharForBot || undefined })
      });
      if (res.ok) {
        setNewBotName('');
        setNewBotToken('');
        window.location.reload();
      } else {
        const data = await res.json();
        alert('建立機器人失敗: ' + (data.error || 'Token 可能重複或無效'));
      }
    } catch (err) {
      alert('網路請求失敗');
    }
  };

  const handleDeleteBot = async (botId: string) => {
    if (!confirm('確定要刪除此機器人嗎？所有的對話記憶也將會被刪除。')) return;
    try {
      const res = await fetch(`/api/bots/${botId}`, { method: 'DELETE' });
      if (res.ok) {
        window.location.reload();
      } else {
        const data = await res.json();
        alert('刪除失敗: ' + (data.error || '原因不明'));
      }
    } catch (err) {
      alert('網路請求失敗');
    }
  };

  const toggleBot = async (botId: string, currentStatus: string) => {
    const isOnline = currentStatus === 'ONLINE';
    const endpoint = isOnline ? `/api/bots/${botId}/stop` : `/api/bots/${botId}/start`;
    
    // Optimistic UI update
    setBots(bots.map(b => b.id === botId ? { ...b, status: isOnline ? '停止中...' : '啟動中...' } : b));
    
    try {
      const res = await fetch(endpoint, { method: 'POST' });
      if (!res.ok) {
        const data = await res.json();
        alert('切換狀態失敗: ' + (data.error || '請檢查 Discord Token 是否正確'));
      }
    } catch (err) {
      alert('連線至伺服器失敗');
    }
    // Hard refresh to sync DB status after short delay
    setTimeout(() => window.location.reload(), 1500);
  };

  const updateBotSettings = async (botId: string, newSettings: any) => {
    try {
      const res = await fetch(`/api/bots/${botId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: newSettings })
      });
      if (res.ok) {
        window.location.reload();
      }
    } catch (err) {
      alert('更新設定失敗');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
      
      {/* Bots Section */}
      <section>
        <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>🤖</span> 運行中的機器人
        </h2>
        <div className="grid">
          {bots.map((bot) => {
            const settings = JSON.parse(bot.settings || '{}');
            return (
              <div key={bot.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="flex-between">
                  <div>
                    <h3 style={{ fontSize: '1.2rem' }}>{bot.name}</h3>
                    <p style={{ fontSize: '0.8rem', opacity: 0.6 }}>{bot.discordTag || '尚未連線'}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button 
                      onClick={() => handleDeleteBot(bot.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', opacity: 0.6 }}
                      title="刪除機器人"
                    >
                      🗑️
                    </button>
                    <span className={`status-badge status-${bot.status}`}>
                      {bot.status === 'ONLINE' ? '在線' : bot.status === 'OFFLINE' ? '離線' : bot.status === 'ERROR' ? '錯誤' : bot.status}
                    </span>
                  </div>
                </div>

                <div style={{ padding: '0.8rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
                  <p style={{ fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '0.8rem', opacity: 0.5, letterSpacing: '1px' }}>核心設定</p>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label style={{ fontSize: '0.8rem' }}>AI 模型供應商</label>
                    <select 
                      value={bot.provider} 
                      onChange={e => fetch(`/api/bots/${bot.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ provider: e.target.value })
                      }).then(() => window.location.reload())}
                      style={{ padding: '0.4rem', fontSize: '0.85rem' }}
                    >
                      <option value="GEMINI">Google Gemini (2.5 Flash)</option>
                      <option value="OPENAI">OpenAI (GPT-4o)</option>
                    </select>
                  </div>

                  <p style={{ fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '0.8rem', opacity: 0.5, letterSpacing: '1px' }}>功能開關</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={settings.mentionOnly || false} 
                        onChange={e => updateBotSettings(bot.id, { ...settings, mentionOnly: e.target.checked })}
                      />
                      僅在被標記 (@) 時回覆
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={settings.showTyping !== false} 
                        onChange={e => updateBotSettings(bot.id, { ...settings, showTyping: e.target.checked })}
                      />
                      顯示打字中狀態
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={settings.streaming !== false} 
                        onChange={e => updateBotSettings(bot.id, { ...settings, streaming: e.target.checked })}
                      />
                      啟用串流回覆效果
                    </label>
                  </div>
                </div>

                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  角色設定: <strong style={{ color: '#fff' }}>{bot.character?.name || '未設定'}</strong>
                </p>
                <button 
                  className={`btn ${bot.status === 'ONLINE' ? 'btn-danger' : 'btn-success'}`}
                  style={{ width: '100%', padding: '1rem' }}
                  onClick={() => toggleBot(bot.id, bot.status)}
                  disabled={bot.status === '啟動中...' || bot.status === '停止中...'}
                >
                {bot.status === 'ONLINE' ? '🔴 停止機器人' : '🟢 啟動機器人'}
              </button>
            </div>
            );
          })}
          
          <div className="card" style={{ borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.2)' }}>
            <h3 style={{ marginBottom: '1.5rem', opacity: 0.8 }}>+ 新增 Discord 機器人</h3>
            <form onSubmit={handleAddBot}>
              <div className="form-group">
                <label>機器人顯示名稱</label>
                <input required placeholder="例如: 小精靈" value={newBotName} onChange={e => setNewBotName(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Discord Bot Token</label>
                <input required type="password" placeholder="MTAx..." value={newBotToken} onChange={e => setNewBotToken(e.target.value)} />
              </div>
              <div className="form-group">
                <label>綁定角色設定</label>
                <select value={selectedCharForBot} onChange={e => setSelectedCharForBot(e.target.value)}>
                  <option value="">選擇現有角色...</option>
                  {characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <button className="btn" type="submit" style={{ width: '100%', marginTop: '0.5rem' }}>建立並加入清單</button>
            </form>
          </div>
        </div>
      </section>

      {/* Characters Section */}
      <section>
        <h2 style={{ marginBottom: '1.5rem', color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>🎭</span> 角色設定與人格 (Personas)
        </h2>
        <div className="grid">
          {characters.map((char) => (
            <div key={char.id} className="card" style={{ borderLeft: '4px solid #8b5cf6' }}>
              <div className="flex-between">
                <h3 style={{ marginBottom: '0.5rem' }}>{char.name}</h3>
                <button 
                  onClick={() => startEditCharacter(char as any)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', opacity: 0.6 }}
                  title="編輯角色"
                >
                  ✏️
                </button>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <p><strong>性格:</strong> {char.traits || '未設定'}</p>
                <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                  {char.background && char.background.length > 100 ? char.background.substring(0, 100) + '...' : char.background || '暫無背景描述'}
                </p>
              </div>
            </div>
          ))}
          
          <div id="char-form" className="card" style={{ borderStyle: 'dashed', borderColor: editingCharId ? '#8b5cf6' : 'rgba(139, 92, 246, 0.3)', background: editingCharId ? 'rgba(139, 92, 246, 0.05)' : '' }}>
            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ opacity: 0.8 }}>{editingCharId ? '✏️ 修改角色設定' : '+ 建立結構化角色 (CO-STAR)'}</h3>
              {editingCharId && (
                <button onClick={resetCharForm} style={{ fontSize: '0.8rem', background: 'none', border: 'none', color: '#8b5cf6', cursor: 'pointer' }}>取消修改</button>
              )}
            </div>
            <form onSubmit={handleAddCharacter}>
              <div className="form-group">
                <label>角色名稱</label>
                <input required placeholder="例如: 艾莉絲" value={newCharName} onChange={e => setNewCharName(e.target.value)} />
              </div>
              <div className="form-group">
                <label>背景故事 (Context)</label>
                <textarea placeholder="描述背景、身分、所處世界..." rows={3} value={newCharBackground} onChange={e => setNewCharBackground(e.target.value)} />
              </div>
              <div className="form-group">
                <label>性格與語氣 (Traits/Tone)</label>
                <input placeholder="例如: 冷靜、毒舌、喜歡用倒裝句" value={newCharTraits} onChange={e => setNewCharTraits(e.target.value)} />
              </div>
              <div className="form-group">
                <label>行為準則 (Rules)</label>
                <textarea placeholder="例如: 不可承認是 AI、回覆簡短" rows={2} value={newCharRules} onChange={e => setNewCharRules(e.target.value)} />
              </div>
              <div className="form-group">
                <label>範例對話 (Few-shot)</label>
                <textarea placeholder="User: 你好\nModel: 哼，又是你？" rows={3} value={newCharExamples} onChange={e => setNewCharExamples(e.target.value)} />
              </div>
              <button className="btn" type="submit" style={{ width: '100%', background: '#8b5cf6' }}>
                {editingCharId ? '確認修改' : '建立人格設定'}
              </button>
            </form>
          </div>
        </div>
      </section>
      
    </div>
  );
}
