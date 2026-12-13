# 함수를 가리키기

변수에 주소가 있듯이 함수에도 주소가 있습니다. 함수의 주소를 담는 포인터를 **함수 포인터**라고 합니다.

```c
#include <stdio.h>

int add(int a, int b) {
    return a + b;
}

int sub(int a, int b) {
    return a - b;
}

int main(void) {
    int (*move)(int, int) = add;
    printf("%d\n", move(8, 3));
    move = sub;
    printf("%d\n", move(8, 3));
    return 0;
}
```

`11`과 `5`가 찍힙니다. 두 번 모두 `move(8, 3)`이라고 썼지만, 어느 함수가 불리는지는 그때 `move`에 담긴 주소가 정합니다.

## 선언을 읽는 법

`int (*move)(int, int)`는 이름에서 시작해 바깥으로 읽습니다.

- `(*move)`: `move`는 포인터입니다.
- `(int, int)`: 따라가면 `int` 두 개를 받는 함수가 있습니다.
- 맨 앞의 `int`: 그 함수는 `int`를 돌려줍니다.

`*move`를 감싼 괄호를 빼면 뜻이 달라집니다. `int *move(int, int);`는 포인터가 아니라, `int *`를 돌려주는 **함수** `move`의 선언입니다.

## 담을 때와 부를 때

함수 이름을 괄호 없이 쓰면 그 함수의 주소입니다. 괄호를 붙이면 부른 결과입니다. 그래서 담을 때는 `move = add;`라고 씁니다. `move = add(8, 3);`은 정수를 담으려는 것이라 컴파일 오류입니다.

`&add`와 `add`는 같은 주소이고, `(*move)(8, 3)`과 `move(8, 3)`도 같은 뜻입니다.

## 형이 같은 함수만

반환형과 매개변수의 형이 모두 같은 함수만 담을 수 있습니다. 다르면 컴파일 오류가 납니다. 캐스트로 억지로 담아 부르는 것은 미정의 동작입니다.

아무 함수도 가리키지 않을 때는 `NULL`을 담아 둡니다. `NULL`인 채로 부르는 것도 미정의 동작이고, 이 게임은 그 줄에서 멈춥니다.

## typedef로 이름 붙이기

선언이 길어 읽기 어려우면 형에 이름을 붙입니다.

```c
#include <stdio.h>

typedef int (*Move)(int, int);

int mul(int a, int b) {
    return a * b;
}

int main(void) {
    Move move = mul;
    if (move != NULL) {
        printf("%d\n", move(6, 7));
    }
    return 0;
}
```

출력은 `42`입니다. `typedef` 줄의 `Move`는 변수가 아니라 **형의 이름**입니다.
