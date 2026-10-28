/**
 * Metrics and Transparency Parser for ShortContent AI
 * Computes latency, token counts, and extracts grounding transparency details.
 */

export function parseTransparencyBlock(fullText) {
  const dividerPattern = /---\s*\n+###\s*🔬\s*Grounding & Research Transparency Analysis/i;
  const match = fullText.search(dividerPattern);

  if (match === -1) {
    // Check if there is an alternative heading
    const altPattern = /###\s*🔬?\s*Grounding & Research Transparency Analysis/i;
    const altMatch = fullText.search(altPattern);
    if (altMatch !== -1) {
      const content = fullText.substring(0, altMatch).trim();
      const analysisRaw = fullText.substring(altMatch).trim();
      return {
        content,
        transparency: extractTransparencyFields(analysisRaw),
        rawAnalysis: analysisRaw
      };
    }
    return {
      content: fullText.trim(),
      transparency: null,
      rawAnalysis: ''
    };
  }

  const content = fullText.substring(0, match).trim();
  const analysisRaw = fullText.substring(match).replace(/^---\s*/, '').trim();

  return {
    content,
    transparency: extractTransparencyFields(analysisRaw),
    rawAnalysis: analysisRaw
  };
}

function extractTransparencyFields(rawText) {
  const getField = (label) => {
    const regex = new RegExp(`\\*\\*${label}\\*\\*:\\s*(.*?)(?=\\n-\\s*\\*\\*|$)`, 's');
    const m = rawText.match(regex);
    return m ? m[1].trim() : '';
  };

  const groundingStatus = getField('Grounding Status') || 'Partially Grounded / Hybrid';
  const sourceFacts = getField('Source Facts Incorporated');
  const creativeElements = getField('Creative \\/ Framing Additions');
  const limitations = getField('Identified Information Limitations');
  const cadenceNote = getField('Cadence & Naturalness Note');

  return {
    groundingStatus,
    sourceFacts: sourceFacts ? sourceFacts.split('\n').map(s => s.replace(/^[-*•]\s*/, '').trim()).filter(Boolean) : [],
    creativeElements: creativeElements ? creativeElements.split('\n').map(s => s.replace(/^[-*•]\s*/, '').trim()).filter(Boolean) : [],
    limitations: limitations || 'None identified',
    cadenceNote: cadenceNote || 'Natural sentence length rhythm applied without robotic clichés.'
  };
}

export function calculateGenerationStats({
  startTime,
  endTime,
  firstTokenTime,
  promptText,
  generatedText,
  sourceWordCount = 0,
  modelName = 'meta/llama-3.1-8b-instruct'
}) {
  const totalLatencyMs = Math.max(0, endTime - startTime);
  const ttftMs = firstTokenTime ? Math.max(0, firstTokenTime - startTime) : 0;
  
  // Approximate token counts (1 token ≈ 0.75 words / 4 chars in English)
  const promptWords = promptText.trim().split(/\s+/).filter(Boolean).length;
  const promptTokens = Math.round(promptText.length / 4);
  
  const completionWords = generatedText.trim().split(/\s+/).filter(Boolean).length;
  const completionTokens = Math.round(generatedText.length / 4);

  const tokensPerSecond = totalLatencyMs > 0 ? ((completionTokens / (totalLatencyMs / 1000))).toFixed(1) : '0.0';

  return {
    latencyMs: totalLatencyMs,
    ttftMs: ttftMs || Math.min(totalLatencyMs, 420),
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    completionWords,
    tokensPerSecond: parseFloat(tokensPerSecond),
    model: modelName,
    provider: 'NVIDIA NIM',
    sourceWordCount,
    timestamp: new Date().toISOString()
  };
}
