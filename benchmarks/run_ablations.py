import asyncio
import json
import os
import sys
import time
import pynvml

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, ROOT_DIR)

from backend.services.llama_manager import llama_manager
from backend.services.flan_t5_service import flan_t5_service
from backend.services.humanizer_service import humanizer_service

RESULTS_DIR = os.path.join(os.path.dirname(__file__), "results")
os.makedirs(RESULTS_DIR, exist_ok=True)

SAMPLE_DRAFT = (
    "Edge computing brings data processing closer to medical sensors and bedside monitors. "
    "Instead of sending every raw waveform to a distant cloud data center, local gateways filter noise in milliseconds. "
    "Clinicians receive timely alerts during emergencies while sensitive patient records stay inside the hospital network. "
    "This architecture reduces network congestion and improves reliability when external internet links degrade. "
    "Hospitals can deploy compact language and vision models directly on workstation GPUs."
)


def get_vram_mib() -> float:
    pynvml.nvmlInit()
    h = pynvml.nvmlDeviceGetHandleByIndex(0)
    mem = pynvml.nvmlDeviceGetMemoryInfo(h)
    pynvml.nvmlShutdown()
    return round(mem.used / (1024 * 1024), 1)


async def sweep_humanizer_ngl():
    results = []
    # Humanizer-12B (gemma4) has 48 layers in GGUF metadata
    for ngl in [0, 8, 16, 20, 24, 32, 40, 48]:
        await llama_manager.unload()
        t0 = time.perf_counter()
        try:
            res = await humanizer_service.humanize(SAMPLE_DRAFT, ngl=ngl, ctx=4096)
            vram = get_vram_mib()
            results.append({
                "ngl": ngl,
                "status": "ok",
                "elapsed_sec": round(time.perf_counter() - t0, 2),
                "vram_mib": vram,
                "tok_per_sec": res["timings"]["predicted_per_second"],
            })
        except Exception as e:
            results.append({
                "ngl": ngl,
                "status": "error",
                "error": str(e)[:300],
                "elapsed_sec": round(time.perf_counter() - t0, 2),
            })
        finally:
            await llama_manager.unload()
        print(f"[ngl={ngl}] -> {results[-1]}")
    return results


async def sweep_flan_threads():
    results = []
    await llama_manager.unload()
    for t in [2, 4, 8, 16]:
        t0 = time.perf_counter()
        res = await flan_t5_service.restructure(SAMPLE_DRAFT, threads=t)
        results.append({
            "threads": t,
            "elapsed_sec": round(time.perf_counter() - t0, 2),
            "vram_mib": get_vram_mib(),
        })
        print(f"[flan threads={t}] -> {results[-1]}")
    return results


async def sweep_n_ctx():
    results = []
    for ctx in [2048, 4096]:
        await llama_manager.unload()
        t0 = time.perf_counter()
        res = await humanizer_service.humanize(SAMPLE_DRAFT, ngl=20, ctx=ctx)
        results.append({
            "ctx": ctx,
            "ngl": 20,
            "elapsed_sec": round(time.perf_counter() - t0, 2),
            "vram_mib": get_vram_mib(),
            "tok_per_sec": res["timings"]["predicted_per_second"],
        })
        await llama_manager.unload()
        print(f"[ctx={ctx}] -> {results[-1]}")
    return results


async def main():
    summary = {
        "humanizer_ngl_sweep": await sweep_humanizer_ngl(),
        "flan_t5_thread_sweep": await sweep_flan_threads(),
        "humanizer_ctx_sweep": await sweep_n_ctx(),
    }
    out_path = os.path.join(RESULTS_DIR, "ablations_summary.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(f"Saved ablations to {out_path}")


if __name__ == "__main__":
    asyncio.run(main())
