# 한 자리의 두 값

구조체의 멤버는 저마다 제 자리가 있습니다. **공용체**의 멤버는 모두 **같은 자리**를 씁니다. 그래서 한 번에 하나만 담을 수 있습니다.

```c
#include <stdio.h>

union Amount {
    int count;
    double weight;
};

int main(void) {
    union Amount a;
    a.count = 12;
    printf("%d\n", a.count);
    a.weight = 2.5;
    printf("%.1f\n", a.weight);
    printf("%zu\n", sizeof(a));
    return 0;
}
```

출력은 `12`, `2.5`, `8`입니다. 크기는 가장 큰 멤버인 `double`이 들어갈 만큼입니다. 둘을 더한 12가 아닙니다.

`a.weight`에 값을 넣는 순간 앞에 있던 `a.count`는 덮여 사라집니다. 그 뒤에 `a.count`를 읽으면 `double`의 바이트 일부를 정수로 잘못 본 엉뚱한 수가 나옵니다. 컴파일러도, 이 게임의 검사도 알려 주지 않습니다.

## 꼬리표

공용체만 보아서는 지금 무엇이 들어 있는지 알 수 없습니다. 그래서 **무엇을 넣었는지 적어 두는 꼬리표**를 함께 둡니다. 꼬리표에는 열거형이 알맞고, 둘을 구조체 하나로 묶습니다.

```c
#include <stdio.h>

enum Kind { COUNT, WEIGHT };

struct Item {
    enum Kind kind;
    union {
        int count;
        double weight;
    } value;
};

void show(const struct Item *item) {
    switch (item->kind) {
    case COUNT:
        printf("%d개\n", item->value.count);
        break;
    case WEIGHT:
        printf("%.1f근\n", item->value.weight);
        break;
    }
}

int main(void) {
    struct Item bag = {.kind = COUNT, .value.count = 3};
    show(&bag);
    bag.kind = WEIGHT;
    bag.value.weight = 4.5;
    show(&bag);
    return 0;
}
```

`3개`와 `4.5근`이 찍힙니다.

구조체 안에서 `union { ... } value;`라고 쓰면 공용체의 모양을 정하면서 `value`라는 멤버를 바로 만듭니다. `.value.count = 3`은 점을 이어 써서 그 안쪽 멤버를 초기화한 것입니다.

지킬 것은 두 가지입니다.

- **넣을 때:** 값과 꼬리표를 **함께** 바꿉니다. 하나만 바꾸면 꼬리표가 거짓말을 합니다.
- **읽을 때:** 꼬리표를 **먼저** 보고, 그것이 가리키는 멤버만 읽습니다.

## 언제 쓰나

"수이거나 글이거나"처럼 **여럿 가운데 하나**인 값을 다룰 때 씁니다. 목록의 칸마다 다른 종류의 값이 들어갈 수 있을 때가 좋은 예입니다. 메모리를 아끼려는 것보다, 한 번에 하나만 뜻이 있다는 사실을 자료형으로 드러내는 데 값어치가 있습니다.

두 값이 **함께** 필요하면 공용체가 아니라 구조체를 쓰십시오.
