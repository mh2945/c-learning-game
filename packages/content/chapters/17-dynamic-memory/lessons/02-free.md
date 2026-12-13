# 돌려주기

14장에서 지역 변수의 주소는 함수 밖으로 내보낼 수 없다고 했습니다. 빌린 메모리는 다릅니다. 함수가 끝나도 남아 있고, `free`로 돌려줄 때까지 사라지지 않습니다. `free`로 돌려주는 일을 **해제**라고 합니다.

```c
#include <stdio.h>
#include <stdlib.h>

// first부터 1씩 커지는 수 count개를 담아 내놓는다.
// 받은 쪽이 free로 돌려주어야 한다.
int *countUp(int first, int count) {
    int *cells = malloc(count * sizeof(int));
    if (cells == NULL) {
        return NULL;
    }
    for (int i = 0; i < count; i++) {
        cells[i] = first + i;
    }
    return cells;
}

int main(void) {
    int *days = countUp(10, 3);
    if (days == NULL) {
        return 1;
    }
    printf("%d %d\n", days[0], days[2]);
    free(days);
    days = NULL;
    return 0;
}
```

출력은 `10 12`입니다. 메모리와 함께 **돌려줄 책임**도 함수 밖으로 나갑니다. 누가 돌려주어야 하는지 주석으로 적어 두십시오.

## 한 번 빌리면 한 번 돌려주기

- `free`에는 `malloc`이 준 주소를 그대로 넘깁니다. `days + 1`이나 보통 배열의 주소를 넘기면 안 됩니다.
- 같은 메모리를 두 번 돌려주면 안 됩니다. 미정의 동작이고, 이 게임은 그 자리에서 멈추고 알려 줍니다.
- `free(NULL)`은 아무 일도 하지 않으므로 괜찮습니다.

빌린 주소를 잃어버리면 돌려줄 방법이 없습니다. 이것을 **누수**라고 합니다.

```text
int *cells = malloc(3 * sizeof(int));
cells = malloc(5 * sizeof(int));
// 앞에서 빌린 3칸의 주소가 사라졌습니다
```

프로그램이 끝나면 운영 체제가 거두어 가지만, 오래 도는 프로그램은 누수가 쌓여 메모리가 바닥납니다. 이 게임은 실행이 끝났을 때 **돌려주지 않은 메모리**가 있으면 몇 번째 줄에서 빌린 것인지 알려 줍니다.

## 돌려준 뒤의 포인터

`free(days)`는 `days` 변수를 바꾸지 않습니다. 옛 주소가 그대로 들어 있지만, 그곳은 이제 남의 자리입니다. 이런 포인터를 **댕글링 포인터**라고 하고, 따라가면 미정의 동작입니다.

돌려주자마자 `NULL`을 넣어 두는 버릇을 들이십시오. `NULL`인지 검사하면 걸러지고, 실수로 한 번 더 `free`해도 탈이 없습니다. 다만 같은 곳을 가리키는 **다른** 포인터까지 `NULL`이 되지는 않습니다.
