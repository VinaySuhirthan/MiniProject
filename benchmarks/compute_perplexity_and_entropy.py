import csv
import json
import math
import os
import re
import statistics
import subprocess
from collections import Counter

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
RUNTIME_DIR = os.path.join(ROOT_DIR, "runtime", "llama.cpp")
PPL_EXE = os.path.join(RUNTIME_DIR, "llama-perplexity.exe")
GEMMA_MODEL = os.path.join(ROOT_DIR, "models", "gemma", "gemma-3-4b-it-Q4_K_M.gguf")

RESULTS_DIR = os.path.join(os.path.dirname(__file__), "results")
TXT_DIR = os.path.join(RESULTS_DIR, "turnitin_gptzero_txt")
EXPORTED_JSON = os.path.join(RESULTS_DIR, "exported_texts.json")


def run_llama_perplexity(txt_path: str) -> float | None:
    env = os.environ.copy()
    env["PATH"] = RUNTIME_DIR + os.pathsep + env.get("PATH", "")

    for ctx in (128, 64):
        cmd = [
            PPL_EXE,
            "-m", GEMMA_MODEL,
            "-f", txt_path,
            "-c", str(ctx),
            "-ngl", "99",
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, env=env, cwd=RUNTIME_DIR, timeout=120)
        combined = (res.stdout or "") + "\n" + (res.stderr or "")
        m = re.search(r"Final estimate:\s*PPL\s*=\s*([0-9]+(?:\.[0-9]+)?)", combined)
        if m:
            return round(float(m.group(1)), 4)
    return None


def shannon_entropy(counts: Counter) -> float:
    total = sum(counts.values())
    if total == 0:
        return 0.0
    h = 0.0
    for c in counts.values():
        p = c / total
        if p > 0:
            h -= p * math.log2(p)
    return round(h, 4)


def syntactic_entropy_metrics(text: str) -> dict:
    # 1) Sentence-length distribution entropy (5-word bins)
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s.strip()]
    sent_lens = [len(re.findall(r"\b\w+\b", s)) for s in sents]
    len_bins = Counter((max(0, (l - 1) // 5)) for l in sent_lens)
    sent_len_entropy = shannon_entropy(len_bins)

    # 2) Structural punctuation / clause-marker entropy
    puncts = re.findall(r"[.,;:!?()\-]", text)
    punct_entropy = shannon_entropy(Counter(puncts))

    return {
        "sentence_len_entropy_bits": sent_len_entropy,
        "punct_entropy_bits": punct_entropy,
    }


def mean_sd_ci(vals: list[float]) -> dict:
    clean = [v for v in vals if v is not None]
    if not clean:
        return {"mean": None, "sd": None, "ci95": None}
    m = statistics.mean(clean)
    sd = statistics.stdev(clean) if len(clean) > 1 else 0.0
    ci = 1.96 * (sd / math.sqrt(len(clean))) if len(clean) > 1 else 0.0
    return {
        "mean": round(m, 4),
        "sd": round(sd, 4),
        "ci95": [round(m - ci, 4), round(m + ci, 4)],
    }


def main():
    with open(EXPORTED_JSON, "r", encoding="utf-8") as f:
        prompts = json.load(f)

    rows = []
    for item in prompts:
        pid = item["prompt_id"]
        row = {"prompt_id": pid}
        for st in ("stage1", "stage2", "stage3"):
            txt_path = os.path.join(TXT_DIR, f"{pid}_{st}.txt")
            with open(txt_path, "r", encoding="utf-8") as tf:
                txt = tf.read()
            ppl = run_llama_perplexity(txt_path)
            ent = syntactic_entropy_metrics(txt)
            row[f"{st}_ppl"] = ppl
            row[f"{st}_sent_len_entropy_bits"] = ent["sentence_len_entropy_bits"]
            row[f"{st}_punct_entropy_bits"] = ent["punct_entropy_bits"]
        rows.append(row)
        print(f"{pid}: PPL=({row['stage1_ppl']}, {row['stage2_ppl']}, {row['stage3_ppl']}) | SentEnt=({row['stage1_sent_len_entropy_bits']}, {row['stage2_sent_len_entropy_bits']}, {row['stage3_sent_len_entropy_bits']})")

    summary = {}
    for st in ("stage1", "stage2", "stage3"):
        summary[st] = {
            "perplexity_gemma3_4b_c128": mean_sd_ci([r[f"{st}_ppl"] for r in rows]),
            "sentence_len_entropy_bits": mean_sd_ci([r[f"{st}_sent_len_entropy_bits"] for r in rows]),
            "punct_entropy_bits": mean_sd_ci([r[f"{st}_punct_entropy_bits"] for r in rows]),
        }

    out_json = os.path.join(RESULTS_DIR, "table_x_linguistics_summary.json")
    out_csv = os.path.join(RESULTS_DIR, "table_x_linguistics_per_prompt.csv")
    with open(out_json, "w", encoding="utf-8") as jf:
        json.dump({"summary": summary, "per_prompt": rows}, jf, indent=2)

    with open(out_csv, "w", newline="", encoding="utf-8") as cf:
        w = csv.DictWriter(cf, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)

    print("SUMMARY:", json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
