# 링크 오류 읽기

파일 하나하나는 올바른데 이을 때 어긋나면 **링크 오류**가 납니다. 파일마다 따로 번역했으므로 줄 번호 대신 **이름**을 알려 줍니다.

## 정의가 없다

```text
undefined symbol: ringCount
```

선언을 믿고 불렀는데 정의를 찾지 못했습니다. 차례로 살핍니다.

- 정의를 정말 적었는지, 철자가 선언과 같은지 봅니다.
- 정의한 `.c` 파일이 함께 컴파일되는지 봅니다.
- 정의 앞에 `static`을 붙여 감춘 것은 아닌지 봅니다. 그 파일이 자기 헤더를 포함하면 컴파일러가 먼저 알려 줍니다.
- 변수라면 `extern`으로 선언만 하고 정의를 빠뜨리지 않았는지 봅니다.

## 정의가 둘이다

```text
duplicate symbol: visits (gate.c, main.c)
```

괄호 안의 두 파일에 모두 정의가 있습니다. 헤더에 정의를 적었을 때 가장 자주 나옵니다.

```text
// gate.h
int visits = 0;        // 포함한 파일마다 하나씩 생긴다
```

헤더에는 `extern int visits;`만 남기고 `int visits = 0;`은 `.c` 파일 하나로 옮깁니다. 함수도 마찬가지로, 헤더에는 원형만 둡니다. 인클루드 가드는 **한 파일 안에서** 두 번 들어오는 것을 막을 뿐이라, 파일마다 하나씩 생기는 것은 막지 못합니다.

## 컴파일 오류와 다른 점

- 이름을 **선언하지 않고** 쓰면 컴파일 오류입니다. 그 줄을 알려 줍니다.
- 선언은 있는데 **정의가 없거나 두 파일에 있으면** 링크 오류입니다.

고친 프로그램은 이렇습니다.

```c
// === gate.h ===
#ifndef GATE_H
#define GATE_H
extern int visits;
void openGate(void);
#endif
// === gate.c ===
#include "gate.h"

int visits = 0;

void openGate(void) {
    visits++;
}
// === main.c ===
#include <stdio.h>
#include "gate.h"

int main(void) {
    openGate();
    openGate();
    printf("%d\n", visits);
    return 0;
}
```

`2`가 찍힙니다. 글의 꼴은 링커마다 다릅니다. `undefined reference to`와 `multiple definition of`도 같은 두 가지 오류입니다.
