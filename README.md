# ShortContent AI — Human-Like and Hallucination-Aware Short-Form Content Generation Using Small Language Models

**ShortContent AI** is a research-grade web platform and inference pipeline designed for generating high-impact, natural-sounding short-form content (blogs, LinkedIn posts, X threads, product descriptions, newsletter segments, and social captions) using parameter-efficient **Small Language Models (SLMs)** hosted on **NVIDIA NIM**.

The primary academic and engineering focus is to maximize natural human cadence and readability while drastically reducing unsupported factual claims, invented statistics, and hallucinations through strict context-boundary grounding.

---

## 🌟 Key Capabilities & Architectural Highlights

### 1. ChatGPT/Gemini-Style Research Interface
- **Collapsible Sidebar**: Real-time conversation history (grouped by Today, Yesterday, and Previous Days), inline chat renaming, search filtering, and deletion.
- **Top Navigation Bar**: Active model badge, real-time Grounding Context indicator (`Grounded (X words)` vs `+ Ground with Source`), full chat TXT export, and settings trigger.
- **Welcome Benchmark Hub**: Instant 1-click loading of research presets (Edge AI Latency benchmarks, CleanTech Solid-State Battery findings, SaaS Workflow Automation release notes, and SLM Hallucination Reduction papers).
- **Dockable Content Config Panel**: Customizable content types, tone, target audience, length presets (Short ~75-120w, Standard ~150-250w, Detailed ~300-450w), and key highlight bullet tags.
- **Source Material Grounding Modal**: Dedicated grounding context area where users paste trusted papers, specs, or notes with real-time word and character counters.
- **Streaming Responses & Controls**: Real-time server-sent events (SSE) token streaming, Stop-Generation button, Copy to Clipboard with visual feedback, TXT/Markdown export, and Quick Revision pills (*"Shorten by 30%"*, *"More Conversational"*, *"Punchy Opening Hook"*, *"Bullet Points"*).
- **Dark & Light Mode**: Smooth theme toggling with persistent state, glassmorphic card styling, and modern Google Fonts typography (*Outfit* & *Plus Jakarta Sans*).

### 2. Hallucination Reduction & Research Transparency Inspector
Every generated piece includes an interactive, expandable **Grounding & Research Transparency Inspector** attached directly to the message:
- **Grounding Status Pill**: Explicitly flags generation as `Strictly Grounded in Source`, `Hybrid (Grounded Facts with Creative Angle)`, or `General Knowledge (No Source Material Supplied)`.
- **Source-Verified Claims**: Enumerates the exact factual assertions, dates, and metrics drawn directly from the user's source material.
- **Creative & Stylistic Elements**: Clearly demarcates metaphorical framing, rhetorical hooks, and structural transitions from factual claims.
- **Identified Information Limitations**: Explicitly notes details, statistics, or metrics that were requested or relevant but absent from the source material.
- **Human-Like Cadence Analysis**: Analyzes how robotic AI tropes (*"In today's fast-paced world..."*, *"A testament to..."*) were avoided and how sentence lengths were varied for natural rhythm.
- **Empirical Research Metrics**: Tracks generation latency (ms), Time to First Token (TTFT ms), completion tokens, tokens per second, and active model identifier.

### 3. NVIDIA NIM Integration
- Integrated through NVIDIA's official OpenAI-compatible Chat Completions API (`https://integrate.api.nvidia.com/v1`).
- Connects through a dedicated Node.js/Express backend service to ensure API keys and credentials are never exposed to browser bundles or client requests.
- Graceful error handling: Handles rate limits (429), authentication errors (401), and model status changes (404/410). Includes an automated fallback to the high-fidelity **Research Evaluation Sandbox** so that experimentation and testing continue seamlessly without breaking the UI.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Vanilla CSS Design System with CSS variables and glassmorphism, Lucide Icons, Canvas-Confetti.
- **Backend**: Node.js (v22+), Express, dotenv, CORS, Server-Sent Events (SSE).
- **Inference**: NVIDIA NIM Chat Completions API.
- **Supported Models**:
  - `google/gemma-4-31b-it` (NVIDIA Live Verified)
  - `openai/gpt-oss-20b` (NVIDIA Live Verified)
  - `meta/llama-3.1-8b-instruct` (NVIDIA SLM Benchmark / Sandbox)
  - `mistralai/mistral-7b-instruct-v0.3` (Compact SLM)
  - `nvidia/mistral-nemo-minitron-8b-8k-instruct` (NVIDIA Distilled SLM)
  - `nvidia/llama-3.1-nemotron-70b-instruct` (Comparison Benchmark)

---

## 📁 Repository Structure

```
├── .env.example              # Environment variables template
├── .env                      # Local environment configuration (git-ignored)
├── package.json              # Fullstack scripts and project dependencies
├── tsconfig.json             # TypeScript compiler configuration
├── vite.config.ts            # Vite config with /api proxy to port 5000
├── index.html                # HTML entry point with Outfit & Plus Jakarta Sans
├── server/
│   ├── server.js             # Express API server with SSE generation endpoint
│   ├── nvidiaService.js      # NVIDIA NIM client, live verification, model registry
│   ├── promptEngine.js       # Hallucination-aware prompt builder & human cadence rules
│   └── metrics.js            # Latency, TTFT, and transparency parser
└── src/
    ├── main.tsx              # React application root
    ├── App.tsx               # Main application controller and state orchestrator
    ├── index.css             # Rich Vanilla CSS design system (Dark & Light themes)
    ├── types.ts              # TypeScript interfaces and data models
    ├── data/
    │   └── presets.ts        # Verified benchmark research presets
    ├── utils/
    │   └── markdownRenderer.tsx # Lightweight markdown and blockquote renderer
    └── components/
        ├── Sidebar.tsx       # Collapsible history sidebar with search & rename
        ├── TopNavbar.tsx     # Top header with source grounding pill & model selector
        ├── WelcomeScreen.tsx # Interactive benchmark cards & research overview
        ├── ContentConfigBar.tsx # Drawer for content type, tone, and audience
        ├── SourceMaterialModal.tsx # Grounding context editor with preset loaders
        ├── MessageItem.tsx   # Markdown chat bubble, export actions, revision pills
        ├── TransparencyInspector.tsx # Factual grounding & latency research card
        ├── PromptDock.tsx    # Bottom input bar with source pill & stop generation
        └── SettingsModal.tsx # NVIDIA NIM credentials and model configuration
```

---

## 🚀 Getting Started Locally

### 1. Prerequisites
- **Node.js**: v20 or higher (v22 recommended)
- **npm**: v9 or higher

### 2. Installation
Clone the repository and install all dependencies:
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file from the provided `.env.example`:
```bash
cp .env.example .env
```

Open `.env` and configure your settings:
```ini
# NVIDIA NIM API Configuration (get a free key at https://build.nvidia.com/)
NVIDIA_API_KEY=nvapi-your-key-here

# NVIDIA NIM Base URL
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1

# NVIDIA Model Identifier
NVIDIA_MODEL=google/gemma-4-31b-it

# Backend Server Port
PORT=5000
```

> **Note:** If `NVIDIA_API_KEY` is omitted or temporarily exhausted, the application gracefully activates the built-in **Academic Sandbox Mode**, allowing full end-to-end evaluation of prompt formatting, grounding inspection, and UI features without crashes.

### 4. Running the Development Server
Run the fullstack application (starts both the Express backend on port 5000 and the Vite frontend on port 5173 concurrently):
```bash
npm run dev
```

Open your browser at:
```
http://localhost:5173/
```

### 5. Production Build
Validate types and compile production bundles:
```bash
npm run build
```

---

## 🔬 Research & Evaluation Protocols

1. **Grounded Source Testing**:
   - In the Welcome screen, click any of the 4 research presets (e.g., *Edge AI & SLM Inference Metrics*).
   - Inspect the populated source material by clicking the **Grounded (X words)** pill.
   - Click **Generate** and observe the resulting output.
   - Expand the **Grounding & Research Transparency** inspector to verify that all quantitative metrics (e.g., 42.6% latency reduction, 184ms TTFT) are directly cited from the source text and that gaps are identified.

2. **Human Cadence & Readability**:
   - The prompt engine explicitly suppresses opening clichés (*"In today's fast-paced world"*, *"A testament to"*).
   - Sentence lengths are modulated between 6 and 24 words to provide an articulate, human rhythm.

3. **Academic Disclaimer**:
   - Factual grounding boundaries significantly suppress unsupported claims. However, no AI generation pipeline can guarantee 100% elimination of errors. Always verify mission-critical domain assertions.
