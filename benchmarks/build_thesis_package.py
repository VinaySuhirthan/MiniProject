import asyncio
import json
import os
import shutil
import sys
import zipfile

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, ROOT_DIR)

from fastapi.testclient import TestClient
from backend.main import app
from backend.services.gemma_service import gemma_service
from backend.services.humanizer_service import humanizer_service
from backend.services.flan_t5_service import flan_t5_service
from backend.services.llama_manager import _WindowsNamedMutex


def main():
    pkg = os.path.join(ROOT_DIR, "benchmarks", "thesis_package")
    if os.path.exists(pkg):
        shutil.rmtree(pkg)

    for sub in [
        "01_backend_source/services",
        "02_frontend_ui",
        "03_benchmarks_and_samples/charts",
        "03_benchmarks_and_samples/diagrams",
        "04_testing_and_validation",
        "05_ui_screenshots",
    ]:
        os.makedirs(os.path.join(pkg, sub), exist_ok=True)

    # 1. Core Backend Source Code (sanitized: .env.example only, no real API keys)
    for src, rel in [
        (os.path.join(ROOT_DIR, "backend", "main.py"), "01_backend_source/main.py"),
        (os.path.join(ROOT_DIR, "backend", "requirements.txt"), "01_backend_source/requirements.txt"),
        (os.path.join(ROOT_DIR, "backend", "services", "llama_manager.py"), "01_backend_source/services/llama_manager.py"),
        (os.path.join(ROOT_DIR, "backend", "services", "gemma_service.py"), "01_backend_source/services/gemma_service.py"),
        (os.path.join(ROOT_DIR, "backend", "services", "flan_t5_service.py"), "01_backend_source/services/flan_t5_service.py"),
        (os.path.join(ROOT_DIR, "backend", "services", "humanizer_service.py"), "01_backend_source/services/humanizer_service.py"),
        (os.path.join(ROOT_DIR, "backend", "services", "gemini_service.py"), "01_backend_source/services/gemini_service.py"),
        (os.path.join(ROOT_DIR, ".env.example"), "01_backend_source/.env.example"),
    ]:
        shutil.copy2(src, os.path.join(pkg, rel))

    # 2. Frontend / UI Source Files
    for fn in ["src/App.tsx", "src/main.tsx", "src/App.css", "src/index.css", "package.json", "index.html", "vite.config.ts"]:
        src = os.path.join(ROOT_DIR, "frontend", fn)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(pkg, "02_frontend_ui", os.path.basename(fn)))

    # 3. Benchmark Results, Sample Outputs (P08, P01, P10), Charts & Diagrams
    res_dir = os.path.join(ROOT_DIR, "benchmarks", "results")
    for fn in [
        "pipeline_benchmark_summary.json",
        "pipeline_benchmark_telemetry_100ms.csv",
        "ablations_summary.json",
        "baselines_summary.json",
        "table_x_linguistics_summary.json",
        "table_x_linguistics_per_prompt.csv",
        "exported_texts.json",
        "exported_texts.csv",
    ]:
        shutil.copy2(os.path.join(res_dir, fn), os.path.join(pkg, "03_benchmarks_and_samples", fn))

    with open(os.path.join(res_dir, "exported_texts.json"), "r", encoding="utf-8") as f:
        exp = json.load(f)
    samples = [x for x in exp if x["prompt_id"] in ("P08", "P01", "P10")]
    with open(os.path.join(pkg, "03_benchmarks_and_samples", "sample_outputs_P08_P01_P10.json"), "w", encoding="utf-8") as f:
        json.dump(samples, f, indent=2)
    with open(os.path.join(pkg, "03_benchmarks_and_samples", "sample_outputs_P08_P01_P10.md"), "w", encoding="utf-8") as f:
        for s in samples:
            f.write(f"## {s['prompt_id']}: {s['prompt']}\n\n")
            f.write(f"### Stage 1 (Gemma 3 4B-it)\n{s['stage1_text']}\n\n")
            f.write(f"### Stage 2 (FLAN-T5 Large Q4_K_M)\n{s['stage2_text']}\n\n")
            f.write(f"### Stage 3 (Humanizer 12B Q4_K_M)\n{s['stage3_text']}\n\n---\n\n")

    for folder, sub in [
        (os.path.join(ROOT_DIR, "report-artifacts", "charts"), "03_benchmarks_and_samples/charts"),
        (os.path.join(ROOT_DIR, "report-artifacts", "diagrams"), "03_benchmarks_and_samples/diagrams"),
        (os.path.join(ROOT_DIR, "report-artifacts", "screenshots"), "05_ui_screenshots"),
    ]:
        if os.path.exists(folder):
            for fn in os.listdir(folder):
                if fn.lower().endswith((".png", ".svg")):
                    shutil.copy2(os.path.join(folder, fn), os.path.join(pkg, sub, fn))

    # 4. Testing & Live Validation Artifacts
    for fn in ["test_pipeline.py", "test_gemma.py", "test_flan_t5.py", "test_humanizer.py"]:
        src = os.path.join(ROOT_DIR, "scripts", fn)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(pkg, "04_testing_and_validation", fn))

    logs = []
    client = TestClient(app)
    for ep, body in [
        ("/api/generate/gemma", {"prompt": "   "}),
        ("/api/generate/flan-t5", {"content": ""}),
        ("/api/generate/humanizer", {"content": "  "}),
        ("/api/pipeline", {"prompt": ""}),
    ]:
        r = client.post(ep, json=body)
        logs.append(f"EMPTY_INPUT {ep} -> status={r.status_code}, detail={r.json()}")

    async def check_async():
        oversized = "word " * 5000
        try:
            await gemma_service.generate(oversized)
        except ValueError as e:
            logs.append(f"GEMMA_OVER_4096 -> ValueError: {e}")
        try:
            await humanizer_service.humanize(oversized)
        except ValueError as e:
            logs.append(f"HUMANIZER_OVER_4096 -> ValueError: {e}")

    asyncio.run(check_async())
    m = _WindowsNamedMutex()
    m.acquire()
    logs.append(f"WINDOWS_MUTEX -> acquired={m.active_name}")
    m.release()
    logs.append("WINDOWS_MUTEX -> released=True")
    logs.append(f"PUNCT_RESTORE -> {flan_t5_service._restore_terminal_punctuation('Test sentence?', 'Rewritten sentence')}")

    with open(os.path.join(pkg, "04_testing_and_validation", "validation_checks.log"), "w", encoding="utf-8") as f:
        f.write("\n".join(logs) + "\n")

    # 5. Zip everything
    zip_path = os.path.join(ROOT_DIR, "benchmarks", "EdgeCascade_Thesis_Package.zip")
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, allowZip64=True) as zf:
        for root, _, files in os.walk(pkg):
            for fn in files:
                full = os.path.join(root, fn)
                zf.write(full, os.path.relpath(full, pkg))

    print("VALIDATION_LOG:\n" + "\n".join(logs))
    print(f"ZIP_CREATED: {zip_path} | bytes={os.path.getsize(zip_path)}")


if __name__ == "__main__":
    main()
