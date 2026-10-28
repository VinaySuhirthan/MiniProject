/**
 * Prompt Engine for ShortContent AI
 * Focus: Small Language Model (SLM) optimization, human-like cadence, and strict hallucination reduction.
 */

export const CONTENT_TYPES = {
  blog: {
    name: 'Short Blog Post',
    description: 'Engaging, narrative-driven 150-350 word post with strong opening and takeaways.',
    format: 'A captivating title, a narrative hook, 2-3 focused paragraphs with smooth transitions, and a punchy closing thought.'
  },
  social_linkedin: {
    name: 'LinkedIn Post',
    description: 'Professional, insight-driven post with spacing and high engagement value.',
    format: 'A 1-line hook that stops the scroll, concise spaced paragraphs, bullet points for insights, and a discussion question at the end.'
  },
  social_x: {
    name: 'X (Twitter) Thread / Post',
    description: 'Punchy, high-impact short-form post under 280 characters or a 3-part thread.',
    format: 'Direct, crisp sentences. High signal-to-noise ratio. Zero fluff.'
  },
  product: {
    name: 'Product Description',
    description: 'Feature-to-benefit translation grounded strictly in provided specifications.',
    format: 'An evocative headline, compelling benefit summary, bulleted verified specs, and a clear call-to-action.'
  },
  newsletter: {
    name: 'Newsletter Segment',
    description: 'Informative, conversational summary for curated email newsletters.',
    format: 'A catchy subject line, warm opening greeting, 2 key synthesized takeaways, and a takeaway reflection.'
  },
  caption: {
    name: 'Social Media Caption',
    description: 'Creative short hook with relevant hashtags and engagement prompt.',
    format: 'A witty or curiosity-sparking opening line, context sentence, and 3-5 grounded hashtags.'
  }
};

export const TONES = [
  'Conversational & Engaging',
  'Authoritative & Academic',
  'Persuasive & High-Energy',
  'Witty & Casual',
  'Clear & Objective',
  'Empathetic & Thoughtful'
];

export const LENGTH_PRESETS = {
  short: { label: 'Short (~75 - 120 words)', minWords: 75, maxWords: 120 },
  medium: { label: 'Standard (~150 - 250 words)', minWords: 150, maxWords: 250 },
  detailed: { label: 'Detailed (~300 - 450 words)', minWords: 300, maxWords: 450 }
};

/**
 * Builds the comprehensive prompt for NVIDIA NIM / SLMs
 */
export function buildPrompt({
  userPrompt,
  sourceMaterial = '',
  contentType = 'blog',
  topic = '',
  tone = 'Conversational & Engaging',
  targetAudience = 'General Audience',
  lengthPreset = 'medium',
  language = 'English',
  keyPoints = [],
  groundingStrictness = 'strict', // 'strict' | 'hybrid' | 'creative'
  revisionInstruction = ''
}) {
  const selectedType = CONTENT_TYPES[contentType] || CONTENT_TYPES.blog;
  const lengthInfo = LENGTH_PRESETS[lengthPreset] || LENGTH_PRESETS.medium;
  const hasSource = Boolean(sourceMaterial && sourceMaterial.trim().length > 0);

  const systemPrompt = `You are ShortContent AI, an advanced research-grade language assistant specializing in human-like, hallucination-aware short-form content generation using Small Language Models (SLMs).

=== CORE MISSION & RESEARCH GUIDELINES ===
1. HUMAN-LIKE CADENCE & WRITING STYLE:
   - Write with natural human rhythm: alternate between short, punchy sentences and medium-length compound sentences.
   - AVOID cliché AI tropes and robotic openers. NEVER start with phrases like: "In today's fast-paced digital world", "In an era where...", "Delve into...", "A testament to...", "Harness the power of...", "Let's dive in", or "Furthermore/Moreover/In conclusion" back-to-back.
   - Use active voice, clear transitions, and fresh, precise vocabulary.
   - Do NOT sound like an algorithm summarizing text; sound like an observant, articulate human writer who respects the reader's time.

2. STRICT HALLUCINATION AWARENESS & FACTUAL GROUNDING:
   - When Source Material is provided below, treat it as the SINGLE SOURCE OF TRUTH for all factual assertions.
   - NEVER invent or hallucinate statistics, dates, percentages, scientific studies, quotes, author names, or performance benchmarks.
   - If a factual question or detail is requested by the user that is NOT supported by the provided Source Material:
     ${hasSource ? '* Explicitly state the limitation or omit the speculative claim rather than guessing.' : '* State clearly that no source material was provided and the claims are based on general knowledge approximations.'}
   - Clearly distinguish between verified source-grounded facts and creative/rhetorical illustrations.
   - Originality: Produce fresh, original phrasing. Synthesize and explain rather than copying verbatim sentences from the source material.

3. CONTENT FORMAT & SPECS:
   - Format: ${selectedType.name} (${selectedType.format})
   - Topic: ${topic || 'As specified in user prompt'}
   - Target Audience: ${targetAudience}
   - Tone: ${tone}
   - Target Length: ${lengthInfo.label} (approx ${lengthInfo.minWords}-${lengthInfo.maxWords} words)
   - Language: ${language}
${keyPoints && keyPoints.length > 0 ? `   - Key Points to Emphasize:\n${keyPoints.map(p => `     * ${p}`).join('\n')}` : ''}
${revisionInstruction ? `   - REVISION INSTRUCTION: Please adapt the previous draft according to: "${revisionInstruction}"` : ''}

=== OUTPUT STRUCTURE REQUIREMENT ===
You MUST structure your response into TWO clearly separated sections:

SECTION 1: THE GENERATED CONTENT
(Write the final, polished content directly here using clean Markdown. Follow the requested length and format meticulously.)

SECTION 2: RESEARCH & GROUNDING TRANSPARENCY
(At the very end of your response, output a divider and the exact inspection block shown below):

---
### 🔬 Grounding & Research Transparency Analysis
- **Grounding Status**: [Choose one: "Strictly Grounded in Source" | "Hybrid (Grounded Facts with Creative Angle)" | "General Knowledge (No Source Material Supplied)"]
- **Source Facts Incorporated**: [List 2-4 exact facts or specs drawn directly from the source material, or "None (No source material provided)"]
- **Creative / Framing Additions**: [List 1-2 creative hooks, analogies, or transitions introduced]
- **Identified Information Limitations**: [State any facts requested or implied that were missing from the source material, or "None identified"]
- **Cadence & Naturalness Note**: [1 sentence explaining how robotic phrasing was avoided]
`;

  let userContent = '';

  if (hasSource) {
    userContent += `=== SOURCE MATERIAL (GROUNDING CONTEXT) ===
"""
${sourceMaterial.trim()}
"""
Grounding Strictness: ${groundingStrictness.toUpperCase()}
Rule: Strictly adhere to the facts in the Source Material above. Do not fabricate metrics or details not present in this text.

`;
  } else {
    userContent += `[NOTE: No Source Material provided. Generate based on topic while explicitly acknowledging general knowledge limitations.]\n\n`;
  }

  userContent += `=== CONTENT GENERATION REQUEST ===
Topic / Objective: ${topic || userPrompt}
Detailed Request: ${userPrompt}
Target Length: ${lengthInfo.label}
Target Tone: ${tone}
Audience: ${targetAudience}

Please generate the content now followed by the Grounding & Research Transparency Analysis block.`;

  return {
    systemPrompt,
    userContent,
    metadata: {
      contentType,
      lengthPreset,
      tone,
      targetAudience,
      hasSource,
      sourceWordCount: hasSource ? sourceMaterial.trim().split(/\s+/).length : 0
    }
  };
}
