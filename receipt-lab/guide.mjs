// Presentation only. The rule engine is the sole source of policy decisions.
import {grounded} from "./advice.mjs";

const reasons = {
  receipt: ["Get the original receipt. A payment alone cannot replace it.", "영수증 원본을 받으세요. 결제 기록만으로는 부족합니다."],
  transactionId: ["Verify the exact transaction ID on the order and each record, including case.", "주문과 각 증빙의 거래 ID를 대소문자까지 대조하세요."],
  currency: ["Obtain a USD record for this transaction. A conversion cannot fix the mismatch.", "거래의 USD 원본을 받으세요. 임의 환산으로 통화 차이를 해소할 수 없습니다."],
  evidenceId: ["Check that each record has its own evidence ID.", "증빙마다 서로 다른 식별자가 있는지 확인하세요."],
  useContext: ["Check the operation ID, clock and allowed age.", "작업 ID, 검사 시각과 허용 기간을 확인하세요."],
  issuedAtMs: ["Request a record with a valid issue time.", "유효한 발급 시각이 기재된 증빙을 받으세요."],
  staleEvidence: ["The allowed age has passed. Request fresh evidence.", "증빙 유효기간이 지났습니다. 새 증빙을 요청하세요."],
  futureEvidence: ["The issue time is later than this check. Verify the clock.", "발급 시각이 검사 시각보다 늦습니다. 시계를 확인하세요."],
  duplicateEvidence: ["Another operation already claimed this evidence. Check its saved result.", "다른 작업에서 이미 쓴 증빙입니다. 기존 작업의 결과를 확인하세요."],
  retryConflict: ["This operation ID was used with different inputs. Compare the original request.", "같은 작업 ID의 내용이 달라졌습니다. 최초 요청과 대조하세요."],
};
export const receiptAmount = record => record?.amountMinor ?? record?.capturedAmountMinor;

// Only the currencies in the public fixture are formatted. Never coerce
// large minor-unit strings to a floating-point number or infer a currency.
export function displayAmount(value, currency) {
  if (value == null) return null;
  if (currency === "JPY") return value;
  if (currency !== "USD" && currency !== "EUR") return null;
  const digits = value.padStart(3,"0");
  return digits.slice(0,-2) + "." + digits.slice(-2);
}

export function guide(input, decisions, lang) {
  grounded(decisions);
  const ko = lang === "ko";
  const text = (english, korean) => ko ? korean : english;
  const attempts = input.attempts ?? [{capture:input}];
  if (decisions.some(policy => policy.length !== attempts.length)) throw Error("Attempt mismatch");

  return decisions.map((policy, index) => policy.map((decision, n) => {
    const {capture, operationId} = attempts[n];
    const {receipt, payment, expectedAmountMinor} = capture;
    const price = receiptAmount(receipt);
    const notes = [];
    const retry = decision.use === "retry";
    const title = !decision.mayContinue ? text("Stop","중단") :
      retry ? text("Retrieve result","기존 결과 조회") : text("Checks passed","검사 통과");
    if (decision.mayContinue) {
      if (retry) {
        notes.push(text("Same operation and evidence. Retrieve the prior result without charging again.",
          "같은 작업과 증빙의 재시도입니다. 재결제 없이 이전 결과를 조회하세요."));
      } else if (index === 1 && price == null && payment?.amountMinor === expectedAmountMinor) {
        notes.push(text("The payment supplies the missing receipt amount. The other required checks passed.",
          "영수증의 빈 금액을 결제 기록으로 보완했습니다. 나머지 필수 검사도 통과했습니다."));
      } else {
        notes.push(text("The receipt amount matches the expected price. All checks in this example passed.",
          "영수증과 예상 금액이 일치하며 이 사례의 필수 검사를 통과했습니다."));
      }
    } else {
      for (const check of decision.failedChecks) {
        if (check !== "amount") {
          notes.push(reasons[check][Number(ko)]);
        } else if (price != null) {
          notes.push(text("The receipt amount conflicts with the expected price. Request a corrected receipt.",
            "영수증과 예상 금액이 다릅니다. 금액을 바로잡은 영수증을 요청하세요."));
        } else if (index === 0) {
          notes.push(text("Request a receipt showing the amount. This policy cannot use a separate payment for it.",
            "금액이 적힌 영수증을 요청하세요. 이 정책은 별도 결제 기록으로 금액을 채울 수 없습니다."));
        } else {
          notes.push(text("No matching amount was found. Verify the payment amount or obtain a complete receipt.",
            "예상 금액과 일치하는 값이 없습니다. 결제액을 대조하거나 금액이 포함된 영수증을 받으세요."));
        }
      }
    }
    return {title, notes, operationId, codes:decision.failedChecks.join(", ") || decision.use || ""};
  }));
}

export const topicsKo = {
  amount:"영수증·결제액은 예상 금액과 일치하나요?",
  transaction:"거래 ID가 일치하나요?",
  currency:"통화가 일치하나요?",
  receipt:"영수증 원본이 있나요?",
  reuse:"정상 재시도인가요, 중복 사용인가요?",
  time:"발급 시각과 허용 기간이 유효한가요?",
  identity:"증빙마다 고유 식별자가 있나요?",
  matched:"필수 항목이 모두 일치하나요?"
};

export const shortcutKo = {
  "bound-fallback":"금액 누락",
  "fallback-wrong-transaction":"거래 ID 불일치",
  "fallback-wrong-currency":"통화 불일치",
  "fresh-and-normal-retry":"재시도",
  "another-operation":"중복 사용",
  "expired-first-presentation":"유효기간 경과"
};
