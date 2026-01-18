Virtual Environment & Isolation Guidelines
------------------------------------------

Create the local virtual environment
- Use Python 3.11+ installed on the host.
- Run from the project root directory (e.g., `E:\bug_tracker`) so `.venv/` sits next to the repo.
- Create: `python -m venv .venv`
- Do NOT commit the `.venv/` directory; it is local-only.

Activate the virtual environment
- Windows (PowerShell): `.\.venv\Scripts\Activate.ps1`
- Windows (cmd): `.\.venv\Scripts\activate`
- macOS/Linux (bash/zsh): `source .venv/bin/activate`
- Verify: `python --version` and `pip --version` should resolve inside `.venv`.

Install dependencies (local dev)
- Upgrade tooling: `python -m pip install --upgrade pip`
- Install backend deps: `pip install -r backend/requirements.txt`

Relationship to Docker
- `.venv` is for local development only.
- Docker is the system-of-truth runtime; it installs dependencies inside the container.
- Do not copy `.venv` into Docker images.

.gitignore entries (required)
- `.venv/`
- `__pycache__/`
- `*.pyc`
- `.env`
- `.DS_Store`
