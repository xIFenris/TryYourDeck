"""Install the optional CPU backend outside versioned files."""
from pathlib import Path
import os
import subprocess
import venv

root = Path(__file__).resolve().parents[1]
env = root / "local-data" / "vision"
venv.create(env, with_pip=True)
python = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
revision = "5b562f4ec62fed6938891c4f2209426ff5a07c0a"
subprocess.run([str(python), "-m", "pip", "install", "onnxruntime",
                f"collectorvision[hf] @ git+https://github.com/HanClinto/CollectorVision.git@{revision}"], check=True)
subprocess.run([str(python), "-I", str(root / "scripts" / "vision-worker.py"), "--prepare"], check=True)
