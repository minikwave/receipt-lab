"""Fit a small ridge classifier to synthetic examples on a frozen CPU model.
Only the examples constructed here are used. No labels, rankings or public fixture files are read.
"""
from pathlib import Path
from copy import deepcopy
import numpy as np
import sys
from rank import Ranker, TOPICS, BASE

def examples(offset=0, count=6):
    for j in range(count):
        i=j+offset
        cost=str(761+17*i)
        tx="ref-"+str(761+31*i)
        doc={"amountMinor":cost,"transactionId":tx,"currency":"USD"}
        cap={"expectedAmountMinor":cost,"expectedTransactionId":tx,"receipt":doc}
        yield "matched",deepcopy(cap)
        yield "receipt",{"expectedAmountMinor":cost,"payment":deepcopy(doc),"expectedTransactionId":tx}
        for key,label,wrong in [("currency","currency","CAD" if i%2 else "JPY"),("transactionId","transaction","wire-"+str(i)),("amountMinor","amount",str(1000+i))]:
            change=deepcopy(cap)
            target="payment" if j%2 else "receipt"
            change[target]=deepcopy(doc)
            if j%3: change[target][key]=wrong
            else: change[target].pop(key)
            yield label,change
        window=490+i
        stamp=32000+47*i
        now=stamp+153
        base={"operationId":"job-"+str(i),"nowMs":now,"maxAgeMs":window,"capture":deepcopy(cap)}
        base["capture"]["receipt"].update(issuedAtMs=stamp,evidenceId="doc-"+str(i))
        invalid=deepcopy(base)
        if j%2: invalid["capture"]["payment"]=deepcopy(base["capture"]["receipt"])
        else: invalid["capture"]["receipt"].pop("evidenceId")
        yield "identity",{"attempts":[invalid]}
        late=deepcopy(base)
        if j%3==0: late["capture"]["receipt"].pop("issuedAtMs")
        elif j%3==1: late["nowMs"]=stamp+window+11
        else: late["nowMs"]=stamp-18
        yield "time",{"attempts":[late] if j%2 else [late,base]}
        again=deepcopy(base)
        if j%2: again["operationId"]+="b"
        yield "reuse",{"attempts":[base,again] if j%3 else [base,again,base]}

def fit(model, destination):
    features,targets=[],[]
    for label,raw in examples():
        for reverse in (False,True):
            v,_=model.features(raw,reverse)
            features.append(v)
            targets.append(list(TOPICS).index(label))
    X=np.asarray(features,dtype=np.float64)
    center=X.mean(axis=0)
    X-=center
    Y=np.eye(len(TOPICS))[targets]-1/len(TOPICS)
    # Select model coordinates with the largest between-class signal.
    energy=((Y.T@X)**2).sum(axis=0)
    idx=np.argsort(energy)[-2048:]
    X=X[:,idx]
    gram=X@X.T
    ridge=np.trace(gram)/len(X)*0.04
    W=X.T@np.linalg.solve(gram+np.eye(len(X))*ridge,Y)
    np.savez_compressed(destination,labels=list(TOPICS),indices=idx.astype(np.int32),
                        center=center[idx].astype(np.float32),weights=W.astype(np.float32))
    print("TRAIN",len(X)//2,"synthetic examples, 2 orders, 8 classes",flush=True)

if __name__=="__main__":
    destination=Path(sys.argv[2])
    if destination.exists() or destination.suffix!=".npz": raise ValueError("Use a new .npz output path")
    fit(Ranker(Path(sys.argv[1])),destination)
