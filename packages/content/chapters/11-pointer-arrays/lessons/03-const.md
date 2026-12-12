# 고치지 않겠다는 약속

배열을 받은 함수는 부른 쪽의 칸을 고칠 수 있습니다. 편리하지만 불안하기도 합니다. 합계만 구하는 함수가 실수로 칸을 바꾸면 어떻게 할까요? `const`는 "이 포인터로는 고치지 않는다"고 적어 두는 표시입니다. 어기면 컴파일러가 막아 줍니다.

```c
#include <stdio.h>

int sum(const int *cells, int count) {
    int total = 0;
    for (int i = 0; i < count; i++) {
        total += cells[i];
    }
    return total;
}

int main(void) {
    const int prices[3] = {120, 80, 45};
    int mine[2] = {7, 8};
    printf("%d %d\n", sum(prices, 3), sum(mine, 2));
    return 0;
}
```

출력은 `245 15`입니다.

## 읽기 전용 포인터

`const int *cells`는 **가리키는 값을 고칠 수 없는** 포인터입니다. `cells[0] = 0;`이나 `*cells += 1;`을 쓰면 `read-only variable is not assignable` 같은 컴파일 오류가 납니다. 포인터 자체는 옮길 수 있으므로 `cells++`는 괜찮습니다.

변수나 배열에도 `const`를 붙일 수 있습니다. `const int prices[3]`은 처음 값을 넣은 뒤로 바꿀 수 없는 배열입니다. 값표처럼 바뀌면 안 되는 자료에 씁니다.

## 무엇을 어디에 넘길 수 있나

- 보통 배열을 `const int *`로 받는 함수에 넘기는 것은 언제나 됩니다. 고칠 수 있는 것을 고치지 않겠다고 하는 것이니 안전합니다.
- 거꾸로 `const` 배열을 `int *`로 받는 함수에 넘기면 컴파일러가 경고합니다. 바꾸지 않기로 한 것을 바꿀 수 있는 손에 넘기는 셈이기 때문입니다. `const`를 지운 포인터로 정말 고치면 미정의 동작입니다.

그래서 읽기만 하는 함수는 매개변수에 `const`를 붙이는 것이 좋습니다. `const`이든 아니든 `int` 배열을 모두 받을 수 있고, 원형만 읽어도 "이 함수는 내 배열을 바꾸지 않는다"는 것을 알 수 있습니다.

## 약속의 범위

`const int *`는 **그 포인터로** 고치지 않겠다는 약속이지, 값이 영영 바뀌지 않는다는 뜻은 아닙니다. 원래 변수가 `const`가 아니면 다른 이름으로는 바뀔 수 있습니다.

```c
#include <stdio.h>

int main(void) {
    int qi = 10;
    const int *watch = &qi;
    qi = 25;
    printf("%d\n", *watch);
    return 0;
}
```

`watch`로는 고칠 수 없지만 `qi`로는 고칠 수 있습니다. 출력은 `25`입니다.

## 별표의 어느 쪽인가

`const`가 별표의 왼쪽에 있으면 가리키는 값을, 오른쪽에 있으면 포인터 자신을 고정합니다. `int *const home = &qi;`는 언제나 `qi`만 가리키는 포인터입니다. `*home = 3;`은 되고 `home = &other;`는 오류입니다. 실제로는 왼쪽에 쓰는 `const int *`가 훨씬 자주 나옵니다.
