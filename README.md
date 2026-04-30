# ⚡ RequestApiFast

<p align="center">
  <img src="https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/Vanilla_JS-ES2022-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License" />
</p>

<p align="center">
  A lightweight, open-source web-based API testing tool — your personal Postman, built with <strong>FastAPI</strong> + vanilla HTML/CSS/JS.
</p>

---

> **Live demo screenshot placeholder**
> *(Add a GIF or screenshot of the running app here)*

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔀 **HTTP Request Builder** | Supports GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS |
| 🔑 **Headers & Params** | Add/remove key-value pairs visually |
| 📝 **Request Body** | JSON or plain-text body editor |
| 🎨 **Syntax-highlighted Responses** | Color-coded JSON with status code and latency |
| 📜 **Request History** | Last 100 requests stored in-memory, one click to replay |
| 💾 **Collections** | Save and organize frequently used requests |
| 🔒 **CORS-safe Proxy** | All requests go through the FastAPI backend — no browser CORS issues |
| 🚀 **Zero-install frontend** | Pure HTML/CSS/JS — no npm, no build step |

---

## 🏗️ Architecture

```
Browser (frontend/)
     │  HTTP POST /proxy  │  GET /history  │  POST /collections
     ▼
FastAPI Backend (backend/)
     │
     ▼  httpx async client
External API
```

The FastAPI backend acts as a **reverse proxy**: the browser sends every request to `/proxy`, the backend forwards it to the real target URL, logs it in-memory, and returns the full response. This eliminates CORS problems entirely.

---

## 📁 Project Structure

```
RequestApiFast/
├── backend/
│   ├── main.py          # FastAPI app — proxy, history, collections routes
│   ├── models.py        # Pydantic v2 request/response models
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── index.html       # Single-page UI
│   ├── style.css        # Dark-theme CSS (no frameworks)
│   └── app.js           # Vanilla JS — fetch, render, sidebar logic
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start

### Option 1 — Docker (recommended)

```bash
git clone https://github.com/425tomake/RequestApiFast.git
cd RequestApiFast
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend (API) | http://localhost:8000 |
| Swagger docs | http://localhost:8000/docs |

### Option 2 — Manual

**Backend**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend**

Open `frontend/index.html` directly in your browser, or serve it with any static server:

```bash
# Python built-in server
cd frontend
python -m http.server 3000
```

Then open **http://localhost:3000**.

---

## 📡 API Reference

The backend exposes a REST API you can also call directly:

### `POST /proxy`

Forward a request to any URL.

```json
{
  "method": "GET",
  "url": "https://jsonplaceholder.typicode.com/todos/1",
  "headers": {},
  "params": {},
  "body": null
}
```

### `GET /history?limit=20`

Return the last N proxied requests (default 20, max 100).

### `DELETE /history`

Clear all history.

### `GET /collections`

List saved requests.

### `POST /collections`

Save a request.

```json
{
  "name": "Get todos",
  "request": {
    "method": "GET",
    "url": "https://jsonplaceholder.typicode.com/todos",
    "headers": {},
    "params": {},
    "body": null
  }
}
```

### `DELETE /collections/{id}`

Delete a saved request.

> 📖 Full interactive docs: **http://localhost:8000/docs**

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Backend | [FastAPI](https://fastapi.tiangolo.com/) | Async, typed, auto-docs — the fastest Python web framework |
| HTTP Client | [httpx](https://www.python-httpx.org/) | Async HTTP client for Python |
| Data validation | [Pydantic v2](https://docs.pydantic.dev/) | Fast, Pythonic model validation |
| Frontend | Vanilla HTML/CSS/JS | Zero dependencies, works everywhere |
| Fonts | Inter + JetBrains Mono | Clean, readable UI typography |
| Containerisation | Docker + Compose | Reproducible one-command setup |

---

## 🤝 Contributing

Contributions, bug reports, and feature requests are welcome!

1. Fork the repo
2. Create a branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m "feat: add my feature"`
4. Push: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

[MIT](LICENSE) — free to use, modify, and distribute.

---

<p align="center">Made with ❤️ and ⚡ FastAPI</p>