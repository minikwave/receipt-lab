# Receipt Lab

영수증에서 금액이 빠졌다면 어느 시점에 업무를 계속해도 될까요? [예시 열기](https://receipt-lab-production.up.railway.app/#case=bound-fallback)

- 영수증 자체에서 금액을 확인하는 정책은 중단합니다.
- 영수증이 있고 독립 결제 기록의 거래와 통화가 맞으면, 두 번째 정책은 빠진 금액을 보완할 수 있습니다.
- 충돌하는 금액을 다른 자료로 덮어쓰지 않습니다. 정상 재시도와 다른 주문에서의 재사용을 구분합니다.

## 모델 없이 시작하기

저장소 최상위에서 다음 명령으로 로컬 서버를 실행하고 [브라우저에서 열기](http://127.0.0.1:41765/)를 선택하세요. 주소는 숫자 그대로 사용합니다. 언어 버튼으로 한국어와 영어를 전환할 수 있습니다.

```sh
node receipt-lab/server.mjs
```

- 모델 파일이 없으면 브라우저에서 규칙만 계산합니다. 공개 예시 52개를 선택할 수 있습니다. 거래 ID와 통화가 없는 과거 사례는 호출자가 이미 대조했다고 가정합니다.
- **재시도**와 **중복 사용**을 차례로 선택해 보세요. 같은 요청은 이전 결과를 조회할 수 있지만 다른 작업에 같은 증빙을 쓰면 중단됩니다.
- 실시간 검토에 실패하거나 보조 연결을 거절하면 기존 결과와 다운로드가 사라집니다. 다시 검토하거나 **이 기기에서 규칙만 비교**를 직접 선택하세요. 이 모드에서는 모델, 서버 기준값 대조, 보조 사이트 요청과 JSON 내보내기를 사용하지 않습니다.
- 언어 전환은 결과를 보존하며 추가 검토를 실행하지 않습니다. 한글 질문을 입력해도 질문 본문은 브라우저 밖으로 보내지 않습니다.

Node.js 22.14 또는 24.22에서 `node check.mjs`로 합성 사례를 검사합니다. 이 시험은 추론 작업자를 대체합니다. 실제 모델을 실행하는 절차는 [설치 안내](README.md)에 있습니다. AI는 검토 순서를 제안하며 승인 권한이 없습니다. 실제 거래나 고객 자료를 입력하지 마세요.

## 주 서비스 배포 폴더 만들기

변경 사항이 없는 저장소 최상위에서 `node prepare-deploy.mjs ../receipt-lab-primary`를 실행하세요. 저장소 밖의 기존 상위 폴더 아래에 새 경로를 지정합니다. Git에 기록된 주 서비스 파일을 원본 바이트 그대로 복사하고 런타임 해시를 대조합니다. 기존 폴더나 미반영 변경이 있으면 중단합니다. 성공한 결과만 사용하세요. 보조 서비스는 포함하지 않으며 업로드와 배포도 실행하지 않습니다.

임시 복제본 검사는 `node check-deploy.mjs`로 실행합니다. 포트 41767과 41768을 사용하는 `node check.mjs`와 순서대로 실행하세요.

## 두 공개 저장소를 함께 검사하기

[Verification Core v0.2.0](https://github.com/minikwave/verification-core/releases/tag/v0.2.0)을 사용할 때는 옆에 `core-consumer` 폴더를 만들고 그 안에서 릴리스에 안내된 대로 오프라인 설치를 진행하세요. 이 저장소로 돌아와 `node verify-with-core.mjs --trusted-core ../core-consumer/node_modules/@minikwave/verification-core`를 실행하면 설치본으로 두 정책을 대조합니다.

소스로 검사하려면 신뢰할 수 있는 [Verification Core 사본](https://github.com/minikwave/verification-core/tree/321efbe4efc9e1aec346ef8bd6315804514f7ce4)을 옆 폴더에 두고 `node verify-with-core.mjs --trusted-core ../verification-core`를 실행합니다. 지정한 경로의 코드를 실행하므로 검토한 폴더만 사용하세요. 설치본과 소스 모두 공개 사례 52개의 정책별 판정 104개를 계산하고, 재시도를 포함한 150개 시도를 하나씩 바꿔 거부 여부를 확인합니다.

[결과 대조 화면](https://receipt-lab-production.up.railway.app/compare.html)에서 열 파일이 필요하면 첫 명령에 새 파일 이름을 지정합니다. 기존 파일은 덮어쓰지 않습니다. 두 번째 명령은 소스 전용 스크립트가 없는 설치본에서 내보내기와 기존 파일 보존을 확인합니다.

```sh
node verify-with-core.mjs --trusted-core ../core-consumer/node_modules/@minikwave/verification-core --matrix decisions.json
node check-installed-core.mjs --trusted-core ../core-consumer/node_modules/@minikwave/verification-core
```

## 연습실

[연습실](https://receipt-lab-production.up.railway.app/practice.html)에서 다섯 조건을 바꾸고 두 정책의 판단을 비교합니다. 같은 증빙으로 작업을 다시 시도하거나 다른 작업에 재사용해 보세요. 별도 모델 호출 없이 이 기기에서 계산합니다. 실제 거래 자료는 입력하지 않습니다. 연습 결과를 내려받은 뒤 이 저장소에서 `node check-practice.mjs practice.json`으로 재현하세요. 공식 52개 사례의 결과와 별도이며 지급을 허용하지 않습니다.

## 내 도구의 판정 대조

[결과 대조 화면](https://receipt-lab-production.up.railway.app/compare.html)에서 [VERI-CORE 어댑터 내보내기](https://github.com/minikwave/verification-core/blob/main/exchange/ADAPTER.md#open-the-104-decisions-in-receipt-lab)로 만든 파일을 여세요. 52개 사례와 두 정책의 총 150개 시도를 브라우저에서 다시 계산합니다. 차이가 있으면 사례, 정책, 시도 번호, 실패 사유를 확인할 수 있습니다. 파일을 서버로 전송하지 않으며 모델도 호출하지 않습니다. 실행자와 실제 채택 여부는 원래 교환 기록으로 따로 확인하세요.
