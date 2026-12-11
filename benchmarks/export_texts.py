import csv
import json
import os
import statistics

RESULTS_DIR = os.path.join(os.path.dirname(__file__), "results")
SUMMARY_PATH = os.path.join(RESULTS_DIR, "pipeline_benchmark_summary.json")
TXT_DIR = os.path.join(RESULTS_DIR, "turnitin_gptzero_txt")
os.makedirs(TXT_DIR, exist_ok=True)


def main():
    with open(SUMMARY_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    exported = []
    for r in data["runs"]:
        pid = f"P{r['run_idx'] + 1:02d}"
        row = {
            "prompt_id": pid,
            "prompt": r["prompt"],
            "stage1_text": r["outputs"]["stage1"],
            "stage2_text": r["outputs"]["stage2"],
            "stage3_text": r["outputs"]["stage3"],
            "stage3_ttr": r["linguistics"]["stage3"]["ttr"],
            "stage3_sentence_len_sd": r["linguistics"]["stage3"]["sentence_len_sd"],
            "trigram_jaccard_s1_s3": r["linguistics"]["trigram_jaccard_s1_s3"],
        }
        exported.append(row)
        for st in ("stage1", "stage2", "stage3"):
            with open(os.path.join(TXT_DIR, f"{pid}_{st}.txt"), "w", encoding="utf-8") as tf:
                tf.write(r["outputs"][st])

    json_out = os.path.join(RESULTS_DIR, "exported_texts.json")
    csv_out = os.path.join(RESULTS_DIR, "exported_texts.csv")
    with open(json_out, "w", encoding="utf-8") as jf:
        json.dump(exported, jf, indent=2)

    with open(csv_out, "w", newline="", encoding="utf-8") as cf:
        writer = csv.DictWriter(cf, fieldnames=list(exported[0].keys()))
        writer.writeheader()
        writer.writerows(exported)

    u1 = [r["unload1_sec"] for r in data["runs"]]
    u2 = [r["unload2_sec"] for r in data["runs"]]
    u3 = [r["unload3_sec"] for r in data["runs"]]
    print(f"Exported {len(exported)} prompts (30 .txt files) to {TXT_DIR}")
    print(f"JSON: {json_out}")
    print(f"CSV:  {csv_out}")
    print(f"unload1 (Stage 1->2): {statistics.mean(u1):.3f} +/- {statistics.stdev(u1):.3f}s")
    print(f"unload2 (Stage 2->3): {statistics.mean(u2):.3f} +/- {statistics.stdev(u2):.3f}s")
    print(f"unload3 (Stage 3->idle): {statistics.mean(u3):.3f} +/- {statistics.stdev(u3):.3f}s")


if __name__ == "__main__":
    main()
