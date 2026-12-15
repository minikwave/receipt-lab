# Receipt Lab

영수증에서 금액이 빠졌다면 어느 시점에 업무를 계속해도 될까요? [예시 열기](https://receipt-lab-production.up.railway.app/#case=bound-fallback)

- 영수증 자체에서 금액을 확인하는 정책은 중단합니다.
- 영수증이 있고 독립 결제 기록의 거래와 통화가 맞으면, 두 번째 정책은 빠진 금액을 보완할 수 있습니다.
- 충돌하는 금액을 다른 자료로 덮어쓰지 않습니다. 정상 재시도와 다른 주문에서의 재사용을 구분합니다.

Node.js 22.14 또는 24.22에서 `node check.mjs`로 합성 사례를 검사합니다. 이 시험은 추론 작업자를 대체합니다. 실제 모델을 실행하는 절차는 [설치 안내](README.md)에 있습니다. AI는 검토 순서를 제안하며 승인 권한이 없습니다. 실제 거래나 고객 자료를 입력하지 마세요.

## 두 공개 저장소를 함께 검사하기

신뢰할 수 있는 [Verification Core 사본](https://github.com/minikwave/verification-core/tree/321efbe4efc9e1aec346ef8bd6315804514f7ce4)을 옆 폴더에 두고 `node verify-with-core.mjs --trusted-core ../verification-core`를 실행합니다. 지정한 경로의 코드를 실행하므로 검토한 폴더만 사용하세요. 정상 판정 104개와 변경된 판정 104개의 거부 여부를 대조합니다.
