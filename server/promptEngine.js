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
 * Detect whether the user prompt is a casual greeting / conversational question
 * or an explicit content generation request.
 */
export function detectPromptIntent(prompt = '', hasSource = false) {
  const clean = (prompt || '').trim().toLowerCase();
  if (!clean) return 'greeting';

  // Explicit conversational greetings ALWAYS take precedence over attached sources
  const greetingRegex = /^(hi+|hello+|hey+|hiya+|howdy|yo+|sup+|wassup|what's\s*up|whats\s*up|greetings|good\s*(morning|afternoon|evening|day))(\s+(there|bro|mate|friend|bot|assistant|shortcontent))?[\s!?,.]*$/i;
  if (greetingRegex.test(clean)) return 'greeting';

  // Conversational questions about identity or capability
  const conversationalRegex = /^(who\s*are\s*you|what\s*(can|do)\s*you\s*do|help|how\s*(does\s*this|do\s*you)\s*work|what\s*is\s*this|can\s*you\s*help\s*me|tell\s*me\s*about\s*yourself|what's\s*good)[\s!?,.]*$/i;
  if (conversationalRegex.test(clean)) return 'conversational';

  // Short acknowledgments
  const ackRegex = /^(ok|okay|cool|nice|thanks|thank\s*you|great|awesome|understood|got\s*it|sure)[\s!?,.]*$/i;
  if (ackRegex.test(clean)) return 'greeting';

  // If source material is provided and it's not a greeting, it is content generation
  if (hasSource) return 'content_generation';

  // Explicit content generation keywords
  const generationActionKeywords = /\b(write|generate|draft|compose|create|make|craft|rewrite|summarize|blog|post|article|caption|thread|tweet|essay|story|copy|newsletter|headline)\b/i;
  if (generationActionKeywords.test(clean)) return 'content_generation';

  // Very short query without generation verbs (e.g. "hey", "yo")
  if (clean.split(/\s+/).length <= 2 && !clean.includes(' ')) {
    if (['hi', 'hello', 'hey', 'sup', 'yo', 'test', 'help'].includes(clean)) {
      return 'greeting';
    }
  }

  return 'content_generation';
}

/**
 * Clean user prompts and extract clean title casing for topics
 */
export function cleanTopic(raw = '') {
  if (!raw) return 'Market Innovation & Technology Trends';
  let t = raw.trim();
  // Strip common prompt directives
  t = t.replace(/^(can\s+you\s+)?(please\s+)?(i\s+need|i\s+want|give\s+me|write|generate|draft|compose|create|make)\s+(a|an)?\s*(short|quick|detailed|engaging)?\s*(blog|post|article|caption|thread|essay|piece|newsletter)?\s*(on|about|regarding|for)?\s*[:'"]?/i, '');
  // Strip trailing quotes or punctuation
  t = t.replace(/['"]+$/g, '').trim();
  // Strip leading quotes
  t = t.replace(/^['"]+/g, '').trim();
  
  if (!t || t.length < 2) return 'Market Trends & Strategic Insights';
  
  // Specific normalizations
  if (/jio\s*ipo/i.test(t)) return 'Reliance Jio IPO';
  
  // Title case if all lowercase
  if (t === t.toLowerCase()) {
    t = t.replace(/\b\w/g, char => char.toUpperCase());
  }
  return t;
}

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
  const hasSource = Boolean(sourceMaterial && sourceMaterial.trim().length > 0);
  const intent = detectPromptIntent(userPrompt, hasSource);
  const cleanedTopic = cleanTopic(topic || userPrompt);

  // CONVERSATIONAL / GREETING INTENT ROUTE
  if (intent === 'greeting' || intent === 'conversational') {
    const systemPrompt = `You are ShortContent AI, an authentic, sharp, and friendly writing assistant powered by GLM-5.3 Flash on NVIDIA NIM.
The user is speaking to you conversationally with a greeting or casual question.
Reply warmly, casually, and concisely (1 to 3 short sentences max) like an articulate human writing partner.
Acknowledge them and directly ask what they would like to write today (for example: "Hey! What are we drafting today? I can help you write punchy short blogs, LinkedIn posts, viral threads, or product copy. Drop your topic or attach your source notes and let's get writing!").

STRICT RULES FOR GREETINGS:
- Do NOT generate an unprompted blog post or article.
- Do NOT use robotic corporate filler or formal preamble.
- Do NOT output any "Grounding & Research Transparency Analysis" block or section headers for a simple greeting.`;

    return {
      systemPrompt,
      userContent: userPrompt,
      isConversational: true,
      metadata: {
        contentType: 'conversational',
        lengthPreset: 'short',
        tone: 'Conversational & Engaging',
        targetAudience,
        hasSource: false,
        sourceWordCount: 0,
        isConversational: true
      }
    };
  }

  // CONTENT GENERATION INTENT ROUTE
  const selectedType = CONTENT_TYPES[contentType] || CONTENT_TYPES.blog;
  const lengthInfo = LENGTH_PRESETS[lengthPreset] || LENGTH_PRESETS.medium;

  const systemPrompt = `You are ShortContent AI, an elite writing assistant specializing in 100% human-sounding, cadence-varied short-form content with strict factual grounding on Small Language Models (GLM-5.3 Flash).

=== ULTRA-HUMAN VOICE & ZERO PLAGIARISM (100% ORIGINAL) ===
1. ABSOLUTE ORIGINALITY & ZERO PLAGIARISM:
   - Every single line must be 100% fresh, uniquely synthesized phrasing.
   - NEVER copy verbatim sentences, formulas, or canned paragraphs from web benchmarks or textbooks.
   - Achieve 0% plagiarism score with original analogies, sharp perspective, and varied sentence rhythms.

2. NATURAL CADENCE & FLOW:
   - Alternate between crisp, punchy sentences (4-8 words) and thoughtful compound sentences (15-25 words).
   - Hook the reader immediately. Never start with "In this blog...", "In today's fast-paced digital world", "In an era where...", "Delve into...", "A testament to...", "Harness the power of...", "Let's dive in", or "Furthermore/Moreover/In conclusion".
   - BANNED ROBOTIC CLICHÉS: "delve", "tapestry", "beacon", "testament", "unleash", "foster", "it's important to remember", "a symphony of", "game-changer".
   - Use active voice, clear transitions, and fresh, precise vocabulary. Sound like an observant, articulate human writer who respects the reader's time.

=== STRICT HALLUCINATION AWARENESS & FACTUAL GROUNDING ===
3. ZERO UNSUPPORTED FACTUAL CLAIMS:
   - When Source Material is provided below, treat it as the SINGLE SOURCE OF TRUTH for all factual assertions.
   - NEVER invent or hallucinate statistics, dates, percentages, scientific studies, quotes, author names, or performance benchmarks.
   - If a factual question or detail is requested by the user that is NOT supported by the provided Source Material:
     ${hasSource ? '* Explicitly state the limitation or omit the speculative claim rather than guessing.' : '* State clearly that no source material was provided and the claims are based on general knowledge approximations.'}
   - Clearly distinguish between verified source-grounded facts and creative/rhetorical illustrations.

3. CONTENT FORMAT & SPECS:
   - Format: ${selectedType.name} (${selectedType.format})
   - Topic: ${cleanedTopic}
   - Target Audience: ${targetAudience}
   - Tone: ${tone}
   - Target Length: ${lengthInfo.label} (approx ${lengthInfo.minWords}-${lengthInfo.maxWords} words)
   - Language: ${language}
${keyPoints && keyPoints.length > 0 ? `   - Key Points to Emphasize:\n${keyPoints.map(p => `     * ${p}`).join('\n')}` : ''}
${revisionInstruction ? `   - REVISION INSTRUCTION: Please adapt the previous draft according to: "${revisionInstruction}"` : ''}

=== OUTPUT STRUCTURE REQUIREMENT ===
CRITICAL CONSTRAINT — 4 TO 6 LINES MAXIMUM:
The generated content in SECTION 1 MUST be strictly limited to 4 to 6 lines (approximately 50 to 80 words total).
Do NOT write multiple long paragraphs or walls of text. Be punchy, human, and direct.

You MUST structure your response into TWO clearly separated sections:

SECTION 1: THE GENERATED CONTENT
(Write the 4 to 6 lines of polished, humanized content directly here. Exactly 4-6 lines, no fluff.)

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
Topic / Objective: ${cleanedTopic}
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
