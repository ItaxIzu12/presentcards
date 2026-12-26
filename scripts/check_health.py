"""Check a running Sealday installation and report problems. Changes nothing.

    sudo python3 scripts/check_health.py

Runs every five minutes from a systemd timer (see install-monitor.sh). Exit
code 1 means there is a problem. The output holds states and counts only, no
names, texts, addresses or keys.

Settings in /etc/sealday-monitor/config:
  PROJECT_DIR     folder with compose.yaml
  CHECK_PRIVATE   1: services may only listen on 127.0.0.1 (Tailscale setup)
  LOGIN_PUBLIC    1: the sign-in page is meant to be public through Funnel
  ALERT_COMMAND   optional shell command that gets a message on standard input
                  when a problem lasts for two checks, and when it is over
"""
import json
import os
import shlex
import shutil
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
WORKER_LIMIT = 300         # seconds, SENDER_LIMIT in api/cards/reminders.py
BACKUP_LIMIT = 36 * 3600   # nightly, plus room for a server that was off
RESTORE_LIMIT = 40 * 86400  # monthly
DISK_LIMIT = 85            # percent


def settings(path):
    """KEY=value lines, as the shell scripts read them."""
    values = {}
    if os.access(path, os.R_OK):
        for line in Path(path).read_text().splitlines():
            key, sep, value = line.partition("=")
            if sep and not key.lstrip().startswith("#"):
                values[key.strip()] = " ".join(shlex.split(value))
    return values


# Each check takes plain data and returns {code: message}. The code identifies
# a problem from one run to the next, the message may contain changing numbers.

def check_services(expected, containers):
    problems = {}
    found = {c["Service"]: c for c in containers}
    for name in sorted(set(expected) - {"migrate"}):
        c = found.get(name)
        if not c or c.get("State") != "running":
            problems["service-" + name] = f"Dienst {name} läuft nicht."
        elif c.get("Health") == "unhealthy":
            problems["service-" + name] = f"Dienst {name} läuft, antwortet aber nicht richtig (unhealthy)."
    migrate = found.get("migrate")
    if migrate and migrate.get("State") == "exited" and migrate.get("ExitCode"):
        problems["migrate"] = "Die letzte Datenbankmigration ist fehlgeschlagen."
    return problems


def check_ports(containers):
    problems = {}
    for c in containers:
        for port in c.get("Publishers") or []:
            if c["Service"] == "edge" and port.get("PublishedPort") in (80, 443):
                continue  # Meant to be public: only the cards, see check_private_config.py.
            if port.get("PublishedPort") and port.get("URL") not in ("127.0.0.1", "::1"):
                problems["port-" + c["Service"]] = (
                    f"Dienst {c['Service']} ist auf Port {port['PublishedPort']} im Netzwerk erreichbar, "
                    "nicht nur lokal. Fehlt compose.override.yaml?")
    return problems


def check_report(report):
    if report is None:
        return {"report": "Der Statusbericht ist nicht abrufbar (API oder Datenbank gestört)."}
    problems = {}
    age = report["workerAge"]
    if age is None or age > WORKER_LIMIT:
        since = "noch nie" if age is None else f"seit {age // 60} Minuten nicht"
        problems["worker"] = f"Der Push-Worker hat sich {since} gemeldet. Es gehen keine Erinnerungen raus."
    if report["overdue"]:
        problems["overdue"] = f"Überfällige Erinnerungen: {report['overdue']}."
    if report["failed"] or report["expired"]:
        problems["failed"] = ("In den letzten 24 Stunden nicht verschickt: "
                              f"{report['failed']} fehlgeschlagen, {report['expired']} abgelaufen.")
    return problems


def check_funnel(config):
    """The management port may only be public on 443, and only if that is intended."""
    problems = {}
    configs = [config, *(config.get("Foreground") or {}).values()]
    for c in configs:
        for listener, public in (c.get("AllowFunnel") or {}).items():
            port = listener.rsplit(":", 1)[-1]
            if not public or port == "443":
                continue  # 443 is judged by check_tailscale_split.py or check_tailscale_login.py.
            handlers = ((c.get("Web") or {}).get(listener) or {}).get("Handlers") or {}
            targets = [h.get("Proxy") or "" for h in handlers.values()]
            targets.append(((c.get("TCP") or {}).get(port) or {}).get("TCPForward") or "")
            if any(t.rstrip("/").endswith(":8080") for t in targets):
                problems["funnel-" + port] = f"Die Verwaltung ist über Port {port} öffentlich erreichbar."
    return problems


def check_backup(now, last_success, last_restore, copy_dir):
    """Times in seconds since 1970, or None. Returns (problems, hints)."""
    problems, hints = {}, []
    if last_success is None:
        problems["backup"] = "Es gibt keine erfolgreiche Sicherung."
    elif now - last_success > BACKUP_LIMIT:
        problems["backup"] = f"Die letzte Sicherung ist {int((now - last_success) // 3600)} Stunden alt."
    if last_restore is None:
        hints.append("Noch keine Probe-Wiederherstellung vermerkt.")
    elif now - last_restore > RESTORE_LIMIT:
        problems["restore-test"] = f"Die letzte Probe-Wiederherstellung ist {int((now - last_restore) // 86400)} Tage her."
    if not copy_dir:
        hints.append("Kein zweiter Speicherort: Sicherungen und Daten liegen auf derselben SSD.")
    return problems, hints


def check_disk(percent):
    return {"disk": f"Die Festplatte ist zu {percent} % voll."} if percent >= DISK_LIMIT else {}


def transition(state, problems):
    """Which problems to announce. Returns (new state, started, ended).

    A problem counts once it shows in two checks in a row, so an update or a
    restart stays quiet. It is announced once, and once more when it is over.
    """
    announced = set(state.get("announced", []))
    started = sorted(set(problems) & set(state.get("seen", [])) - announced)
    ended = sorted(announced - set(problems))
    return ({"seen": sorted(problems), "announced": sorted((announced | set(started)) - set(ended))},
            started, ended)


def run(args, **kwargs):
    return subprocess.run(args, capture_output=True, text=True, timeout=60, **kwargs)


def parse_containers(text):
    """docker compose ps prints one object per line, older versions one list."""
    text = text.strip()
    if text.startswith("["):
        return json.loads(text)
    return [json.loads(line) for line in text.splitlines() if line]


def read_time(path):
    try:
        text = Path(path).read_text().strip()
        return datetime.strptime(text, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc).timestamp()
    except (OSError, ValueError):
        return None


def fetch_report(project):
    # Any container with the app's code will do, the numbers come from the database.
    for service in ("api", "worker"):
        try:
            result = run(["docker", "compose", "exec", "-T", service, "python", "healthcheck.py", "report"], cwd=project)
            if result.returncode == 0:
                return json.loads(result.stdout)
        except (subprocess.TimeoutExpired, ValueError):
            pass
    return None


def tailscale(project, expected, login_public):
    status, serve = run(["tailscale", "status", "--json"]), run(["tailscale", "serve", "status", "--json"])
    if status.returncode or serve.returncode or json.loads(status.stdout).get("BackendState") != "Running":
        return {"tailscale": "Tailscale ist nicht verbunden. Sealday ist von außen nicht erreichbar."}
    config = json.loads(serve.stdout or "{}") or {}
    problems = check_funnel(config)
    host = json.loads(status.stdout)["Self"]["DNSName"].rstrip(".")
    script = "check_tailscale_login.py" if login_public else "check_tailscale_split.py"
    args = [sys.executable, str(SCRIPTS / script), host]
    if login_public or "public-web" in expected:
        args.append("--enabled")
    result = run(args, input=json.dumps(config))
    if result.returncode:
        problems["tailscale-config"] = "Tailscale-Freigaben: " + result.stderr.strip()
    return problems


def collect(config):
    project = config.get("PROJECT_DIR") or str(SCRIPTS.parent)
    private = config.get("CHECK_PRIVATE") == "1"
    problems, hints = {}, []

    services = run(["docker", "compose", "config", "--services"], cwd=project)
    ps = run(["docker", "compose", "ps", "--all", "--format", "json"], cwd=project)
    if services.returncode or ps.returncode:
        problems["docker"] = "Docker oder die Compose-Konfiguration antwortet nicht."
    else:
        expected, containers = services.stdout.split(), parse_containers(ps.stdout)
        problems.update(check_services(expected, containers))
        problems.update(check_report(fetch_report(project)))
        if private:
            problems.update(check_ports(containers))
            # Named profiles replace those in .env.
            profiles = ["--profile", "public-cards"] + (["--profile", "own-domain"] if "edge" in expected else [])
            full = run(["docker", "compose", *profiles, "config", "--format", "json"], cwd=project)
            checked = run([sys.executable, str(SCRIPTS / "check_private_config.py")], input=full.stdout)
            if checked.returncode:
                reason = (checked.stderr.strip().splitlines() or ["unbekannt"])[-1]
                problems["config"] = "Compose-Konfiguration: " + reason
            if shutil.which("tailscale"):
                problems.update(tailscale(project, expected, config.get("LOGIN_PUBLIC") == "1"))

    backup = settings(os.environ.get("SEALDAY_BACKUP_CONFIG", "/etc/sealday-backup/config"))
    folder = Path(backup.get("BACKUP_DIR") or "/var/backups/sealday")
    found, hints = check_backup(time.time(), read_time(folder / "last-success"),
                                read_time(folder / "last-restore-test"), backup.get("COPY_DIR"))
    problems.update(found)
    usage = shutil.disk_usage("/")
    problems.update(check_disk(round(100 * (usage.total - usage.free) / usage.total)))
    return problems, hints


def main():
    config = settings(os.environ.get("SEALDAY_MONITOR_CONFIG", "/etc/sealday-monitor/config"))
    try:
        problems, hints = collect(config)
    except Exception as e:
        # A check that breaks must show up as a problem, never as silence.
        problems, hints = {"monitor": f"Die Überwachung selbst ist gestört ({type(e).__name__})."}, []
    for message in problems.values():
        print("PROBLEM: " + message)
    for message in hints:
        print("Hinweis: " + message)
    if not problems:
        print("Alles in Ordnung.")

    state_dir = os.environ.get("STATE_DIRECTORY")  # set by systemd; manual runs announce nothing
    if state_dir:
        path = Path(state_dir) / "state.json"
        try:
            state = json.loads(path.read_text())
        except (OSError, ValueError):
            state = {}
        state, started, ended = transition(state, problems)
        command = config.get("ALERT_COMMAND")
        if command and (started or ended):
            lines = ["Sealday: " + problems[code] for code in started]
            lines += [f"Sealday: wieder in Ordnung ({code})." for code in ended]
            if subprocess.run(["sh", "-c", command], input="\n".join(lines) + "\n", text=True, timeout=60).returncode:
                print("PROBLEM: ALERT_COMMAND ist fehlgeschlagen, neuer Versuch bei der nächsten Prüfung.")
                return 1  # State not saved: announced again next time.
        path.write_text(json.dumps(state))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
