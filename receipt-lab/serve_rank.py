"""One-at-a-time topic inference for the two browser agents."""
import json, sys, time
from pathlib import Path
from rank import Ranker, public_cases

def run():
    rows=json.loads(public_cases())
    inputs={case["id"]:case["input"] for case in rows}
    runner=Ranker(Path(sys.argv[1]),"probe")
    for line in sys.stdin:
        if len(line)>256:
            break
        data=json.loads(line)
        if set(data)!={"seq","id","reverse"} or data["id"] not in inputs or type(data["seq"]) is not int or type(data["reverse"]) is not bool:
            break
        start=time.perf_counter()
        topic,tokens=runner.rank(inputs[data["id"]],data["reverse"])
        report={"topic":topic,"tokens":tokens,"ms":round((time.perf_counter()-start)*1000)}
        print(json.dumps({**data,**report}),flush=True)
if __name__=="__main__":
    run()
