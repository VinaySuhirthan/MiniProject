import type { ContentConfig } from '../types';

export interface SampleBenchmark {
  id: string;
  title: string;
  category: string;
  sourceText: string;
  recommendedPrompt: string;
  config: ContentConfig;
}

export const SAMPLE_BENCHMARKS: SampleBenchmark[] = [
  {
    id: 'edge-ai',
    title: 'Edge AI & SLM Inference Metrics',
    category: 'AI Systems Engineering',
    sourceText: `Hardware Platform: NVIDIA Jetson Orin Nano (8GB Unified LPDDR5).
Model Evaluated: Llama-3.1-8B-Instruct (4-bit AWQ quantization).
Evaluation Latency: Time to First Token (TTFT) achieved is 184ms, with a steady generation rate of 28.4 tokens/second.
Energy Consumption: Average power draw measured at 12.8 Watts under sustained load.
Key Findings: Localized edge execution produced a 42.6% reduction in end-to-end task completion latency compared to cloud round-trips over 5G networks.
Operational Constraints: Zero telemetry data was transmitted off the local device, guaranteeing zero ingress/egress privacy leakage for clinical telemetry and autonomous inspection drones.
Tradeoffs: Quantization caused a negligible 0.8% perplexity penalty on the Wikitext-2 benchmark.`,
    recommendedPrompt: 'Write an engaging short blog post for AI engineers explaining the real-world latency and privacy benefits of running Small Language Models at the edge versus cloud inference.',
    config: {
      contentType: 'blog',
      topic: 'Edge AI Latency & Privacy Benchmarks',
      tone: 'Conversational & Engaging',
      targetAudience: 'AI Engineers & System Architects',
      lengthPreset: 'medium',
      language: 'English',
      keyPoints: ['42.6% latency reduction', '12.8W power consumption', 'Zero cloud telemetry leakage', 'Sub-200ms TTFT'],
      groundingStrictness: 'strict'
    }
  },
  {
    id: 'cleantech-battery',
    title: 'Solid-State Battery Breakthrough',
    category: 'CleanTech Research',
    sourceText: `Research Laboratory: NextGen Energy Materials Consortium (Phase 3 Pilot).
Architecture: Silicon-graphene composite anode with sulfide-based solid-state electrolyte.
Performance Metrics: Volumetric energy density reached 490 Wh/L, representing a 34% increase over standard nickel-manganese-cobalt (NMC) lithium-ion cells.
Charging Speed: 10% to 80% state-of-charge accomplished in 14.5 minutes under 350 kW DC fast-charging conditions.
Degradation Profile: Retained 91.2% usable capacity after 1,200 continuous rapid thermal charge-discharge cycles at 25°C.
Safety Testing: Passed severe nail-penetration and thermal runaway over-temperature testing up to 180°C without combustion or gaseous venting.`,
    recommendedPrompt: 'Create a punchy, high-engagement LinkedIn post highlighting these solid-state battery pilot results. Focus on charging speed and cycle life.',
    config: {
      contentType: 'social_linkedin',
      topic: 'Solid-State Battery Commercialization',
      tone: 'Persuasive & High-Energy',
      targetAudience: 'EV Industry Leaders & CleanTech Investors',
      lengthPreset: 'short',
      language: 'English',
      keyPoints: ['14.5 minute fast charge', '1,200 cycles with 91.2% retention', 'Zero thermal runaway up to 180°C'],
      groundingStrictness: 'strict'
    }
  },
  {
    id: 'saas-release',
    title: 'SaaS Platform Engine v3.2 Release',
    category: 'Product Specifications',
    sourceText: `Product: FlowSync Enterprise Workflow Automation Platform.
Release: Version 3.2 (Production Release).
Key Additions:
1. Native Webhook Idempotency: Deduplicates event spikes up to 50,000 requests/sec with Redis Cluster caching.
2. Zero-Downtime Database Migrations: Automated schema partitioning without read/write connection throttling.
3. SOC 2 Type II & HIPAA Compliance Engine: Built-in immutable audit logging with SHA-256 event chaining.
Pricing Tier: Available across Enterprise and Pro tiers at no additional charge.
Deprecation Notice: Legacy REST endpoint /api/v1/trigger will sunset on December 31, 2026.`,
    recommendedPrompt: 'Draft an informative product description and release update for our customers, breaking down the v3.2 reliability and compliance features.',
    config: {
      contentType: 'product',
      topic: 'FlowSync v3.2 Platform Release',
      tone: 'Clear & Objective',
      targetAudience: 'CTOs & Enterprise IT Teams',
      lengthPreset: 'medium',
      language: 'English',
      keyPoints: ['Webhook idempotency (50k req/sec)', 'Zero-downtime database migrations', 'SOC 2 & HIPAA audit logging'],
      groundingStrictness: 'strict'
    }
  },
  {
    id: 'ai-ethics-newsletter',
    title: 'Hallucination Mitigation in SLMs',
    category: 'Academic Research',
    sourceText: `Research Paper: "Grounding Verification Strategies in Parameter-Constrained Language Models".
Methodology: Evaluated 7B and 8B parameter models using source-grounded prefix prompts and strict claim-boundary enforcement.
Key Finding: Restricting the generation context to user-supplied documents reduced ungrounded factual hallucinations by 78.4% across 1,000 synthetic test queries.
Limitations: Semantic drift still occurred when prompts contained ambiguous questions; models occasionally hallucinated connective transitions if source material had information gaps.
Recommendation: Always pair SLMs with explicit Grounding Transparency metadata identifying verifiable source claims versus creative rhetoric.`,
    recommendedPrompt: 'Summarize these research findings into a curated newsletter segment for tech founders explaining why Small Language Models paired with source grounding rival larger models in factual reliability.',
    config: {
      contentType: 'newsletter',
      topic: 'Grounding Small Language Models',
      tone: 'Conversational & Engaging',
      targetAudience: 'Tech Founders & Product Leaders',
      lengthPreset: 'medium',
      language: 'English',
      keyPoints: ['78.4% hallucination reduction', 'Source-grounded prefix prompts', 'Small models rivaling larger models with transparency'],
      groundingStrictness: 'strict'
    }
  }
];

export const CONTENT_TYPE_LABELS: Record<string, { label: string; icon: string }> = {
  blog: { label: 'Short Blog Post', icon: 'FileText' },
  social_linkedin: { label: 'LinkedIn Post', icon: 'Share2' },
  social_x: { label: 'X (Twitter) Post', icon: 'Twitter' },
  product: { label: 'Product Description', icon: 'ShoppingBag' },
  newsletter: { label: 'Newsletter Segment', icon: 'Mail' },
  caption: { label: 'Social Caption', icon: 'Sparkles' }
};
