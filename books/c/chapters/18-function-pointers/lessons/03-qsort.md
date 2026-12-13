# qsort로 줄 세우기

값을 차례대로 줄 세우는 일을 **정렬**이라고 합니다. 16장에서 본 메모리의 정렬과는 다른 뜻입니다. 매번 직접 짤 필요는 없습니다. `<stdlib.h>`의 `qsort`가 어떤 배열이든 정렬해 줍니다. 무엇이 앞인지 정하는 **비교 함수**만 넘겨주면 됩니다.

```c
#include <stdio.h>
#include <stdlib.h>

int byValue(const void *a, const void *b) {
    const int *x = a;
    const int *y = b;
    return (*x > *y) - (*x < *y);
}

int main(void) {
    int cells[6] = {5, 3, 9, 1, 4, 7};
    qsort(cells, 6, sizeof(cells[0]), byValue);
    for (int i = 0; i < 6; i++) {
        printf("%d ", cells[i]);
    }
    printf("\n");
    return 0;
}
```

`1 3 4 5 7 9`가 찍힙니다. 배열의 칸 하나하나를 **원소**라고도 합니다. `qsort`에는 배열, 원소 수, 원소 **하나**의 크기, 비교 함수를 차례로 넘깁니다.

## void 포인터

`void *`는 어떤 형의 값이든 그 주소를 담을 수 있는 포인터입니다(함수의 주소는 빼고). `malloc`이 내놓던 것도 `void *`였습니다. 다른 포인터와 캐스트 없이 주고받지만, 가리키는 값의 형을 모르므로 `*a`로 따라갈 수 없습니다. `const int *x = a;`처럼 원래의 형으로 옮겨 담은 뒤에 읽습니다.

`qsort`가 원소의 크기를 따로 받는 까닭도 같습니다. 주소만으로는 다음 원소가 몇 바이트 뒤인지 알 수 없습니다.

## 비교 함수의 약속

- 첫째 인자가 앞이면 **음수**, 뒤면 **양수**, 어느 쪽이든 상관없으면 0을 돌려줍니다.
- `(*x > *y) - (*x < *y)`는 크면 `1 - 0`, 작으면 `0 - 1`, 같으면 `0 - 0`입니다.
- `*x - *y`라고 쓰면 큰 수에서 오버플로가 나고, `*x > *y`라고만 쓰면 음수가 나오지 않아 약속을 어깁니다.
- 큰 것부터 세우려면 `x`와 `y`를 맞바꿉니다.

0이 나온 원소끼리는 어느 쪽이 먼저 올지 정해져 있지 않습니다. 차례가 중요하면 **둘째 기준**을 둡니다.

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Guest {
    char name[20];
    int score;
};

// 점수가 높은 순, 같으면 이름순
int byRank(const void *a, const void *b) {
    const struct Guest *x = a;
    const struct Guest *y = b;
    if (x->score > y->score) {
        return -1;
    }
    if (x->score < y->score) {
        return 1;
    }
    return strcmp(x->name, y->name);
}

int main(void) {
    struct Guest list[3] = {
        {"seol", 70},
        {"mubaek", 90},
        {"dohwa", 70},
    };
    qsort(list, 3, sizeof(list[0]), byRank);
    for (int i = 0; i < 3; i++) {
        printf("%s %d\n", list[i].name, list[i].score);
    }
    return 0;
}
```

`mubaek 90`, `dohwa 70`, `seol 70`의 차례로 찍힙니다. `strcmp`는 음수, 0, 양수를 돌려주므로 그대로 쓸 수 있습니다.
