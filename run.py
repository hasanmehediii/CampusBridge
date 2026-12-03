#!/usr/bin/env python3
"""Start CampusBridge locally with one command: PostgreSQL, Spring Boot API, React frontend and gateway.

Usage (from anywhere):
    python run.py           build and start everything, then print the URL
    python run.py --demo    same, and create the synthetic demo accounts
    python run.py --logs    start, then follow the logs (Ctrl+C stops following, services keep running)
    python run.py --stop    stop everything and keep the database and CV volumes

Needs only Python 3.8+ and Docker Desktop (or Docker Engine with Compose).
"""
import argparse
import secrets
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ENV = ROOT / ".env"


def fail(message):
    print(f"error: {message}", file=sys.stderr)
    sys.exit(1)


def docker(*args, capture=False):
    return subprocess.run(["docker", *args], cwd=ROOT, text=True,
                          stdout=subprocess.PIPE if capture else None,
                          stderr=subprocess.PIPE if capture else None)


def check_docker():
    if not shutil.which("docker"):
        fail("Install Docker Desktop (or Docker Engine with Compose) and make sure `docker` is on your PATH.")
    if docker("compose", "version", "--short", capture=True).returncode != 0:
        fail("Docker Compose is required. Install or update Docker Desktop or the Compose plugin.")
    if docker("info", "--format", "{{.ServerVersion}}", capture=True).returncode != 0:
        fail("Docker is not running. Start Docker Desktop, then run this again.")


def read_env():
    values = {}
    for line in ENV.read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            values[key.strip()] = value.strip()
    return values


def set_env(key, value):
    lines = ENV.read_text(encoding="utf-8").splitlines()
    for i, line in enumerate(lines):
        if line.startswith(key + "="):
            lines[i] = f"{key}={value}"
            break
    else:
        lines.append(f"{key}={value}")
    ENV.write_text("\n".join(lines) + "\n", encoding="utf-8")


def ensure_env():
    """Create a gitignored .env from .env.example with generated local secrets, once."""
    if ENV.exists():
        return
    template = (ROOT / ".env.example").read_text(encoding="utf-8")
    replacements = {
        "POSTGRES_PASSWORD=replace_with_local_secret": f"POSTGRES_PASSWORD={secrets.token_hex(16)}",
        "CAMPUSBRIDGE_ADMIN_EMAIL=\n": "CAMPUSBRIDGE_ADMIN_EMAIL=admin@campusbridge.local\n",
        "CAMPUSBRIDGE_ADMIN_PASSWORD=\n": f"CAMPUSBRIDGE_ADMIN_PASSWORD={secrets.token_hex(16)}\n",
        "DEMO_PASSWORD=\n": f"DEMO_PASSWORD={secrets.token_hex(16)}\n",
    }
    for old, new in replacements.items():
        template = template.replace(old, new)
    ENV.write_text(template, encoding="utf-8")
    print("Created .env with generated local passwords (gitignored).")


def main():
    parser = argparse.ArgumentParser(description="Run CampusBridge locally with Docker Compose.")
    parser.add_argument("--stop", action="store_true", help="stop all services (data is kept)")
    parser.add_argument("--demo", action="store_true", help="enable synthetic demo accounts")
    parser.add_argument("--logs", action="store_true", help="follow logs after starting")
    args = parser.parse_args()

    check_docker()

    if args.stop:
        sys.exit(docker("compose", "down").returncode)

    ensure_env()
    if args.demo:
        set_env("DEMO_SEED_ENABLED", "true")

    print("Building and starting database, backend, frontend and gateway (first run takes a few minutes)...")
    if docker("compose", "up", "--build", "-d", "--wait", "--wait-timeout", "300").returncode != 0:
        fail("CampusBridge failed to start. Run `docker compose ps` and `docker compose logs api` for details.")

    address = docker("compose", "port", "gateway", "80", capture=True).stdout.strip()
    address = address.replace("0.0.0.0", "127.0.0.1") or "127.0.0.1:8080"
    env = read_env()
    print()
    print(f"CampusBridge is running at http://{address}")
    print(f"  Admin login : {env.get('CAMPUSBRIDGE_ADMIN_EMAIL', '')}  (password: CAMPUSBRIDGE_ADMIN_PASSWORD in .env)")
    if env.get("DEMO_SEED_ENABLED") == "true":
        print("  Demo logins : nadia@demo.campusbridge.local, hr.lumen@demo.campusbridge.local, ...")
        print("                (password: DEMO_PASSWORD in .env)")
    print("  Stop with   : python run.py --stop")

    if args.logs:
        try:
            docker("compose", "logs", "-f")
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
