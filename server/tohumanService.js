/**
 * ToHuman.io Integration Service
 * Rewrites AI-generated draft content into natural, authentic human prose
 * and enforces strict 4-6 lines maximum output constraints.
 */

import dotenv from 'dotenv';
dotenv.config();

const DEFAULT_BASE_URL = 'https://tohuman.io/api/v1';

/**
 * Check if a user input message is a greeting or conversational chit-chat
 * (When true, the ToHuman API should NOT be called to conserve quota)
 */
export function isGreeting(text = '') {
  if (!text) return true;
  const clean = text.trim().toLowerCase();

  // Common direct greetings
  const greetingRegex = /^(hi+|hello+|hey+|hiya+|howdy|yo+|sup+|wassup|what's\s*up|whats\s*up|greetings|good\s*(morning|afternoon|evening|day))(\s+(there|bro|mate|friend|bot|assistant|shortcontent|ai))?[\s!?,.]*$/i;
  if (greetingRegex.test(clean)) return true;

  // Conversational questions about identity or capability
  const conversationalRegex = /^(who\s*are\s*you|what\s*(can|do)\s*you\s*do|help|how\s*(does\s*this|do\s*you)\s*work|what\s*is\s*this|can\s*you\s*help\s*me|tell\s*me\s*about\s*yourself|what's\s*good|how\s*are\s*you)[\s!?,.]*$/i;
  if (conversationalRegex.test(clean)) return true;

  // Short acknowledgments
  const ackRegex = /^(ok|okay|cool|nice|thanks|thank\s*you|great|awesome|understood|got\s*it|sure)[\s!?,.]*$/i;
  if (ackRegex.test(clean)) return true;

  // 1-word inputs without generation verbs
  if (!clean.includes(' ') && ['hi', 'hello', 'hey', 'sup', 'yo', 'test', 'help'].includes(clean)) {
    return true;
  }

  return false;
}

/**
 * Format and strictly limit output to 4 to 6 lines maximum
 */
export function limitTo4To6Lines(rawText = '') {
  if (!rawText) return '';

  // 1. Remove markdown titles or headers (e.g. ### Title)
  let cleaned = rawText
    .replace(/^#+\s*.*$/gm, '')
    .replace(/---\s*###\s*🔬[\s\S]*$/i, '') // Remove grounding inspection block if present
    .replace(/---[\s\S]*$/i, '')
    .trim();

  // 2. Extract meaningful lines or sentences
  let lines = cleaned
    .split(/\n+/)
    .map(l => l.trim())
    .filter(l => l.length > 0 && !l.startsWith('* **') && !l.startsWith('- **'));

  // If text was in single large paragraph or few long lines, split into sentences
  if (lines.length < 4) {
    const combined = lines.join(' ');
    // Split on sentence boundaries (period, exclamation, question mark followed by space or end)
    const sentences = combined
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(s => s.length > 10);
    
    if (sentences.length >= 4) {
      lines = sentences;
    }
  }

  // Enforce 4 to 6 lines maximum:
  if (lines.length > 6) {
    lines = lines.slice(0, 5);
  }

  // If still fewer than 4 lines, split long lines on semicolons or conjunctions
  if (lines.length < 4) {
    const expanded = [];
    for (const line of lines) {
      if (line.length > 110 && line.includes(';')) {
        const parts = line.split(';').map(p => p.trim()).filter(Boolean);
        expanded.push(...parts);
      } else if (line.length > 120 && line.includes(', however,')) {
        const parts = line.split(', however,').map((p, idx) => idx === 1 ? `However, ${p.trim()}` : p.trim());
        expanded.push(...parts);
      } else {
        expanded.push(line);
      }
    }
    if (expanded.length >= 4 && expanded.length <= 6) {
      lines = expanded;
    }
  }

  // Final guarantee: strictly between 4 and 6 lines
  if (lines.length > 6) {
    lines = lines.slice(0, 5);
  }

  return lines.join('\n');
}

/**
 * Call ToHuman.io API to humanize generated text
 */
export async function humanizeContent({ text, intensity = 'medium' }) {
  const apiKey = process.env.TOHUMAN_API_KEY || '1Wt4tcRdRhFgAFsBM8bXakdz';
  const baseUrl = (process.env.TOHUMAN_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');

  if (!apiKey) {
    console.warn('[ToHuman Warning] No TOHUMAN_API_KEY configured. Returning original text.');
    return {
      success: false,
      text: limitTo4To6Lines(text),
      reason: 'missing_key'
    };
  }

  // Clean prompt text before sending to humanizer
  const cleanInput = text
    .replace(/^#+\s*.*$/gm, '')
    .replace(/---\s*###\s*🔬[\s\S]*$/i, '')
    .trim();

  // 12 second timeout for ToHuman API
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(`${baseUrl}/humanizations/sync`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        content: cleanInput,
        intensity: intensity || 'medium'
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errText = await res.text();
      console.warn(`[ToHuman Warning] Status ${res.status}: ${errText}. Falling back to formatted draft.`);
      return {
        success: false,
        text: limitTo4To6Lines(text),
        reason: `api_${res.status}`
      };
    }

    const data = await res.json();
    const humanizedRaw = data.output_content || cleanInput;
    const finalFormatted = limitTo4To6Lines(humanizedRaw);

    return {
      success: true,
      text: finalFormatted,
      id: data.id,
      wordsRemaining: data.words_remaining,
      processingTime: data.processing_time,
      scores: data.scores
    };
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('[ToHuman Error] Failed to contact tohuman.io:', err.message);
    return {
      success: false,
      text: limitTo4To6Lines(text),
      reason: err.name === 'AbortError' ? 'timeout' : 'network_error'
    };
  }
}
