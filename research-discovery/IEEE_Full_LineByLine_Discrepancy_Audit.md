# Full Line-by-Line Discrepancy Audit: Uploaded `IEEE.pdf` vs. Real-Live System Data

**Audit Date:** 2026-12-08  
**Audited Document:** Uploaded `IEEE.pdf` (10 pages, *"SLM-Based EdgeCascade: Dynamic Memory-Aware Orchestration of Heterogeneous Language Models for Fact-Grounded, Plagiarism-Resistant and Human-Like Short Content Generation on Consumer Hardware"*)  
**Ground-Truth Sources:** Live hardware/OS queries (`nvidia-smi`, Windows CIM), model GGUF headers on disk (`models/`), `runtime/llama.cpp/llama-cli.exe --version`, `backend/` source code & `.env`, and a fresh live 3-stage pipeline execution (`live_test_audit.py` with 100 ms `nvidia-smi` telemetry; **zero** old draft data used).

---

## 1. Executive Summary of Findings

A literal line-by-line comparison of the uploaded `IEEE.pdf` against real-live system hardware, software configuration, model files, backend source code, and a fresh live 3-stage pipeline run reveals **critical discrepancies across every major dimension**:

1. **Wrong Host Platform & Driver Stack (Table II, Sections I, V, VII, IX):** The paper describes an **AMD Ryzen 7 5800H / DDR4-3200 / PCIe 3.0 x4 / Windows 11 Build 22631.4317 / Driver 551.86 / `llama.cpp` b2840 / PyTorch 2.4.0+cpu / Transformers 4.44 / NVML v12** testbed. The actual live machine is a **13th Gen Intel Core i5-13450HX (10C/16T) / 16 GB DDR5-5600 / RTX 3050 6GB Laptop GPU (80.00 W default, 95.00 W max, PCIe Gen 4 x8) / Windows 11 Home Single Language Build 26300 / Driver 581.95 (CUDA 13.0) / `llama.cpp` 0.8.0-dev (build 12101) / PyTorch 2.15.0+cpu / Transformers 5.22.1**, with **no `pynvml` package installed**.
2. **Default Cloud Stage 1 Configuration (`.env`):** `.env` sets `MODEL1=true` (`GEMINI_MODEL=gemini-2.5-flash`), meaning the default `/api/pipeline` endpoint calls **Gemini Cloud** for Stage 1 rather than local Gemma 3 4B unless `MODEL1=false` or cloud fails.
3. **Unimplemented OS-Level Primitives & Fabricated Pseudocode (Algorithms 1–2, Table I, Sections I, III, IV):** The paper's `Global\EdgeCascade_VRAM_Lock` named OS mutex, `64 MiB` shared memory, `OpenProcess` / `50 ms` NVML polling loop, `Win32_EmptyWorkingSet` calls, `1.2s` settle delay, `>4,096`-token dynamic `ngl=16` fallback, and `flan-t5-engine` PyTorch INT8 runner **do not exist in `backend/`**. Actual orchestration uses Python `asyncio.Lock()`, `llama-server.exe` (Stages 1 & 3), `llama-completion.exe` (Stage 2), `taskkill /F`, and `time.sleep(1.0)`.
4. **Model Parameter, Layer, Format & Size Mismatches (Table III, Abstract, Section I):**
   - **Gemma 3 4B:** `3.88B` params (`34` layers, `2,374.4 MiB` / `2.49 GB`), not `4.22B` / `36L` / `2,490 MiB`.
   - **FLAN-T5 Large:** Backend actually loads **`flan-t5-large-paraphraser-Q4_K_M.gguf`** (`783.15M` params, `48L` = 24+24, `464.4 MiB` / `0.49 GB`) via `llama-completion.exe`, **not** PyTorch `INT8` (`1,620 MiB`).
   - **Humanizer 12B:** `11.91B` params (`gemma4` architecture, **`48` layers**, `7,271.9 MiB` / `7.63 GB`), not `12.18B` / `40L` / `7,320 MiB`.
   - **Total:** `16.57B` parameters (`10.60 GB` active Q4_K_M disk footprint), not `17.2B` (`11.5 GB`).
5. **Live Telemetry & Performance Divergences (Abstract, Fig. 1–2, Tables IV–VII, X, Section IX):**
   - Live 3-stage local run completed in **`175.90s`** (`26.57s` Stage 1, `1.70s` unload, `46.10s` Stage 2, `1.37s` unload, `97.97s` Stage 3, `2.20s` final unload) vs. `254.35s` in the paper.
   - Stage 2 `ngl=0` still spiked GPU VRAM to **`205.0 MiB`** (contradicting `V_2 = 0`).
   - Peak GPU power reached **`84.08 W`** (contradicting `35W–60W` TGP and `54W` steady-state claims).
   - Stage 2 `Q4_K_M` GGUF stripped sentence-ending periods (collapsing 16 sentences into 1 block before Stage 3 restored 12 sentences; live `TTR = 0.6208` vs. `0.684`).
   - No AI-detector (`Binoculars`, `GPTZero`, `Turnitin`), `Perplexity`, `Syntactic Entropy`, or baseline comparison (`Accelerate`, `FlexGen`, `Ollama`, `Naive`) harnesses exist in `backend/`.

---

## 2. Live System Ground-Truth Baseline (Collected 2026-12-08)

| Component | Real-Live Observed Value | Source |
| :--- | :--- | :--- |
| **CPU** | 13th Gen Intel(R) Core(TM) i5-13450HX (10 Cores, 16 Logical Processors, 2400 MHz base) | `Win32_Processor` |
| **System RAM** | 16 GiB (`17,179,869,184` bytes), 5600 MT/s (DDR5-5600) | `Win32_PhysicalMemory` |
| **GPU** | NVIDIA GeForce RTX 3050 6GB Laptop GPU (`6,144 MiB` total; `6,002 MiB` free / `142 MiB` WDDM baseline) | `nvidia-smi` |
| **GPU Power Limits** | Default `80.00 W`, Current `78.21 W`, Min `1.00 W`, Max `95.00 W` | `nvidia-smi -q` |
| **GPU PCIe Link** | PCIe Gen 4 (`current=4, max=4`), Width `8x` current (`16x` max) | `nvidia-smi` |
| **OS** | Microsoft Windows 11 Home Single Language, Version `10.0.26300`, Build `26300` | `Win32_OperatingSystem` |
| **GPU Driver / CUDA** | Driver `581.95`, CUDA `13.0` | `nvidia-smi -q` |
| **Inference Engine** | `llama.cpp` `0.8.0-dev` (build `12101`, commit `960b1d51b`, Clang `20.1.8` x86_64) | `llama-cli.exe --version` |
| **Python Stack** | `torch 2.15.0+cpu`, `transformers 5.22.1`, `accelerate 1.15.0`, `fastapi 0.162.0`, `psutil 7.2.2` (`pynvml` absent) | `backend/.venv` |
| **Default `.env`** | `MODEL1=true`, `GEMINI_MODEL=gemini-2.5-flash` (cloud Stage 1 enabled by default) | `d:\fmini\fmini\.env` |

---

## 3. Line-by-Line Discrepancies by Paper Section

### 3.1 Page 1 — Abstract & Keywords

| Location | Paper Claim (Exact Value / Text) | Real-Live System Data | Discrepancy Type |
| :--- | :--- | :--- | :--- |
| Page 1, Abstract | *"three heterogeneous models totaling 17.2B parameters (11.5 GB quantized)"* | `3,880,099,328` (Gemma 3 4B) + `783,150,080` (FLAN-T5 Large) + `11,907,350,576` (Humanizer 12B) = **`16.57B` parameters**; active Q4_K_M disk footprint = **`10.60 GB`** (`9.87 GiB`) | Value Mismatch |
| Page 1, Abstract | *"incorporating a 1.2s driver-reclamation settle delay"* | `llama_manager.py:_stop_server_sync()` executes **`time.sleep(1.0)`** (`1.0s`) | Code Drift |
| Page 1, Abstract | *"peak VRAM consumption of 4,287.0 MiB, maintaining 1,857.0 MiB (30.2%) of headroom"* | Live run peak Stage 3 VRAM: **`4,283.0 MiB`** (`1,861.0 MiB` = `30.29%` below `6,144 MiB` total; `1,719.0 MiB` below `6,002 MiB` usable) | Minor Measurement Variance |
| Page 1, Abstract | *"mean latency of 254.35s (SD 55.84s) with only 2.21% transition overhead"* | Live 3-stage run: **`175.90s`** total (`5.26s` = **`2.99%`** unload transition overhead) | Live Benchmark Mismatch |
| Page 1, Abstract | *"Type-Token Ratio of 0.684, and reducing AI-detection likelihood from 98.4% to 1.8%"* | Live run Stage 3 `TTR = 0.6208` (Stage 1 `0.6132`, Stage 2 `0.5552`); **no AI-detector evaluation code** exists in `backend/` | Live Metric Mismatch / Unverified |

---

### 3.2 Pages 1–2 — Section I (Introduction)

| Location | Paper Claim (Exact Value / Text) | Real-Live System Data | Discrepancy Type |
| :--- | :--- | :--- | :--- |
| Page 1, Sec. I | *"96-bit memory bus (168 GB/s bandwidth), and a 35W–60W Total Graphics Power (TGP) envelope under Windows Display Driver Model (WDDM) 3.1"* | Live GPU power limits: **`80.00 W` default / `95.00 W` max**; live Stage 1 peak draw reached **`84.08 W`**; OS is **Windows 11 Build 26300** | Hardware/OS Mismatch |
| Page 1, Sec. I | *"Gemma 3 4B-it [15] ... FLAN-T5 Large 770M [16] ... 12B refinement model [17] ... combined memory footprint exceeds 11.5 GB (and 13.8 GB with KV caches)"* | Active Stage 1 in `.env` is **`gemini-2.5-flash` (`MODEL1=true`)**; local GGUFs total `10.60 GB`; Stage 2 uses `Q4_K_M` (`0.49 GB`), not `f16` (`1.57 GB`) | Config & Footprint Mismatch |
| Page 2, Sec. I (Contrib. 1) | *"enforces single-model VRAM residency through an OS-level mutex"* | `backend/main.py` (`generation_lock`) and `llama_manager.py` (`self._lock`) use **in-process `asyncio.Lock()`**, not an OS-level mutex | Unimplemented Feature |
| Page 2, Sec. I (Contrib. 3) | *"1.2-second driver-reclamation settle delay"* | Code uses **`time.sleep(1.0)`** (`1.0s`) in `llama_manager.py:85` | Code Drift |
| Page 2, Sec. I (Contrib. 5) | *"maintaining a peak footprint of 4,287.0 MiB ... reducing AI-detector flags from 98.4% to 1.8%"* | Live peak **`4,283.0 MiB`**; no AI-detector integration exists in `backend/` | Variance / Unverified |

---

### 3.3 Pages 2–3 — Section II (Background & Related Work) & Table I

| Location | Paper Claim (Exact Value / Text) | Real-Live System Data | Discrepancy Type |
| :--- | :--- | :--- | :--- |
| Page 2, Sec. II.B | *"bottlenecked by the PCIe 3.0 host-to-device bus (3.94 GB/s)"* | Live GPU runs at **PCIe Gen 4 x8** (`nvidia-smi`: `pcie.link.gen.current = 4`, `pcie.link.width.current = 8`) | Hardware Mismatch |
| Page 2, Sec. II.C | *"WDDM 3.x memory management ... 2.0-second Timeout Detection and Recovery (TDR) threshold"* | No TDR handling, WDDM APIs, or registry checks exist in `backend/` | Unimplemented / Unverified |
| Page 3, Table I | *EdgeCascade: `OS-Mutex` = Yes, `Explicit WDDM Flush` = Yes, `VRAM Peak` = 4,287 MiB* | `asyncio.Lock()` only (no OS-Mutex); `taskkill /F` + `time.sleep(1.0)` (no explicit WDDM flush); live peak **`4,283.0 MiB`** | Architecture Mismatch |

---

### 3.4 Pages 3–4 — Section III (System Model, Equations 1–10, Lemmas 1–2, Theorem 1)

| Location | Paper Claim (Exact Value / Text) | Real-Live System Data | Discrepancy Type |
| :--- | :--- | :--- | :--- |
| Page 3, Sec. III | *"V_overhead = 421.3 MiB, V_kv = 120.0 MiB ... V_sys = 450.0 MiB (reserved for Windows DWM.exe)"* | Live idle `nvidia-smi` shows `6,144 MiB` total and `6,002 MiB` free -> **`142.0 MiB`** actual OS/WDDM reservation (not `450.0 MiB`) | Hardware Baseline Mismatch |
| Page 3–4, Theorem 1 | *"V_peak = 4,287.0 MiB <= 6,144 - 450.0 = 5,694.0 MiB, leaving 1,407.0 MiB margin"* | Live peak **`4,283.0 MiB`** with `142.0 MiB` OS baseline -> **`1,719.0 MiB`** free below `6,002 MiB` usable (`1,861.0 MiB` below `6,144 MiB`) | Measurement Mismatch |
| Page 4, Sec. III | *"Stage 2 (V_2 = 0)"* | Live Stage 2 (`llama-completion.exe -ngl 0`) recorded **`205.0 MiB` peak VRAM** (`58.5 MiB` avg) due to CUDA runtime initialization | Live Telemetry Mismatch |
| Page 4, Lemma 2 | *"tau_d ≈ 0.28s ... tau_settle >= 1.28s ... EdgeCascade enforces tau_settle = 1.2s"* | **Internal contradiction** (`1.2s < 1.28s`), and actual code uses **`time.sleep(1.0)`** (`1.0s`) with no `tau_d` measurement | Internal Contradiction & Code Drift |

---

### 3.5 Pages 4–5 — Fig. 1, Section IV & Algorithms 1–2

| Location | Paper Claim (Exact Value / Text) | Real-Live System Data | Discrepancy Type |
| :--- | :--- | :--- | :--- |
| Page 4, Fig. 1 | *Stage 1: `21.48 tok/s`, `23.83s`; `WDDM Flush tau=1.2s`; Stage 2: `FLAN-T5 770M INT8`, `16 AVX2 Threads`, `6.38 tok/s`, `80.17s`; Stage 3: `4,287.0 MiB`, `3.54 tok/s`, `144.72s`* | Live run: Stage 1 **`26.57s`** (`3,105.0 MiB` peak); unload **`1.70s`** (`sleep(1.0)`); Stage 2 **`46.10s`** using **`Q4_K_M` GGUF** via `llama-completion.exe` (no INT8 PyTorch, no `--threads 16` flag); unload **`1.37s`**; Stage 3 **`97.97s`** (`4,283.0 MiB` peak) | Live Timing & Implementation Mismatch |
| Page 5, Alg. 1 (Line 1–2) | *`M <- CreateMutex("Global\EdgeCascade_VRAM_Lock")`; `S <- OpenSharedMemory(64 MiB)`* | **Completely absent.** `backend/main.py` uses `generation_lock = asyncio.Lock()` and passes Python `str` variables in memory | Fabricated Pseudocode |
| Page 5, Alg. 1 (Line 5, 11) | *`InvokeProcess("llama-cli", ..., ngl=99 / 20)`* | `gemma_service.py` & `humanizer_service.py` launch **`llama-server.exe`** and call `POST /completion` over HTTP | Implementation Mismatch |
| Page 5, Alg. 1 (Line 7–9) | *`WaitDriverReclaim(1.2s)`; `InvokeProcess("flan-t5-engine", ..., threads=16)`* | `llama_manager.py` calls **`time.sleep(1.0)`**; `flan_t5_service.py` calls **`llama-completion.exe`** per sentence with `-ngl 0` and **no `-t 16` flag** | Implementation Mismatch |
| Page 5, Alg. 2 (Lines 1–10) | *`OpenProcess`, `NVMLGetDeviceMemoryUsed` every `50 ms` up to `1.2s`, `Win32_EmptyWorkingSet()`* | **100% unimplemented.** `_stop_server_sync()` calls `terminate()`/`kill()`, `taskkill /F /IM llama-server.exe` & `llama-completion.exe`, and `time.sleep(1.0)` | Fabricated Algorithm |

---

### 3.6 Pages 5–6 — Section V, Table II & Table III

| Location | Paper Claim (Exact Value / Text) | Real-Live System Data | Discrepancy Type |
| :--- | :--- | :--- | :--- |
| Page 5, Table II (CPU) | *AMD Ryzen 7 5800H (8C/16T, 3.2 GHz)* | **13th Gen Intel(R) Core(TM) i5-13450HX (10C/16T, 2.4 GHz base)** | Hardware Mismatch |
| Page 5, Table II (RAM) | *16 GB DDR4-3200 (51.2 GB/s)* | **16 GB DDR5-5600** | Hardware Mismatch |
| Page 5, Table II (GPU) | *RTX 3050 6 GB (2,048 CUDA / 64 Tensor, 35W–60W)* | **RTX 3050 6GB Laptop GPU, `80.00 W` default (`95.00 W` max), `84.08 W` observed peak** | Hardware Spec Mismatch |
| Page 5, Table II (Bus) | *PCIe 3.0 x4 (3.94 GB/s)* | **PCIe Gen 4 x8** | Hardware Mismatch |
| Page 5, Table II (OS) | *Windows 11 Home Build 22631.4317* | **Windows 11 Home Single Language Build 26300** | OS Mismatch |
| Page 5, Table II (Driver) | *NVIDIA Driver 551.86 (WDDM 3.1)* | **NVIDIA Driver `581.95` (CUDA `13.0`)** | Driver Mismatch |
| Page 5, Table II (Runtime) | *`llama.cpp` b2840 (CUDA 12.2)* | **`llama.cpp` `0.8.0-dev` (build `12101`, commit `960b1d51b`)** | Version Mismatch |
| Page 5, Table II (PyTorch/HF) | *PyTorch 2.4.0+cpu, Transformers 4.44* | **`torch 2.15.0+cpu`, `transformers 5.22.1`** | Version Mismatch |
| Page 5, Table II (Telemetry) | *NVML v12 (`pynvml`, 100 ms)* | **`pynvml` is not installed**; `llama_manager.py` shells out to `nvidia-smi` only on `/api/status` | Missing Dependency |
| Page 6, Table III (Stage 1) | *Gemma 3 4B-it: `4.22B` / `36L` / `Q4_K_M` / `2,490 MiB`* | **`3.88B`** (`3,880,099,328` params) / **`34L`** / `Q4_K_M` / **`2,374.4 MiB`** (`2,489,757,856` bytes) | Model Spec Mismatch |
| Page 6, Table III (Stage 2) | *FLAN-T5 Large: `770M` / `48L` / `INT8` / `1,620 MiB`* | **`783.15M`** / `48L` (24+24) / **`Q4_K_M` GGUF** / **`464.4 MiB`** (`486,985,312` bytes; unused `f16` is `1,495.0 MiB`) | Model Format & Size Mismatch |
| Page 6, Table III (Stage 3) | *Humanizer 12B: `12.18B` / `40L` / `Q4_K_M` / `7,320 MiB`* | **`11.91B`** (`11,907,350,576` params, `gemma4`) / **`48L`** / `Q4_K_M` / **`7,271.9 MiB`** (`7,625,160,864` bytes) | Model Spec Mismatch |

---

### 3.7 Pages 6–8 — Sections VI–VIII (Tables IV–VII, Fig. 2, Table X)

| Location | Paper Claim (Exact Value / Text) | Real-Live System Data | Discrepancy Type |
| :--- | :--- | :--- | :--- |
| Page 6, Table IV & Sec. VI | *Baselines (`Accelerate 100% OOM`, `FlexGen 1,284.10s`, `Ollama 80% OOM`, `Naive 482.19s`); EdgeCascade `254.35s ± 55.84s`* | Live EdgeCascade run: **`175.90s`**. No `Accelerate`, `FlexGen`, `Ollama`, or `Naive` baseline runners exist in `backend/` | Live Timing Mismatch / Unverified Baselines |
| Page 6, Fig. 2 | *VRAM time-series: Stage 1 `~2,500 MiB`, Stage 2 `0 MiB`, Stage 3 `4,287.0 MiB`* | Live 100 ms trace: Stage 1 peak **`3,105.0 MiB`**, Stage 2 peak **`205.0 MiB`**, Stage 3 peak **`4,283.0 MiB`** | Live Telemetry Mismatch |
| Page 7, Table V | *Stage 1 `23.83s` (`1.34s` load); Stage 2 `80.17s` (`3.95s` load); Stage 3 `144.72s`; Transitions `5.63s (2.21%)`* | Live run: Stage 1 **`26.57s`** (`16.98s` server startup + `8.22s` gen); Stage 2 **`46.10s`** (17 CLI calls incl. 1s sleeps); Stage 3 **`97.97s`** (`9.86s` startup + `86.75s` gen); Unload transitions **`5.26s` (`2.99%`)** | Live Latency Breakdown Mismatch |
| Pages 7–8, Tables VI–VII & Sec. VII.C | *`ngl` sweep `0..40`, `tau_settle` sweep `0..2.0s`, `N_ctx=2048 -> 4,810 MiB`, `2->16 threads`, `42.1 GB/s`, `54W`* | Code hardcodes `ngl=99/0/20`, `ctx=4096`, `sleep(1.0)`, and no `-t` flag; live GPU drew up to **`84.08 W`** (Stage 1) and **`14.25 W` avg / `51.05 W` max** (Stage 3) | Config & Power Mismatch |
| Page 8, Table X | *`TTR 0.684`, Perplexity, Burstiness, Syntactic Entropy, `Binoculars`, `GPTZero`, `Turnitin` (`98.4% -> 1.8%`)* | Live text stats: Stage 1 `TTR 0.6132` (16 sents, SD `6.61`w) -> Stage 2 `TTR 0.5552` (1 run-on block due to stripped periods) -> Stage 3 **`TTR 0.6208`** (12 sents, SD **`13.06`w**). No Perplexity/Entropy/AI-detector code exists in `backend/` | Live Linguistic Mismatch / Unverified |

---

### 3.8 Pages 9–10 — Sections IX–X & References

| Location | Paper Claim (Exact Value / Text) | Real-Live System Data | Discrepancy Type |
| :--- | :--- | :--- | :--- |
| Page 9, Sec. IX | *Thermal steady-state `74.2°C`, `1,485 MHz` clock, `19.18 kJ` energy* | Live run: **`70.0°C` max** (Stage 1, `1,586 MHz` avg) / **`68.0°C` max** (Stage 3, `456 MHz` avg); **`3.098 kJ`** GPU energy | Live Thermal/Clock/Energy Mismatch |
| Page 9, Sec. IX | *"prompts exceeding 4,096 tokens automatically trigger dynamic fallback to `ngl=16`"* | **Unimplemented.** Both `gemma_service.py:94-95` and `humanizer_service.py:84-85` raise `ValueError` when estimated tokens exceed the `4,096` context window | Unimplemented Feature |
| Pages 9–10, Refs [1]–[37] | *External literature citations* | Not directly verifiable against local system telemetry; note `llama.cpp` runtime is `0.8.0-dev` (build `12101`), not `b2840` | Runtime Citation Drift |
