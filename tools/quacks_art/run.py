"""古堡庸醫：從定案美術包重新切出網頁用的圖、鍋面資料。
用法：python3 tools/quacks_art/run.py 美術包資料夾（裡面有 01_電腦、02_手機、03_標題、04_美術素材、05_鍋面元件）
會覆蓋 src/quacks/img/ 裡切出來的圖和 src/quacks/data.js。美術包 src/quacks/img/ 裡附的補圖會直接複製過去；export.py 的 keep_old 列出的檔案不會動，
之後用生圖換掉、又不在美術包裡的圖，記得把檔名加進 keep_old，不然重跑會被刪掉。
需要：pip install opencv-python numpy pillow"""
import os, sys, runpy, tempfile
here = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) < 2 or not os.path.isdir(os.path.join(sys.argv[1], "05_鍋面元件")): sys.exit(__doc__)
os.environ["QK_PACK"] = os.path.abspath(sys.argv[1]); os.environ["QK_WORK"] = tempfile.mkdtemp(prefix="quacks_art_")
os.makedirs(os.path.join(os.environ["QK_WORK"], "m"), exist_ok=True)
sys.path.insert(0, here)
for step in ("pot", "slice", "export", "gen_data"):
    print("──", step); runpy.run_path(os.path.join(here, step + ".py"), run_name="__main__")
