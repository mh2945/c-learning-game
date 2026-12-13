# 함수를 넘기고 고르기

함수 포인터는 매개변수로도 받을 수 있습니다. 그러면 무엇을 할지를 부르는 쪽이 정합니다.

```c
#include <stdio.h>

int isEven(int x) {
    return x % 2 == 0;
}

int isBig(int x) {
    return x >= 20;
}

int count(const int *cells, int n, int (*test)(int)) {
    int found = 0;
    for (int i = 0; i < n; i++) {
        if (test(cells[i])) {
            found++;
        }
    }
    return found;
}

int main(void) {
    int cells[5] = {4, 15, 8, 23, 42};
    printf("짝수 %d개\n", count(cells, 5, isEven));
    printf("큰 수 %d개\n", count(cells, 5, isBig));
    return 0;
}
```

`짝수 3개`와 `큰 수 2개`가 찍힙니다. 배열을 훑는 코드는 한 번만 쓰고, 세는 기준만 바꿨습니다. 이렇게 넘겨주면 나중에 불리는 함수를 **콜백**이라고 합니다.

넘길 때는 `isEven`이라고 이름만 씁니다. `isEven(4)`라고 쓰면 함수가 아니라 부른 결과인 `1`을 넘기게 됩니다.

## 함수표

함수 포인터를 구조체나 배열에 담으면 **함수표**가 됩니다. 값으로 함수를 찾아 부를 수 있습니다.

```c
#include <stdio.h>

int add(int a, int b) {
    return a + b;
}

int mul(int a, int b) {
    return a * b;
}

struct Order {
    char key;
    int (*move)(int, int);
};

int main(void) {
    struct Order table[] = {
        {'+', add},
        {'*', mul},
    };
    int size = sizeof(table) / sizeof(table[0]);
    char key = '*';
    for (int i = 0; i < size; i++) {
        if (table[i].key == key) {
            printf("%d\n", table[i].move(6, 7));
        }
    }
    return 0;
}
```

출력은 `42`입니다. 새 초식을 더할 때 `switch`라면 `case`를 하나 더 써야 하지만, 함수표는 표에 한 줄만 더하면 됩니다. 찾아서 부르는 코드는 그대로입니다.

## 함수 포인터의 배열

번호로 고를 때는 배열이면 충분합니다.

```text
int (*moves[2])(int, int) = {add, mul};
moves[1](6, 7)   // mul을 부른다
```

이름 바로 뒤에 `[2]`가 붙습니다. `typedef`로 이름을 붙였다면 `Move moves[2]`라고 쓸 수 있습니다.

배열은 **차례**가 곧 뜻입니다. 번호를 열거형으로 정했다면 표의 차례도 열거형과 같아야 합니다. 어긋나도 형은 모두 같으므로 컴파일러는 알려 주지 못합니다. 칸 수보다 적게 채우면 남은 칸은 `NULL`이 됩니다.
