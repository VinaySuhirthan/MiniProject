import asyncio
import csv
import json
import math
import os
import re
import statistics
import sys
import threading
import time

import pynvml

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, ROOT_DIR)

from backend.services.llama_manager import llama_manager
from backend.services.gemma_service import gemma_service
from backend.services.flan_t5_service import flan_t5_service
from backend.services.humanizer_service import humanizer_service

RESULTS_DIR = os.path.join(os.path.dirname(__file__), "results")
os.makedirs(RESULTS_DIR, exist_ok=True)

PROMPTS = [
    ("Explain how edge computing reduces latency in healthcare IoT systems.", "Blog", "Short"),
    ("Summarize the advantages and trade-offs of 4-bit GGUF quantization for local LLMs.", "Blog", "Short"),
    ("Describe how zero-trust network architecture protects remote engineering teams.", "Blog", "Short"),
    ("Compare SQLite and PostgreSQL for early-stage SaaS applications.", "Blog", "Short"),
    ("Explain how lithium-iron-phosphate batteries improve electric vehicle safety.", "Blog", "Short"),
    ("Outline practical steps to reduce cold-start latency in serverless APIs.", "Blog", "Short"),
    ("Discuss how CRISPR gene editing is transforming agricultural crop resilience.", "Blog", "Short"),
    ("Explain the role of KV-cache memory in autoregressive transformer decoding.", "Blog", "Short"),
    ("Describe best practices for securing API keys in local developer environments.", "Blog", "Short"),
    ("Explain why human-written prose varies sentence length and avoids clichés.", "Blog", "Short"),
]


class NVMLTelemetrySampler:
    def __init__(self, interval_s: float = 0.1):
        self.interval_s = interval_s
        self.stop_event = threading.Event()
        self.stage = "idle"
        self.run_idx = -1
        self.rows = []
        self._thread = None

    def start(self):
        pynvml.nvmlInit()
        self._handle = pynvml.nvmlDeviceGetHandleByIndex(0)
        self._thread = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()

    def stop(self, csv_path: str):
        self.stop_event.set()
        if self._thread:
            self._thread.join(timeout=5)
        try:
            pynvml.nvmlShutdown()
        except Exception:
            pass
        if self.rows:
            with open(csv_path, "w", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=list(self.rows[0].keys()))
                writer.writeheader()
                writer.writerows(self.rows)

    def _loop(self):
        t0 = time.perf_counter()
        while not self.stop_event.is_set():
            loop_t = time.perf_counter()
            try:
                mem = pynvml.nvmlDeviceGetMemoryInfo(self._handle)
                util = pynvml.nvmlDeviceGetUtilizationRates(self._handle)
                temp = pynvml.nvmlDeviceGetTemperature(self._handle, pynvml.NVML_TEMPERATURE_GPU)
                pwr = pynvml.nvmlDeviceGetPowerUsage(self._handle) / 1000.0
                gr_clk = pynvml.nvmlDeviceGetClockInfo(self._handle, pynvml.NVML_CLOCK_GRAPHICS)
                mem_clk = pynvml.nvmlDeviceGetClockInfo(self._handle, pynvml.NVML_CLOCK_MEM)
                self.rows.append({
                    "t_sec": round(time.perf_counter() - t0, 3),
                    "run_idx": self.run_idx,
                    "stage": self.stage,
                    "vram_used_mib": round(mem.used / (1024 * 1024), 1),
                    "vram_free_mib": round(mem.free / (1024 * 1024), 1),
                    "gpu_util_pct": util.gpu,
                    "gpu_temp_c": temp,
                    "gpu_power_w": round(pwr, 2),
                    "gpu_clock_mhz": gr_clk,
                    "mem_clock_mhz": mem_clk,
                })
            except Exception:
                pass
            sleep_for = max(0.01, self.interval_s - (time.perf_counter() - loop_t))
            self.stop_event.wait(sleep_for)


def compute_local_linguistics(text: str) -> dict:
    words = re.findall(r"\b\w+\b", text.lower())
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s.strip()]
    sent_lens = [len(re.findall(r"\b\w+\b", s)) for s in sents]
    n_words = len(words)
    n_unique = len(set(words))
    ttr = round(n_unique / n_words, 4) if n_words else 0.0
    mean_sl = sum(sent_lens) / len(sent_lens) if sent_lens else 0.0
    std_sl = (
        math.sqrt(sum((x - mean_sl) ** 2 for x in sent_lens) / len(sent_lens))
        if sent_lens
        else 0.0
    )
    return {
        "word_count": n_words,
        "unique_words": n_unique,
        "ttr": ttr,
        "sentence_count": len(sents),
        "mean_sentence_len": round(mean_sl, 2),
        "sentence_len_sd": round(std_sl, 2),
    }


def trigram_jaccard(a: str, b: str) -> float:
    wa = re.findall(r"\b\w+\b", a.lower())
    wb = re.findall(r"\b\w+\b", b.lower())
    ta = set(zip(wa, wa[1:], wa[2:]))
    tb = set(zip(wb, wb[1:], wb[2:]))
    if not ta or not tb:
        return 0.0
    return round(len(ta & tb) / len(ta | tb), 4)


def mean_sd_ci(vals: list[float]) -> dict:
    if not vals:
        return {"mean": None, "sd": None, "ci95": None}
    m = statistics.mean(vals)
    sd = statistics.stdev(vals) if len(vals) > 1 else 0.0
    half_ci = 1.96 * (sd / math.sqrt(len(vals))) if len(vals) > 1 else 0.0
    return {
        "mean": round(m, 3),
        "sd": round(sd, 3),
        "ci95": [round(m - half_ci, 3), round(m + half_ci, 3)],
    }


async def main():
    n_runs = int(os.getenv("BENCH_N", len(PROMPTS)))
    sampler = NVMLTelemetrySampler(interval_s=0.1)
    sampler.start()
    await asyncio.sleep(0.5)

    runs = []
    for idx, (prompt, ctype, clen) in enumerate(PROMPTS[:n_runs]):
        sampler.run_idx = idx
        t0 = time.perf_counter()

        sampler.stage = "stage1_gemma"
        r1 = await gemma_service.generate(prompt=prompt, content_type=ctype, content_length=clen)

        sampler.stage = "unload_1_to_2"
        tu1 = time.perf_counter()
        await llama_manager.unload()
        u1 = time.perf_counter() - tu1

        sampler.stage = "stage2_flan_t5"
        r2 = await flan_t5_service.restructure(r1["content"])

        sampler.stage = "unload_2_to_3"
        tu2 = time.perf_counter()
        await llama_manager.unload()
        u2 = time.perf_counter() - tu2

        sampler.stage = "stage3_humanizer"
        r3 = await humanizer_service.humanize(r2["content"])

        sampler.stage = "unload_final"
        tu3 = time.perf_counter()
        await llama_manager.unload()
        u3 = time.perf_counter() - tu3

        total_s = time.perf_counter() - t0
        run_rows = [r for r in sampler.rows if r["run_idx"] == idx]
        peak_vram = max((r["vram_used_mib"] for r in run_rows), default=0.0)
        peak_temp = max((r["gpu_temp_c"] for r in run_rows), default=0)
        peak_pwr = max((r["gpu_power_w"] for r in run_rows), default=0.0)

        energy_j = 0.0
        for i in range(1, len(run_rows)):
            dt = run_rows[i]["t_sec"] - run_rows[i - 1]["t_sec"]
            if dt > 0:
                energy_j += 0.5 * (run_rows[i]["gpu_power_w"] + run_rows[i - 1]["gpu_power_w"]) * dt

        runs.append({
            "run_idx": idx,
            "prompt": prompt,
            "stage1_sec": r1["inference_time_sec"],
            "stage1_tok_s": r1["timings"]["predicted_per_second"],
            "unload1_sec": round(u1, 3),
            "stage2_sec": r2["inference_time_sec"],
            "unload2_sec": round(u2, 3),
            "stage3_sec": r3["inference_time_sec"],
            "stage3_tok_s": r3["timings"]["predicted_per_second"],
            "unload3_sec": round(u3, 3),
            "total_sec": round(total_s, 2),
            "transition_sec": round(u1 + u2 + u3, 3),
            "transition_pct": round(((u1 + u2 + u3) / total_s) * 100.0, 2),
            "peak_vram_mib": peak_vram,
            "peak_temp_c": peak_temp,
            "peak_power_w": peak_pwr,
            "gpu_energy_kj": round(energy_j / 1000.0, 3),
            "linguistics": {
                "stage1": compute_local_linguistics(r1["content"]),
                "stage2": compute_local_linguistics(r2["content"]),
                "stage3": compute_local_linguistics(r3["content"]),
                "trigram_jaccard_s1_s3": trigram_jaccard(r1["content"], r3["content"]),
            },
            "outputs": {
                "stage1": r1["content"],
                "stage2": r2["content"],
                "stage3": r3["content"],
            },
        })
        print(f"[Run {idx+1}/{n_runs}] total={total_s:.2f}s | peak_vram={peak_vram} MiB | S3_TTR={runs[-1]['linguistics']['stage3']['ttr']}")

    sampler.stop(os.path.join(RESULTS_DIR, "pipeline_benchmark_telemetry_100ms.csv"))

    agg = {
        "n_runs": len(runs),
        "total_sec": mean_sd_ci([r["total_sec"] for r in runs]),
        "stage1_sec": mean_sd_ci([r["stage1_sec"] for r in runs]),
        "stage2_sec": mean_sd_ci([r["stage2_sec"] for r in runs]),
        "stage3_sec": mean_sd_ci([r["stage3_sec"] for r in runs]),
        "transition_sec": mean_sd_ci([r["transition_sec"] for r in runs]),
        "transition_pct": mean_sd_ci([r["transition_pct"] for r in runs]),
        "peak_vram_mib": mean_sd_ci([r["peak_vram_mib"] for r in runs]),
        "gpu_energy_kj": mean_sd_ci([r["gpu_energy_kj"] for r in runs]),
        "stage3_ttr": mean_sd_ci([r["linguistics"]["stage3"]["ttr"] for r in runs]),
        "stage3_sentence_len_sd": mean_sd_ci([r["linguistics"]["stage3"]["sentence_len_sd"] for r in runs]),
        "trigram_jaccard_s1_s3": mean_sd_ci([r["linguistics"]["trigram_jaccard_s1_s3"] for r in runs]),
        "runs": runs,
    }
    out_json = os.path.join(RESULTS_DIR, "pipeline_benchmark_summary.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(agg, f, indent=2)
    print(f"Saved benchmark summary to {out_json}")


if __name__ == "__main__":
    asyncio.run(main())
