# 갈래 고르기

정수 하나를 여러 값과 차례로 견주는 일은 `if`와 `else if`로도 할 수 있습니다. 이번에는 값 하나로 갈 곳을 바로 고르는 `switch`를 익히고, `break`를 빠뜨리면 무슨 일이 생기는지 살핍니다.

```c
#include <stdio.h>

int main(void) {
    char order = 'b';
    switch (order) {
    case 'a':
        printf("검을 듭니다\n");
        break;
    case 'b':
        printf("활을 듭니다\n");
        break;
    default:
        printf("모르는 명령입니다\n");
        break;
    }
    printf("수련을 시작합니다\n");
    return 0;
}
```

이 예제는 `활을 듭니다`와 `수련을 시작합니다`를 찍습니다. `order`의 값이 `'b'`이므로 `case 'b':`로 건너뛰고, `break`에서 `switch`를 빠져나옵니다.

## 이름표로 건너뛰기

`switch (식)`은 괄호 안의 식을 한 번 계산하고, 값이 같은 `case` 이름표로 곧장 건너뜁니다. 같은 이름표가 없으면 `default`로 가고, `default`도 없으면 아무것도 하지 않고 `switch` 다음 문장으로 갑니다.

- 괄호 안의 식은 정수여야 합니다. `int`와 `char`는 되지만 `double`은 컴파일 오류입니다.
- `case` 뒤에는 `3`이나 `'b'`처럼 컴파일할 때 이미 정해진 정수만 씁니다. 변수는 쓸 수 없고, 3보다 큰 수처럼 범위를 가리킬 수도 없습니다. 범위는 `if`로 나눕니다.
- 값이 같은 이름표를 두 번 쓰면 컴파일 오류입니다.

## 이어 실행

`case`는 들어갈 자리를 알리는 이름표일 뿐, 다음 이름표 앞에서 멈추라는 뜻이 아닙니다. 한번 들어가면 `break`를 만나거나 `switch`의 끝에 닿을 때까지 아래 이름표를 그냥 지나치며 실행합니다. 이것을 이어 실행(fall through)이라고 합니다.

```c
#include <stdio.h>

int main(void) {
    int stage = 2;
    int qi = 0;
    switch (stage) {
    case 3:
        qi += 300;
    case 2:
        qi += 20;
    case 1:
        qi += 1;
    }
    printf("내공 %d\n", qi);
    return 0;
}
```

`stage`의 값이 2이므로 `case 2:`로 들어가 20을 더하고, `break`가 없어 `case 1:`까지 이어져 1을 더합니다. 그래서 `내공 21`이 찍힙니다. 높은 단계가 낮은 단계의 몫까지 모두 받게 하려고 일부러 이렇게 쓰기도 합니다.

하지만 대부분은 `break`를 빠뜨린 실수입니다. 이 게임의 컴파일러는 이 실수를 알려 주지 않습니다. 갈래를 하나 쓸 때마다 `break`부터 적어 두고, 일부러 이어 실행할 때는 주석으로 밝히십시오.

## 이름표 묶기

이름표를 나란히 두면 여러 값이 한 갈래로 모입니다. 이것도 이어 실행입니다.

```c
#include <stdio.h>

int main(void) {
    for (int month = 1; month <= 12; month++) {
        int days = 31;
        switch (month) {
        case 2:
            days = 28;
            break;
        case 4:
        case 6:
        case 9:
        case 11:
            days = 30;
            break;
        }
        printf("%d ", days);
    }
    printf("\n");
    return 0;
}
```

4, 6, 9, 11월은 모두 같은 문장에 닿아 30일이 됩니다. 나머지 달은 맞는 이름표가 없고 `default`도 없으므로 처음 값 31이 그대로 남습니다.

## 반복문 안의 switch

위 예제의 `break`는 `switch`만 끝냅니다. 바깥 `for`는 계속 돕니다. `break`는 자신을 둘러싼 가장 안쪽의 `switch`나 반복문 하나만 끝내기 때문입니다. 반면 `continue`는 `switch`와 상관이 없습니다. `switch` 안에서 써도 바깥 반복문의 다음 바퀴로 갑니다.

`switch` 안에서 반복문까지 끝내고 싶다면, 멈추라는 표시를 변수에 남기고 반복문의 조건식에서 그 변수를 살피십시오.
