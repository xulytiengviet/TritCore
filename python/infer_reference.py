"""Evaluate a TCW1 research classifier on a prepared, held-out dataset."""
import argparse,json,pathlib
from tritcore import features,unpack_rows,row_values,Native
def main():
    p=argparse.ArgumentParser();p.add_argument("data");p.add_argument("model");p.add_argument("report");p.add_argument("--native");a=p.parse_args()
    data=json.loads(pathlib.Path(a.data).read_text(encoding="utf8"))
    report=json.loads(pathlib.Path(a.report).read_text(encoding="utf8"))
    if data.get("format")!="TC-LLS-DATA-1" or not data.get("profile") or data["profile"]!=report.get("profile"): raise ValueError("dataset/model profile")
    rows=unpack_rows(pathlib.Path(a.model).read_bytes());labels=report["labels"]
    if len(rows)!=len(labels) or any(r[1]!=84 for r in rows): raise ValueError("model shape")
    n=Native(a.native) if a.native else None;w=[row_values(r) for r in rows];correct=total=0
    for r in data["records"]:
        if r["split"]!="test": continue
        x=features(r["p"],r["n"],r["r"])
        scores=[n.project(q,r["p"],r["n"],r["r"]) for q in rows] if n else [sum(a*b for a,b in zip(q,x)) for q in w]
        correct+=labels[max(range(len(scores)),key=scores.__getitem__)]==r["label"];total+=1
    if not total: raise ValueError("empty test")
    print(json.dumps({"backend":"native" if n else "python","n":total,"accuracy":correct/total}))
if __name__=="__main__":main()
