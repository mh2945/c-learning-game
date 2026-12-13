# 골라 컴파일하기

전처리기는 코드의 일부를 빼거나 넣을 수도 있습니다. `#if`와 `#endif` 사이의 줄은 조건이 참일 때만 컴파일러에게 넘어갑니다.

```c
#include <stdio.h>

#define TRACE 0
#define LEVEL 2

int main(void) {
#if TRACE
    printf("기록을 남긴다\n");
#endif
#if LEVEL >= 3
    printf("높은 길\n");
#elif LEVEL == 2
    printf("가운데 길\n");
#else
    printf("낮은 길\n");
#endif
    return 0;
}
```

`가운데 길`만 찍힙니다. `if` 문은 실행하면서 고르고, `#if`는 **컴파일하기 전에** 고릅니다. 그때는 변수가 아직 없으므로 조건에는 매크로와 정수만 씁니다. 정의하지 않은 이름은 `0`으로 봅니다.

- `#ifdef TRACE`는 `TRACE`가 **정의되어 있으면** 참입니다. 값은 보지 않으므로 `0`으로 정의해도 참입니다.
- `#ifndef TRACE`는 정의되어 있지 않으면 참입니다.

## 인클루드 가드

내가 만든 헤더는 큰따옴표로 포함합니다. 헤더가 다른 헤더를 포함하면 같은 글이 두 번 들어올 수 있습니다. 구조체를 두 번 정의하면 컴파일 오류이므로, 헤더를 이렇게 감쌉니다.

```c
// === gate.h ===
#ifndef GATE_H
#define GATE_H
struct Gate {
    int floor;
};
#endif
// === tower.h ===
#ifndef TOWER_H
#define TOWER_H
#include "gate.h"
struct Tower {
    struct Gate top;
};
#endif
// === main.c ===
#include <stdio.h>
#include "gate.h"
#include "tower.h"

int main(void) {
    struct Gate gate = {9};
    struct Tower tower = {gate};
    printf("%d\n", tower.top.floor);
    return 0;
}
```

`9`가 찍힙니다. `gate.h`의 글은 두 번 들어오지만, 두 번째에는 `GATE_H`가 이미 정의되어 있어 `#endif`까지 건너뜁니다. 이것이 **인클루드 가드**입니다. 이름은 헤더마다 **달라야** 합니다.

`#pragma once` 한 줄로 같은 일을 하는 컴파일러도 많습니다. 다만 표준에 있는 방법은 가드입니다.
