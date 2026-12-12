# 가리킬 곳이 없을 때

포인터가 언제나 무언가를 가리키는 것은 아닙니다. 찾는 것이 없을 수도 있고, 아직 정하지 않았을 수도 있습니다. 이럴 때 쓰는 값이 **`NULL`**입니다. "아무것도 가리키지 않는다"는 뜻의 빈 주소입니다.

```c
#include <stdio.h>

int *richer(int *a, int *b) {
    if (*a == *b) {
        return NULL;
    }
    if (*a > *b) {
        return a;
    }
    return b;
}

int main(void) {
    int left = 30;
    int right = 80;
    int *best = richer(&left, &right);
    if (best != NULL) {
        *best += 5;
    }
    printf("%d %d\n", left, right);
    return 0;
}
```

`richer`는 더 큰 쪽의 주소를, 두 값이 같으면 `NULL`을 돌려줍니다. 출력은 `30 85`입니다.

## 따라가기 전에 검사하기

`NULL`을 역참조하는 것은 미정의 동작입니다. 이 게임에서는 그 자리에서 멈추고 몇 번째 줄인지 알려 주지만, 다른 환경에서는 프로그램이 갑자기 꺼지는 일이 많습니다.

```text
int *best = NULL;
*best += 5;    // 빈 주소를 따라갔습니다
```

`NULL`이 올 수 있는 포인터는 `if (best != NULL)`로 **먼저** 확인하고 따라가십시오. 확인은 쓰기 바로 앞에서 합니다.

처음 값을 넣지 않은 포인터는 더 위험합니다. 정해지지 않은 주소가 들어 있어서 `NULL` 검사를 통과할 수도 있습니다. 가리킬 곳을 아직 모르면 `int *p = NULL;`로 시작하십시오.

## 포인터의 자료형

`int *`는 `int`를, `double *`는 `double`을 가리킵니다. 주소만 있어서는 거기서 몇 바이트를 읽어 어떤 값으로 볼지 알 수 없으므로, 포인터에도 가리키는 값의 형을 적습니다. 형이 다른 변수의 주소를 넣으면 컴파일러가 막습니다.

```c
#include <stdio.h>

int main(void) {
    double weight = 2.5;
    double *where = &weight;
    *where *= 2;
    printf("%.1f\n", weight);
    printf("%zu %zu\n", sizeof(where), sizeof(*where));
    return 0;
}
```

이 게임에서는 `5.0`과 `4 8`이 찍힙니다. `sizeof(where)`는 주소 하나의 크기이고, `sizeof(*where)`는 가리키는 `double`의 크기입니다. 주소의 크기는 이 게임에서도 요즘 PC에서도 무엇을 가리키든 같습니다. 이 게임에서는 4바이트이고, 요즘 PC에서는 보통 8바이트입니다.

## 선언할 때 조심할 것

별표는 이름 하나에만 붙습니다. `int *a, b;`라고 쓰면 `a`는 포인터지만 `b`는 그냥 `int`입니다. 헷갈리지 않도록 포인터는 한 줄에 하나씩 선언하십시오.

함수 안에서 선언한 지역 변수의 주소를 `return`으로 내놓아서도 안 됩니다. 함수가 끝나면 그 변수는 사라지고, 남은 주소는 주인 없는 자리를 가리킵니다. `richer`처럼 부른 쪽이 넘겨준 주소를 돌려주는 것은 괜찮습니다.
