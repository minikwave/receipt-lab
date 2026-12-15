"""Local, synthetic-only review topic ranking. Does not approve, reject or retry."""
from pathlib import Path
import argparse, json, time, hashlib
from observations import observations
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
from fetch_model import FILES, verify

BASE=Path(__file__).resolve().parent
TOPICS={
 "amount":"Do the receipt and payment amounts agree with the expected price?",
 "receipt":"Is the receipt itself present?",
 "transaction":"Does the transaction ID match?",
 "currency":"Is the currency correct?",
 "reuse":"Is this a retry or a duplicate use of the same evidence?",
 "time":"Was the evidence issued at a valid time?",
 "identity":"Are the evidence identifiers present and distinct?",
 "matched":"Do all required fields match?"
}
WORDS=dict(zip(TOPICS,"amount receipt transaction currency duplicate time identity match".split(),strict=True))

class Ranker:
    def __init__(self,folder,mode='probe'):
        self.mode=mode
        for name,(length,digest) in FILES.items():
            if not verify(folder/Path(name).name,length,digest):
                raise RuntimeError("Invalid model file")
        self.tok=Tokenizer.from_file(str(folder/"tokenizer.json"))
        opt=ort.SessionOptions()
        opt.intra_op_num_threads=2
        opt.inter_op_num_threads=1
        opt.enable_cpu_mem_arena=False
        opt.enable_mem_pattern=False
        opt.log_severity_level=3
        self.session=ort.InferenceSession(str(folder/"model_int8.onnx"),sess_options=opt,providers=["CPUExecutionProvider"])
        self.empty={p.name:np.zeros((1,3,0,64),dtype=np.float32) for p in self.session.get_inputs() if p.name.startswith("past_key_values.")}

        self.head=None

    def features(self,raw,reverse):
        order=list(TOPICS)
        if reverse: order.reverse()
        keywords=", ".join(WORDS[name] for name in order)
        prompt=("<|im_start|>system\nChoose a review topic for the auditor.<|im_end|>\n"
                "<|im_start|>user\nTopics: "+keywords+"\nRecord: "+observations(raw)+"<|im_end|>\n<|im_start|>assistant\nCheck")
        ids=np.array([self.tok.encode(prompt,add_special_tokens=False).ids],dtype=np.int64)
        if ids.shape[1]>1024:raise RuntimeError("Fixture exceeds token budget")
        feed=dict(self.empty,input_ids=ids,attention_mask=np.ones_like(ids),position_ids=np.arange(ids.shape[1],dtype=np.int64)[None,:])
        logits=self.session.run(["logits"],feed)[0][0,-1,:].copy()
        if not np.isfinite(logits).all(): raise RuntimeError("Nonfinite logits")
        return logits,ids.shape[1]

    def rank(self,raw,reverse):
        if self.head is None:
            with np.load(BASE/"topics.npz",allow_pickle=False) as file:
                if file["labels"].tolist()!=list(TOPICS): raise ValueError("Incompatible topic order")
                self.head=tuple(file[k] for k in ("indices","center","weights"))
        vector,n=self.features(raw,reverse)
        indices,center,weights=self.head
        scores=(vector[indices]-center) @ weights
        if scores.shape!=(8,) or not np.isfinite(scores).all(): raise ValueError("Invalid scores")
        return list(TOPICS)[int(scores.argmax())],n

    def inspect(self,raw):
        before=time.perf_counter()
        f,n=self.rank(raw,False)
        r,m=self.rank(raw,True)
        return {"forward":f,"reverse":r,"tokens":[n,m],"elapsedMs":round(1000*(time.perf_counter()-before))}

def public_cases():
    data=(BASE/"model-cases.json").read_bytes()
    if hashlib.sha256(data).hexdigest()!="56b565335bd6b47c44405b406e135f3452fd2a18e996a60fcc5b367046a7f049":
        raise RuntimeError("Synthetic input does not match this release")
    return data

def main():
    a=argparse.ArgumentParser()
    a.add_argument("--model",required=True,type=Path)
    a.add_argument("--results",type=Path,required=True)
    a.add_argument("--limit",type=int,default=52)
    a.add_argument("--mode",choices=["probe"],default="probe")
    args=a.parse_args()
    data=public_cases()
    cases=json.loads(data)
    if len(cases)!=52 or not 1<=args.limit<=52:raise ValueError("Expected a published fixture set")
    model=Ranker(args.model,args.mode)
    out={"model":"SmolLM2-135M-Instruct int8","inputsSha256":hashlib.sha256(data).hexdigest(),"runtime":ort.__version__,"rows":[]}
    out["mode"]=args.mode
    for item in cases[:args.limit]:
        # No id, expected decisions or user-supplied question enters the model.
        result=model.inspect(item["input"])
        out["rows"].append(dict(id=item["id"],**result))
        if len(out["rows"])%10==0 or len(out["rows"])==1:
            print("Cases",len(out["rows"]),"last ms",result["elapsedMs"],flush=True)
    args.results.write_bytes((json.dumps(out,indent=2)+"\n").encode("utf8"))
    print("LOCAL_MODEL_PASS",len(out["rows"]),"cases",2*len(out["rows"]),"rankings",sum(x["elapsedMs"] for x in out["rows"]),"ms")
if __name__=="__main__":
    main()
