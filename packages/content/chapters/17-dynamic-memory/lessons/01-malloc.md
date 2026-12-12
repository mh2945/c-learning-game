# 빌려 쓰는 메모리

지금까지 배열의 칸 수는 코드를 쓸 때 정했습니다. 사람이 몇 명 올지 모르면 넉넉하게 100칸을 잡지만, 101명이 오면 담을 수 없습니다. 칸 수를 **실행하면서** 정하려면 필요한 만큼 메모리를 빌려야 합니다. 이것을 **동적 할당**이라고 합니다.

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 5;
    int *cells = malloc(n * sizeof(int));
    if (cells == NULL) {
        printf("메모리가 모자랍니다.\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        cells[i] = i * i;
    }
    printf("%d %d\n", cells[0], cells[n - 1]);
    free(cells);
    return 0;
}
```

출력은 `0 16`입니다. 마지막의 `free`는 빌린 메모리를 돌려주는 함수이고, 다음 레슨에서 자세히 봅니다.

## malloc

`malloc`은 `<stdlib.h>`에 있습니다. **바이트 수**를 받아 그만큼 이어진 메모리를 빌리고, 첫 바이트의 주소를 돌려줍니다.

- 칸 수가 아니라 바이트 수입니다. `int` `n`칸이면 `n * sizeof(int)`입니다. `malloc(n)`이라고 쓰면 `n`바이트만 빌립니다.
- `malloc(n * sizeof *cells)`라고도 씁니다. `*cells`가 `int`이므로 같은 크기입니다. 나중에 `cells`의 형을 바꿔도 이 줄은 고치지 않아도 됩니다.
- 돌아온 주소는 배열 이름처럼 씁니다. `cells[i]`도 되고 `*(cells + i)`도 됩니다.

빌린 크기를 포인터에게 물어볼 수는 없습니다. `sizeof(cells)`는 **포인터**의 크기라서 몇 칸을 빌렸든 이 게임에서는 4입니다. 칸 수는 변수에 따로 적어 두십시오.

## 빌리지 못할 때

메모리에는 끝이 있습니다. 빌리지 못하면 `malloc`은 `NULL`을 돌려줍니다. 확인하지 않고 쓰면 `NULL`을 따라가다 멈추므로, 빌릴 때마다 **쓰기 전에** 확인합니다.

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *huge = malloc(100000000);
    if (huge == NULL) {
        printf("빌리지 못함\n");
    } else {
        printf("빌림\n");
    }
    free(huge);
    return 0;
}
```

이 게임의 프로그램이 쓸 수 있는 메모리는 모두 64MB쯤이라 `빌리지 못함`이 찍힙니다. 메모리가 넉넉한 컴퓨터에서는 `빌림`이 나올 수도 있습니다.

## 처음 들어 있는 값

`malloc`은 메모리를 청소해 주지 않습니다. 값을 넣기 전에는 무엇이 들어 있을지 알 수 없습니다. 이 게임은 일부러 엉뚱한 수를 채워 두어, 값을 넣지 않고 읽은 실수가 눈에 띄게 합니다.

모두 0에서 시작하고 싶으면 `calloc(n, sizeof(int))`를 씁니다. 칸 수와 한 칸의 크기를 따로 받고, 빌린 메모리를 0으로 채워 줍니다.
