# 일을 나누기

지금까지는 모든 코드를 `main` 안에 적었습니다. 프로그램이 길어지면 같은 일을 여러 번 적게 되고, 어디서 무엇을 하는지 찾기도 어렵습니다. 함수는 일 하나에 이름을 붙여 따로 떼어 놓는 방법입니다. 사실 `main`도 함수이고, `printf`와 `scanf`도 누군가 만들어 둔 함수입니다.

```c
#include <stdio.h>

int square(int x) {
    return x * x;
}

void line(int width) {
    for (int i = 0; i < width; i++) {
        printf("-");
    }
    printf("\n");
}

int main(void) {
    line(6);
    printf("%d\n", square(7));
    line(6);
    return 0;
}
```

이 예제는 `------`, `49`, `------`를 찍습니다. `line`을 한 번 만들어 두 번 썼습니다.

## 정의와 호출

`int square(int x) { ... }`는 함수를 만드는 **정의**입니다.

- 맨 앞의 `int`는 함수가 내놓을 값의 형, 곧 반환형입니다.
- `square`는 함수의 이름입니다. 변수와 같은 규칙으로 짓습니다.
- 괄호 안의 `int x`는 받을 값을 담는 변수로, **매개변수**라고 합니다.
- 중괄호 안이 몸통입니다.

`square(7)`은 함수를 쓰는 **호출**입니다. 호출하면 7이 `x`에 담기고, 몸통이 실행되고, 결과가 호출한 자리로 돌아옵니다. 괄호 안에 넣는 값을 인자라고 합니다. 인자에는 식도 쓸 수 있어 `square(a + 1)`이나 `square(square(3))`도 됩니다.

프로그램은 언제나 `main`에서 시작합니다. 함수를 위에 정의해 두었다고 저절로 실행되지는 않습니다. 호출해야 실행됩니다.

## return

`return` 뒤의 값이 함수의 결과입니다. `return`은 값을 정할 뿐만 아니라 **그 자리에서 함수를 끝냅니다**. 반복문 안에 있어도 마찬가지입니다.

```c
#include <stdio.h>

int firstMultiple(int from, int step) {
    for (int n = from; n < from + step; n++) {
        if (n % step == 0) {
            return n;
        }
    }
    return -1;
}

int main(void) {
    printf("%d\n", firstMultiple(10, 7));
    return 0;
}
```

`n`이 14일 때 `return n;`을 만나 반복도 함수도 끝나고 `14`가 찍힙니다.

반환형이 `void`가 아닌 함수는 어느 길로 가든 `return`으로 값을 내놓아야 합니다. `main`만은 예외로, `return` 없이 끝나면 0을 내놓은 것으로 칩니다. 빠진 길이 있으면 그때 돌아오는 값은 정해져 있지 않고, 그 값을 쓰면 미정의 동작입니다. 컴파일러는 `does not return a value in all control paths`라는 경고로 알려 줍니다.

## 값을 내놓지 않는 함수

`line`처럼 일만 하고 내놓을 값이 없으면 반환형을 `void`로 씁니다. `void` 함수는 몸통의 끝에 닿으면 끝납니다. 중간에 끝내고 싶으면 값 없이 `return;`만 씁니다. 내놓는 값이 없으므로 `int x = line(6);`은 컴파일 오류입니다.

매개변수가 없을 때는 `int main(void)`처럼 괄호 안에 `void`를 적고, 호출할 때는 `hello()`처럼 빈 괄호를 붙입니다. 괄호를 빠뜨리고 `hello;`라고만 쓰면 호출이 아닙니다.
