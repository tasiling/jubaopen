"""古堡庸醫美術切圖的路徑：QK_PACK＝定案美術包資料夾（裡面有 01_電腦、02_手機…），QK_WORK＝暫存資料夾。由 run.py 設定"""
import os, pathlib
PACK = os.path.join(os.environ.get("QK_PACK", "pack"), "")
WORK = os.path.join(os.environ.get("QK_WORK", "/tmp/quacks_art"), "")
REPO = str(pathlib.Path(__file__).resolve().parents[2]) + "/"
