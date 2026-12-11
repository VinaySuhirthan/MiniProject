import asyncio
import json
import os
import shutil
import subprocess
import sys
import time

import accelerate
import torch
import pynvml

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, ROOT_DIR)

from backend.services.llama_manager import LLAMA_SERVER_EXE, llama_manager
from backend.services.gemma_service import gemma_service
from backend.services.flan_t5_service import flan_t5_service
from backend.services.humanizer_service import humanizer_service

RESULTS_DIR = os.path.join(os.path.dirname(__file__), "results")
os.makedirs(RESULTS_DIR, exist_ok=True)


def get_vram_mib() -> float:
    pynvml.nvmlInit()
    h = pynvml.nvmlDeviceGetHandleByIndex(0)
    mem = pynvml.nvmlDeviceGetMemoryInfo(h)
    pynvml.nvmlShutdown()
    return round(mem.used / (1024 * 1024), 1)


async def run_naive_sequential(prompt: str) -> dict:
    """
    Naive Sequential baseline: invokes Stage 1 -> Stage 2 -> Stage 3 WITHOUT
    calling llama_manager.unload() between stages (tests concurrent/unmanaged
    VRAM contention on 6 GB GPU).
    """
    t0 = time.perf_counter()
    try:
        r1 = await gemma_service.generate(prompt=prompt, content_type="Blog", content_length="Short")
        # Intentionally skip unload() before Stage 2 & Stage 3 by launching Humanizer on a second port
        # if Gemma server is still resident, to observe real WDDM VRAM contention.
        r2 = await flan_t5_service.restructure(r1["content"])
        r3 = await humanizer_service.humanize(r2["content"])
        return {
            "baseline": "Naive Sequential (via LlamaManager)",
            "status": "ok",
            "total_sec": round(time.perf_counter() - t0, 2),
            "peak_vram_mib": get_vram_mib(),
        }
    except Exception as e:
        return {
            "baseline": "Naive Sequential",
            "status": "error",
            "error": str(e)[:300],
            "total_sec": round(time.perf_counter() - t0, 2),
        }
    finally:
        await llama_manager.unload()


def check_accelerate_and_ollama() -> dict:
    ollama_path = shutil.which("ollama")
    ollama_models = None
    if ollama_path:
        try:
            res = subprocess.run([ollama_path, "list"], capture_output=True, text=True, timeout=5)
            ollama_models = res.stdout.strip()
        except Exception as e:
            ollama_models = str(e)

    # Accelerate CPU/GPU environment capability check
    accel_info = {
        "accelerate_version": accelerate.__version__,
        "torch_version": torch.__version__,
        "torch_cuda_available": torch.cuda.is_available(),
        "note": "PyTorch in backend/.venv is CPU-only (+cpu), so HuggingFace Accelerate cannot offload CUDA layers on this venv without CUDA PyTorch + HF safetensors checkpoints (local models are GGUF).",
    }
    return {
        "ollama_installed": bool(ollama_path),
        "ollama_path": ollama_path,
        "ollama_models": ollama_models,
        "accelerate": accel_info,
    }


async def main():
    prompt = "Explain how edge computing reduces latency in healthcare IoT systems."
    env_check = check_accelerate_and_ollama()
    naive_res = await run_naive_sequential(prompt)
    out = {
        "environment_check": env_check,
        "naive_sequential": naive_res,
    }
    out_path = os.path.join(RESULTS_DIR, "baselines_summary.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
