"""線索牌插畫共用：數字縮寫、輸出位置"""
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","src","clues","art")
def num(v):
    s=("%.1f"%v).rstrip("0").rstrip("."); s="0" if s in("-0","") else s
    return s.replace("0.",".",1) if s.startswith("0.") else s.replace("-0.","-.",1) if s.startswith("-0.") else s
def save(name,svg): open(os.path.join(OUT,name+".svg"),"w",encoding="utf-8").write(svg); print(name,len(svg))
