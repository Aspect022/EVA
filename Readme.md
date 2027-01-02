<div align="center">
  
# 🧠 EVA: Autonomous Exploratory Visual Analyst

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=flat&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Streamlit](https://img.shields.io/badge/Streamlit-FF4B4B?style=flat&logo=streamlit&logoColor=white)](https://streamlit.io/)

[![Watch the EVA demo](Docs/demo-cover.jpg)](https://jayeshrl.vercel.app/projects?project=eva)

**[Watch the four-minute demo](https://jayeshrl.vercel.app/projects?project=eva)**

*An autonomous exploratory visual analyst.*
<br>
**EVA is not just a chatbot; it is a session-based autonomous exploratory visual analyst designed to perform Understanding, Reasoning, Hypothesis Generation, Evidence Gathering, and Learning.**

Every action EVA takes is logged in an append-only **Global Analysis Ledger (GAL)** to ensure transparency, reproducibility, and human oversight.

---
</div>

## ✨ Key Features

| Module | Description |
|--------|-------------|
| 📜 **Global Analysis Ledger (GAL)** | A pure JSON-based append-only ledger tracking every reasoning step, hypothesis, and data transformation. |
| 📊 **Dataset Profiler (DPSU)** | Autonomously infers row meaning, column roles, and domain context from raw CSV uploads. |
| 🎯 **Intent Inference (QBII)** | Understands analytical goals and stakeholder context. |
| 🛠️ **Data Repair (DRIL)** | Fixes missing values, duplicates, and outliers with explicit reasoning written to the GAL. |
| 💡 **Hypothesis Engine (IHE)** | Generates plausible real-world hypotheses per observation, with a strict Human-In-The-Loop (HITL) pause for user validation. |
| 📖 **Ledger page** | Read every decision on the website: what changed in the data, the ideas with evidence for and against, and the models it tried. |
| 🔎 **Log investigation (LOM)** | Give it logs, metrics, code and settings together. It builds the timeline, weighs the possible causes and says what to do. |
| 🤖 **Machine Learning Layer (MLRL)**| Containerized, evidence-bound ML execution triggered only after hypothesis authorization. |

---

## 🚀 Quick Start Guide

<details open>
<summary><b>1️⃣ Prerequisites</b></summary>
<br>

Ensure Ollama is running with the `gpt-oss:120b-cloud` model pulled:
```powershell
ollama pull gpt-oss:120b-cloud
```

Activate your Python Virtual Environment:
```powershell
.\.venv\Scripts\Activate.ps1
```
</details>

<details open>
<summary><b>2️⃣ Running the System</b></summary>
<br>

You need two terminals: one for the backend, one for the website.

**⚡ Terminal A: backend (FastAPI)**
```powershell
.\.venv\Scripts\python.exe -m uvicorn Backend.api.main:app --port 8000
```
> 📖 **API docs**: `http://localhost:8000/docs`

**🖥️ Terminal B: website (Next.js)**
```powershell
cd Frontend\React_Based
npm install
npm run dev
```
> 🌐 **Website**: `http://localhost:3000`

An older Streamlit interface is still there: `python -m streamlit run Frontend\streamlit_app.py`.

**🧪 Tests**
```powershell
pip install pytest
python -m pytest Backend/tests
```
</details>

---

## 📂 Project Structure

```text
EVA/
├── ⚙️ Backend/          # FastAPI app, LangGraph orchestrator, reasoning agents, GAL storage
├── 🎨 Frontend/         # User interfaces (Streamlit app & React dashboard)
├── 🧠 Agents/           # Specialized reasoning modules and ML utilities
├── 📚 Docs/             # Architecture documentation, design records
└── 📁 eva_sessions/     # UUID-based session state directories (GAL & data snapshots)
```

> **Tip:** Click on the module names below to view their specific READMEs:
> [`/Backend`](./Backend/README.md) • [`/Frontend`](./Frontend/README.md) • [`/Agents`](./Agents/README.md) • [`/Docs`](./Docs/README.md)

---

## ⚙️ Configuration

The system uses local environment variables and JSON configurations located in the `Backend` directory.

| Environment Variable | Description | Default Value |
|----------------------|-------------|---------------|
| `PORT` | Backend API port | `8000` |
| `OLLAMA_URL` | Local Ollama endpoint | `http://localhost:11434` |

---

## 📖 Documentation & Planning

Explore the deep architecture and implementation progress of EVA:

- 🏛️ [Master Architecture](./Docs/EVA-DataScience/Mini-Docs/01_EVA_Master_Architecture.md)
- 📈 [Implementation Tracker](./Implementation_Tracker.md)
- 🛣️ [Phased Plan](./eva-phased-plan.md)

---

<div align="center">
  <i>Developed with ❤️ for Autonomous Data Science</i>
</div>
