## Playground Story Buddy

**Playground Story Buddy** is a small real‑time AI demo built with React and Node.js.  
It shows a colorful playground image and lets a child have a 1‑minute spoken conversation with an AI “buddy” about what they see in the picture.

> Note: Save your favourite UI screenshot as `screenshot.png` in the project root to have it show up below.

![Playground Story Buddy screenshot](./screenshot.png)

### Features

- **Engaging visual**: Local playground image shown on screen in a card layout.
- **1‑minute guided conversation**:
  - AI initiates the chat and asks simple, kid‑friendly questions.
  - Conversation runs for up to 60 seconds with a visible countdown.
- **Voice interaction**:
  - AI responses are spoken using the browser’s Speech Synthesis API.
  - When available, the browser’s Speech Recognition API captures the child’s voice and sends it back to the backend.
- **Tool‑driven UI feedback**:
  - The backend can return a `changeBackgroundColor` action.
  - The React app applies this to change the background to a fun color during the conversation.
- **Graceful fallback**:
  - If the OpenAI API quota is exceeded, the backend returns friendly scripted responses so the demo still works.

### Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: Plain CSS with a clean, child‑friendly layout
- **Backend**: Node.js + Express
- **LLM**: OpenAI Chat Completions API (via `openai` SDK), with a tool definition for background color changes

### Project Structure (key files)

- `src/App.tsx` – main React UI and client‑side conversation loop (timer, speech in/out, tool handling).
- `src/App.css` – layout and styles for the playground card, chat panel, timer, and mic indicator.
- `public/playground.jpg` – local playground image shown in the UI.
- `server/server.js` – Express server exposing `POST /api/chat`, calling OpenAI and mapping tool calls to UI actions or fallback text.
- `.env` – stores `OPENAI_API_KEY` (not committed to git).

### Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Create a `.env` file in the project root:

   ```bash
   OPENAI_API_KEY=your_openai_api_key_here
   ```

3. **Run the backend**

   ```bash
   npm run server
   ```

   The server will listen on `http://localhost:5174`.

4. **Run the frontend**

   ```bash
   npm run dev
   ```

   Open the URL shown in the terminal (usually `http://localhost:5173`).

### How to Use

1. Open the app in **Google Chrome**.
2. Allow microphone access when prompted.
3. Look at the playground image and click **Start 1‑minute chat**.
4. Listen to the AI buddy, then answer out loud when you see **“Listening to you…”** with the green mic indicator.
5. Watch the chat transcript and background color changes as the 1‑minute conversation continues.

