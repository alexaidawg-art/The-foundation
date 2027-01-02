"""Replay the supplied outputs and independent audit in an isolated temporary copy."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
FILES = ("exp1_results.json", "exp2_results.json", "exp3_results.json", "summary.json",
         "independent_audit.json")

def canonical_result(path):
    value = json.loads(path.read_text(encoding="utf-8"))
    if path.name == "summary.json":
        # These are explicitly environment/timing metadata, not experimental results.
        value.pop("python_version")
        value.pop("elapsed_seconds")
    return value

def main():
    with tempfile.TemporaryDirectory() as tmp:
        dest = Path(tmp) / "suite"
        shutil.copytree(ROOT, dest, ignore=shutil.ignore_patterns("__pycache__", ".pytest_cache"))
        for args in (["-m","unittest","discover","-s","tests","-v"], ["run_all.py"], ["audit_replay.py"]):
            subprocess.run([sys.executable, *args], cwd=dest, check=True,
                           stdout=subprocess.DEVNULL)
        for name in FILES:
            if canonical_result(ROOT/"results"/name) != canonical_result(dest/"results"/name):
                raise AssertionError(f"Replay differs from archived values: {name}")
            print(f"PASS: {name}")
if __name__ == "__main__":
    main()
