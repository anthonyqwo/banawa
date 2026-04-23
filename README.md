# Banawa - 進階 Discord AI 角色管理系統

Banawa 是一個基於 Next.js 開發的強大 Discord 機器人管理後台，專為「沉浸式 AI 角色扮演」而設計。它整合了 Google Gemini 與 OpenAI 雙引擎，並具備自動化的長線記憶摘要功能，讓 AI 角色能長期維持穩定的性格與劇情記憶。

## 🌟 核心特色

- **🤖 雙引擎切換**：支援 Google Gemini 2.5 Flash 與 OpenAI GPT-4o，可針對不同機器人設定獨立的 AI 大腦。
- **📜 結構化提示詞 (CO-STAR)**：內建 XML 標籤化的系統指令架構，大幅提升角色扮演的穩定性與指令遵循率。
- **🧠 長線記憶系統 (Long-term Memory)**：
    - **自動摘要**：當對話達到一定長度（20 則），系統會自動在背景生成對話大綱。
    - **劇情注入**：生成的摘要會作為未來對話的上下文，解決 AI 模型長對話「失憶」的痛點。
- **⚡ 精緻互動體驗**：
    - **串流回覆 (Streaming)**：支援逐字編輯訊息，呈現流暢的打字思考效果。
    - **身份識別**：精準辨識 Discord 使用者身份，並在 Prompt 中正確對應。
    - **狀態模擬**：可設定是否顯示 Discord 的「正在輸入中...」狀態。
- **🛠️ 全能管理後台**：
    - **人格 CRUD**：即時修改角色背景、性格、規則與範例對話。
    - **機器人監控**：一鍵啟動/停止多個 Discord 機器人，即時查看連線狀態與 Discord Tag。
    - **靈活開關**：提供「僅標記 (@) 時回覆」、「私訊支援」等進階行為控制。

## 🚀 技術棧

- **前端/後端**：Next.js (App Router)
- **資料庫**：SQLite + Prisma (支援高效的對話記憶儲存)
- **AI SDK**：`@google/generative-ai` & `openai`
- **機器人框架**：`discord.js`
- **設計美學**：Vanilla CSS (現代暗色系介面 + 動態微互動)

## 📦 安裝步驟

1. **複製專案**：
   ```bash
   git clone <your-repo-url>
   cd banawa
   ```

2. **安裝依賴**：
   ```bash
   npm install
   ```

3. **環境變數設定**：
   建立 `.env` 檔案並填入以下內容：
   ```env
   DATABASE_URL="file:./dev.db"
   GEMINI_API_KEY="您的_Google_AI_API_Key"
   OPENAI_API_KEY="您的_OpenAI_API_Key"
   ```

4. **初始化資料庫**：
   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   ```

5. **啟動開發伺服器**：
   ```bash
   npm run dev
   ```
   打開 [http://localhost:3000](http://localhost:3000) 即可進入管理後台。

## 💡 使用指南

1. **建立人格**：在「人格設定」區塊，利用 CO-STAR 框架填寫角色的背景故事、性格與行為準則。
2. **新增機器人**：從 [Discord Developer Portal](https://discord.com/developers/applications) 獲取 Bot Token，輸入後台並綁定對應的人格。
3. **啟動與測試**：點擊「啟動機器人」，當狀態變為「在線」時，即可在 Discord 中與它對話。
4. **即時微調**：
    - 點擊角色卡片右上角的 `✏️` 即可即時修改性格，機器人會立即採用新設定。
    - 在機器人卡片中切換「核心設定」，可隨時在 Gemini 與 OpenAI 之間切換。

## 🛡️ 注意事項

- **配額限制**：若使用 Gemini 免費層級，請注意每分鐘請求次數限制（429 錯誤）。系統已內建配額用盡的提示。
- **程序管理**：若開發環境出現 Port 衝突，請確保關閉舊的 Node.js 處理程序。

## 📄 授權

MIT License.
