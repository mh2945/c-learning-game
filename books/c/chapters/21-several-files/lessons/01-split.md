# 헤더와 두 파일

프로그램이 길어지면 하는 일마다 파일을 나눕니다. 컴파일러는 `.c` 파일을 **하나씩 따로** 번역하고, 마지막에 **링커**가 번역한 조각을 이어 프로그램 하나로 만듭니다.

따로 번역하므로 `main.c`를 볼 때 컴파일러는 다른 파일에 무엇이 있는지 모릅니다. 그래서 서로 알아야 할 것을 **헤더**에 적고 함께 포함합니다.

```c
// === bell.h ===
#ifndef BELL_H
#define BELL_H
#define HOURS 12
int ringCount(int hour);
#endif
// === bell.c ===
#include "bell.h"

int ringCount(int hour) {
    if (hour > HOURS) {
        return hour - HOURS;
    }
    return hour;
}
// === main.c ===
#include <stdio.h>
#include "bell.h"

int main(void) {
    printf("%d\n", ringCount(9));
    printf("%d\n", ringCount(15));
    return 0;
}
```

`9`와 `3`이 찍힙니다.

## 선언과 정의

- **선언**은 이런 이름과 형이 있다고 알립니다. 9장의 원형 `int ringCount(int hour);`가 선언입니다. 같은 선언은 여러 번 나와도 됩니다.
- **정의**는 실제로 만듭니다. 중괄호 안에 할 일을 적은 것이 정의입니다. 프로그램 전체에 **하나만** 있어야 합니다.

그래서 헤더에는 선언만 두고, 정의는 `.c` 파일 하나에 둡니다.

## 헤더에 두는 것

- 다른 파일이 부를 함수의 원형
- 함께 쓰는 매크로 상수, 구조체, 열거형, `typedef`
- 전체를 감싸는 인클루드 가드

구조체와 열거형은 형을 정할 뿐 변수나 함수를 만들지 않으므로 헤더에 두어도 됩니다. `bell.c`도 제 헤더를 포함하게 하십시오. 헤더의 원형과 다르게 정의하면 컴파일러가 바로 알려 줍니다.

`bell.h`는 손님에게 보여 주는 차림표이고 `bell.c`는 부엌입니다. `main.c`는 차림표만 보고 시키며, 부엌을 고쳐도 차림표가 그대로면 `main.c`는 손댈 것이 없습니다. `.c` 파일을 `#include`하지는 않습니다. 정의까지 붙여 넣어 두 벌이 됩니다.
