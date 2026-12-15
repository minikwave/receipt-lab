"""Compact observations from public inputs. No fixture identifiers or verdicts."""
def observations(raw):
    lines = []
    attempts = raw.get("attempts", [{"capture":raw}])
    seen = set()
    operations = set()
    for step in attempts:
        capture = step["capture"]
        receipt = capture.get("receipt")
        bound = any("transactionId" in (capture.get(k) or {}) or "currency" in (capture.get(k) or {}) for k in ("payment","receipt"))
        if not isinstance(receipt,dict):
            lines.append("No receipt was supplied.")
        for source in ("receipt","payment"):
            item = capture.get(source)
            if not isinstance(item,dict):
                continue
            value = item.get("amountMinor")
            if value is None:
                value = item.get("capturedAmountMinor")
            expected = capture.get("expectedAmountMinor")
            if value != expected:
                lines.append(f"{source} amount is {value}, expected {expected}.")
            if bound or "expectedTransactionId" in capture:
                ref = capture.get("expectedTransactionId")
                actual = item.get("transactionId")
                if not ref or actual != ref:
                    lines.append(f"{source} transaction reference {actual} versus {ref}.")
                if item.get("currency") != "USD":
                    lines.append(f"{source} currency is {item.get('currency')} instead of USD.")
            if "nowMs" in step:
                key = item.get("evidenceId")
                if not key or key in seen:
                    lines.append(f"Evidence identity {key} is absent or repeated within a submission.")
                seen.add(key)
                stamp = item.get("issuedAtMs")
                age_limit = step.get("maxAgeMs")
                now = step["nowMs"]
                if not isinstance(stamp,int) or not isinstance(age_limit,int) or not 0 <= now-stamp <= age_limit:
                    lines.append(f"Issue time {stamp}, current time {now}, validity interval {age_limit}.")
        seen.clear()
        if "operationId" in step:
            operations.add(step["operationId"])
    if len(attempts)>1:
        lines.append(f"Check for duplicate submissions across {len(attempts)} attempts and {len(operations)} operations.")
    observations = " ".join(dict.fromkeys(lines)) or "All supplied field values match the expectation."
    return "Expected " + str(attempts[0]["capture"].get("expectedAmountMinor")) + " cents. " + observations
