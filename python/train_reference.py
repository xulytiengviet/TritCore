"""Deterministic perceptron reference for an encoded-word classification task.
Not a generative LLM, not a BitNet checkpoint, no private dataset included."""
import argparse
import hashlib
import json
import pathlib
import random
from tritcore import features,quantize,row_values,pack_rows,MODES

def fit(data,epochs=20,seed=20261211):
    if data.get("format")!="TC-LLS-DATA-1": raise ValueError("dataset format")
    records=data["records"]
    labels=sorted({r["label"] for r in records if r["split"]=="train"})
    if len(labels)<2: raise ValueError("two train labels required")
    if not records or any(r["split"] not in ("train","test") or r["label"] not in labels for r in records): raise ValueError("split/label")
    seen=set(); train=[];test=[]
    for r in records:
        key=(tuple(r["p"]),r["n"],r["r"])
        if key in seen: raise ValueError("duplicate encoded feature across dataset")
        seen.add(key)
        pair=(features(r["p"],r["n"],r["r"])+[1],labels.index(r["label"]))
        (train if r["split"]=="train" else test).append(pair)
    if not train or not test: raise ValueError("train and test required")
    w=[[0.0]*len(train[0][0]) for _ in labels]
    rng=random.Random(seed)
    def predict(weights,x):
        return max(range(len(weights)),key=lambda i:sum(a*b for a,b in zip(weights[i],x)))
    for _ in range(epochs):
        rng.shuffle(train)
        for x,t in train:
            y=predict(w,x)
            if y!=t:
                for k,v in enumerate(x): w[t][k]+=v;w[y][k]-=v
    report={}
    models={}
    for mode in MODES:
        rows=[quantize(r,mode) for r in w]
        q=[row_values(r) for r in rows]
        report[mode]={"test_accuracy":sum(predict(q,x)==t for x,t in test)/len(test),"payload_bytes":sum(len(r[3]) for r in rows)}
        models[mode]=pack_rows(rows)
    return labels,report,models

def main():
    p=argparse.ArgumentParser();p.add_argument("data");p.add_argument("output");p.add_argument("--epochs",type=int,default=20);p.add_argument("--seed",type=int,default=20261211);a=p.parse_args()
    if not 1<=a.epochs<=10000: raise ValueError("epochs")
    raw=pathlib.Path(a.data).read_bytes();data=json.loads(raw)
    labels,report,models=fit(data,a.epochs,a.seed)
    out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=True)
    for mode,payload in models.items(): (out/(mode+".tcw")).write_bytes(payload)
    (out/"report.json").write_text(json.dumps({"task":"word-classification reference","seed":a.seed,"epochs":a.epochs,"labels":labels,"input_sha256":hashlib.sha256(raw).hexdigest(),"profile":data.get("profile"),"metrics":report},indent=2),encoding="utf8")
if __name__=="__main__":main()
