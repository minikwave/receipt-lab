"""Test the feature boundary and prove that the 48 training records are separate."""
from train import examples
from observations import observations
from rank import public_cases, TOPICS
from collections import Counter
import json

def canonical(v):
    return json.dumps(v,sort_keys=True,separators=(",",":"))

def verify():
    train=list(examples())
    assert len(train)==48
    assert Counter(y for y,_ in train)=={k:6 for k in TOPICS}
    assert len({canonical(x) for _,x in train})==48
    tests=[case["input"] for case in json.loads(public_cases())]
    assert not {canonical(x) for _,x in train}.intersection(map(canonical,tests))
    assert not {observations(x) for _,x in train}.intersection(map(observations,tests))
    for raw in tests:
        assert observations(raw)==observations({**raw,"id":"not-a-hint","expected":{"fake":True},"failedChecks":["currency"]})
    assert observations({"expectedAmountMinor":"0","receipt":{"amountMinor":"0"}})!=observations({"expectedAmountMinor":"0","receipt":{}})
    print("DISJOINT_PASS 48 separate training records, no matching raw records or identical prompt summaries across the 52 public cases")
if __name__=="__main__":
    verify()
