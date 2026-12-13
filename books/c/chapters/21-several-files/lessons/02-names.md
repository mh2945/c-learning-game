# 나누어 쓰는 이름

## 함께 쓰는 전역 변수: extern

함수 밖에 적은 `int visits = 0;`은 변수를 만드는 **정의**입니다. 다른 파일도 이 변수를 쓰려면 앞에 `extern`을 붙인 **선언**을 헤더에 둡니다. `extern`은 이 변수가 다른 어딘가에 정의되어 있다는 뜻이며, 값을 넣지 않습니다.

```c
// === gate.h ===
#ifndef GATE_H
#define GATE_H
extern int visits;
void openGate(int people);
#endif
// === gate.c ===
#include "gate.h"

int visits = 0;

// 문 하나에 세 사람까지만 들인다.
static int limited(int people) {
    if (people > 3) {
        return 3;
    }
    return people;
}

void openGate(int people) {
    visits += limited(people);
}
// === main.c ===
#include <stdio.h>
#include "gate.h"

int main(void) {
    openGate(2);
    openGate(5);
    printf("%d\n", visits);
    return 0;
}
```

`5`가 찍힙니다. `gate.c`와 `main.c`가 같은 변수 하나를 봅니다. 전역 변수는 어디서든 바꿀 수 있어 누가 바꿨는지 찾기 어려우므로, 꼭 필요할 때만 씁니다.

## 파일 안에만 두기: static

`limited` 앞의 `static`은 이 이름을 **`gate.c` 안에서만** 쓴다는 뜻입니다. 다른 파일에서는 보이지 않습니다.

- 다른 파일이 같은 이름을 써도 부딪치지 않습니다.
- 밖에서 부르는 곳이 없다는 뜻이므로 마음 놓고 고칠 수 있습니다.

함수 밖의 변수도 `static int count = 0;`이라고 적으면 그 파일만의 변수가 됩니다. 14장에서 본 함수 안의 `static` 지역 변수는 값이 사라지지 않게 하는 것이었습니다. 같은 낱말이지만 자리에 따라 뜻이 다릅니다.

헤더에 `static int count = 0;`을 적으면 포함한 파일마다 **자기 것**을 하나씩 갖게 됩니다. 한쪽에서 늘려도 다른 쪽은 그대로입니다. 함께 쓸 변수라면 `extern`으로 선언하십시오.
