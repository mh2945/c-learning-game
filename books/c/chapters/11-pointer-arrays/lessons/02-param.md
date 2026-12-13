# 배열을 함수에 넘기기

배열을 인자로 쓰면 무엇이 건너갈까요? 식에 쓴 배열 이름은 첫 칸의 주소로 바뀌므로, 함수가 받는 것은 **첫 칸의 주소**입니다. 칸의 값들은 복사되지 않습니다.

```c
#include <stdio.h>

void feed(int *bags, int count, int extra) {
    for (int i = 0; i < count; i++) {
        bags[i] += extra;
    }
}

int main(void) {
    int rice[3] = {10, 20, 30};
    feed(rice, 3, 5);
    printf("%d %d %d\n", rice[0], rice[1], rice[2]);
    return 0;
}
```

출력은 `15 25 35`입니다. `feed`가 받은 주소를 따라가 `main`의 배열을 직접 고쳤습니다. 9장에서 본 것처럼 `int` 하나를 넘기면 부른 쪽이 바뀌지 않지만, 배열을 넘기면 바뀔 수 있습니다.

## 칸 수는 따로 넘깁니다

주소에는 배열이 몇 칸인지 적혀 있지 않습니다. 그래서 칸 수를 `count`처럼 **함께** 넘깁니다.

매개변수를 `int bags[]`나 `int bags[10]`이라고 적어도 `int *bags`와 똑같습니다. 대괄호 안의 수는 무시됩니다. 배열처럼 보이지만 포인터이므로, 함수 안에서 `sizeof`로 칸 수를 구할 수 없습니다.

```text
int countOf(int bags[]) {
    // 잘못된 코드
    return sizeof(bags) / sizeof(bags[0]);
}
```

이 게임에서는 `sizeof(bags)`가 주소의 크기인 4가 되어, 배열이 몇 칸이든 1을 돌려줍니다. 컴파일러도 경고로 알려 줍니다. 칸 수는 배열을 선언한 곳에서 구해 넘기십시오.

## 일부만 넘기기

첫 칸의 주소와 칸 수만 있으면 되므로, 중간부터 시작하는 주소를 넘겨 배열의 일부만 맡길 수도 있습니다.

```c
#include <stdio.h>

int sum(int *cells, int count) {
    int total = 0;
    for (int i = 0; i < count; i++) {
        total += cells[i];
    }
    return total;
}

int main(void) {
    int days[7] = {3, 5, 2, 8, 6, 10, 9};
    printf("평일 %d\n", sum(days, 5));
    printf("주말 %d\n", sum(days + 5, 2));
    return 0;
}
```

`평일 24`와 `주말 19`가 찍힙니다. 둘째 호출에서 `cells[0]`은 `days[5]`입니다. 함수는 받은 주소를 첫 칸으로 여길 뿐, 그 앞에 칸이 더 있는지 알지 못합니다.

그래서 칸 수를 실제보다 크게 넘기면 함수는 배열 밖까지 걸어갑니다. 맞는 칸 수를 넘기는 것은 부르는 쪽의 책임입니다.

## 칸의 주소 돌려주기

받은 배열 안의 주소는 돌려주어도 됩니다. 가장 큰 칸의 주소를 돌려주면 부른 쪽은 값도 읽고, 시작 주소를 빼서 몇 번째 칸인지도 알 수 있습니다. 찾는 것이 없을 때는 10장처럼 `NULL`을 돌려줍니다.
