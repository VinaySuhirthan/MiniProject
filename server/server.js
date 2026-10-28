/**
 * Backend Server for ShortContent AI
 * Express + NVIDIA NIM Integration + Hallucination-Aware Generation Pipeline
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { buildPrompt, CONTENT_TYPES, TONES, LENGTH_PRESETS } from './promptEngine.js';
import { streamNvidiaCompletion, verifyNvidiaConnection, AVAILABLE_SLM_MODELS, getConfig } from './nvidiaService.js';
import { parseTransparencyBlock, calculateGenerationStats } from './metrics.js';
import { isGreeting, humanizeContent, limitTo4To6Lines } from './tohumanService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Health / Status Endpoint
app.get('/api/status', async (req, res) => {
  try {
    const config = getConfig();
    const verification = await verifyNvidiaConnection();

    res.json({
      service: 'ShortContent AI Backend',
      version: '1.0.0',
      isConfigured: config.isConfigured,
      activeModel: config.model,
      baseUrl: config.baseUrl,
      verification,
      availableModels: AVAILABLE_SLM_MODELS,
      presets: {
        contentTypes: CONTENT_TYPES,
        tones: TONES,
        lengths: LENGTH_PRESETS
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Models Listing Endpoint
app.get('/api/models', (req, res) => {
  const config = getConfig();
  res.json({
    activeModel: config.model,
    models: AVAILABLE_SLM_MODELS
  });
});

// Test / Verify API Key Endpoint
app.post('/api/verify-key', async (req, res) => {
  const { apiKey, baseUrl } = req.body;
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
    return res.status(400).json({
      connected: false,
      message: 'Please provide an API key to test.'
    });
  }

  const result = await verifyNvidiaConnection(apiKey.trim(), baseUrl);
  res.json(result);
});

// Content Generation Endpoint (SSE Streaming with Smart Intent Routing & ToHuman Humanizer)
app.post('/api/generate', async (req, res) => {
  const startTime = Date.now();
  const {
    prompt,
    sourceMaterial = '',
    contentType = 'blog',
    topic = '',
    tone = 'Conversational & Engaging',
    targetAudience = 'General Audience',
    lengthPreset = 'medium',
    language = 'English',
    keyPoints = [],
    groundingStrictness = 'strict',
    revisionInstruction = '',
    history = [],
    customApiKey = null,
    model = null,
    temperature = 0.5,
    top_p = 0.9
  } = req.body;

  // Server-side input validation
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    return res.status(400).json({ error: 'Prompt is required and must not be empty.' });
  }

  // Set SSE response headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // Keep-alive heartbeat interval
  const heartbeat = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 15000);

  try {
    const trimmedPrompt = prompt.trim();

    // 1. SMART INTENT ROUTING: GREETINGS & CASUAL CHIT-CHAT
    // If the message is a greeting (e.g. "hi", "hello", "hey"), DO NOT call ToHuman API
    if (isGreeting(trimmedPrompt)) {
      clearInterval(heartbeat);

      const greetingText = `Hey! What are we drafting today?\n\nI can help you write punchy short blogs, LinkedIn insights, or product copy with zero hallucinations and authentic human cadence.\n\nDrop your topic (for example: "write a blog about IPO in stock") and I'll generate a crisp, humanized 4-6 line draft!`;

      const words = greetingText.split(' ');
      for (let i = 0; i < words.length; i++) {
        const chunk = (i === 0 ? '' : ' ') + words[i];
        res.write(`event: chunk\ndata: ${JSON.stringify({ text: chunk })}\n\n`);
        await new Promise(r => setTimeout(r, 14));
      }

      res.write(`event: complete\ndata: ${JSON.stringify({
        fullText: greetingText,
        content: greetingText,
        transparency: null,
        rawAnalysis: null,
        metrics: {
          provider: 'GLM-5.3 Flash (Conversational)',
          isConversational: true,
          humanized: false,
          tohumanCalled: false,
          latencyMs: Date.now() - startTime
        }
      })}\n\n`);

      res.end();
      return;
    }

    // 2. CONTENT GENERATION REQUEST (e.g. "write a blog about ipo in stock")
    // Step A: First generate the draft content using GLM-5.3 Flash
    const { systemPrompt, userContent, metadata } = buildPrompt({
      userPrompt: trimmedPrompt,
      sourceMaterial,
      contentType,
      topic,
      tone,
      targetAudience,
      lengthPreset,
      language,
      keyPoints,
      groundingStrictness,
      revisionInstruction
    });

    const clientKey = req.headers['x-nvidia-api-key'] || customApiKey;

    await streamNvidiaCompletion({
      systemPrompt,
      userContent,
      history,
      apiKey: clientKey,
      model,
      temperature,
      top_p,
      onChunk: () => {
        // We buffer raw tokens internally to pass draft through ToHuman API before rendering
      },
      onDone: async ({ fullText, firstTokenTime, model: usedModel, provider }) => {
        clearInterval(heartbeat);
        const { content: draftBody, transparency, rawAnalysis } = parseTransparencyBlock(fullText);

        // Step B: Call ToHuman API to humanize the draft content
        console.log('[ToHuman Pipeline] Calling ToHuman.io API for content humanization...');
        const humanizeResult = await humanizeContent({
          text: draftBody || fullText,
          intensity: 'medium'
        });

        // Step C: Limit the final output strictly to 4 to 6 lines max
        const finalHumanizedLines = limitTo4To6Lines(humanizeResult.text || draftBody);
        const lineCount = finalHumanizedLines.split('\n').filter(Boolean).length;
        console.log(`[ToHuman Pipeline] Generated ${lineCount} lines (Humanized: ${humanizeResult.success}).`);

        // Step D: Stream the humanized lines smoothly to the client
        const words = finalHumanizedLines.split(' ');
        for (let i = 0; i < words.length; i++) {
          const chunk = (i === 0 ? '' : ' ') + words[i];
          res.write(`event: chunk\ndata: ${JSON.stringify({ text: chunk })}\n\n`);
          await new Promise(r => setTimeout(r, 12));
        }

        const endTime = Date.now();
        const metrics = calculateGenerationStats({
          startTime,
          endTime,
          firstTokenTime,
          promptText: userContent,
          generatedText: finalHumanizedLines,
          sourceWordCount: metadata.sourceWordCount,
          modelName: usedModel
        });

        // Step E: Emit complete event with transparency and humanizer metrics
        res.write(`event: complete\ndata: ${JSON.stringify({
          fullText: `${finalHumanizedLines}\n\n${rawAnalysis || ''}`,
          content: finalHumanizedLines,
          transparency,
          rawAnalysis,
          metrics: {
            ...metrics,
            provider: `${provider} + ToHuman.io`,
            groundingStrictness,
            humanized: true,
            tohumanSuccess: humanizeResult.success,
            tohumanWordsRemaining: humanizeResult.wordsRemaining || null,
            lines: lineCount
          }
        })}\n\n`);

        res.end();
      },
      onError: (err) => {
        clearInterval(heartbeat);
        console.error('Generation Error:', err.message);
        res.write(`event: error\ndata: ${JSON.stringify({ message: err.message })}\n\n`);
        res.end();
      }
    });
  } catch (error) {
    clearInterval(heartbeat);
    console.error('API Error in /api/generate:', error);
    res.write(`event: error\ndata: ${JSON.stringify({ message: error.message || 'Internal server error' })}\n\n`);
    res.end();
  }
});

if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`  ShortContent AI — NVIDIA NIM SLM Generation Server`);
    console.log(`  Running on http://localhost:${PORT}`);
    console.log(`=======================================================`);
  });
}

export default app;
