# 명부 만들기

구조체도 형이므로 배열로 늘어놓을 수 있습니다. 칸 하나가 사람 하나인 명부가 됩니다.

```c
#include <stdio.h>

struct Disciple {
    char name[20];
    int qi;
};

int main(void) {
    struct Disciple list[3] = {
        {"mubaek", 40},
        {"dohwa", 75},
        {"seol", 60},
    };
    int best = 0;
    for (int i = 1; i < 3; i++) {
        if (list[i].qi > list[best].qi) {
            best = i;
        }
    }
    printf("%s %d\n", list[best].name, list[best].qi);
    return 0;
}
```

출력은 `dohwa 75`입니다. `list[i]`가 구조체 하나이므로 그 뒤에 점과 멤버를 적습니다. `list.qi[i]`가 아닙니다.

이름과 내공이 한 칸에 들어 있으니 자리를 바꿀 때도 함께 움직입니다. `struct Disciple held = list[0];`처럼 묶음 하나를 통째로 담아 두고 맞바꾸면 됩니다. 이름 배열과 내공 배열을 따로 두었을 때처럼 한쪽만 옮기는 실수가 생기지 않습니다.

## 칸을 고칠 때

`struct Disciple now = list[i];`라고 쓰면 칸의 **사본**이 생깁니다. `now.qi`를 고쳐도 명부는 그대로입니다. 명부를 고치려면 `list[i].qi += 5;`처럼 바로 쓰거나 칸의 주소를 잡습니다.

```c
#include <stdio.h>

struct Disciple {
    char name[20];
    int qi;
};

int main(void) {
    struct Disciple list[2] = {
        {"mubaek", 40},
        {"seol", 60},
    };
    for (struct Disciple *p = list; p < list + 2; p++) {
        p->qi += 5;
    }
    printf("%d %d\n", list[0].qi, list[1].qi);
    return 0;
}
```

출력은 `45 65`입니다. 11장에서 배운 대로 포인터의 한 걸음은 한 칸, 곧 구조체 하나입니다.

## typedef

`struct Disciple`을 거듭 적기가 번거로우면 `typedef`로 형에 짧은 이름을 붙입니다.

```c
#include <stdio.h>

typedef struct {
    int x;
    int y;
} Spot;

typedef struct {
    Spot from;
    Spot to;
} Path;

int main(void) {
    Path road = {{1, 2}, {6, 4}};
    road.to.x += 1;
    printf("%d\n", road.to.x - road.from.x);
    return 0;
}
```

출력은 `6`입니다. 닫는 중괄호 뒤의 `Spot`은 변수가 아니라 **새로 붙인 형의 이름**입니다. 그 뒤로는 `struct` 없이 `Spot`이라고만 적습니다. 구조체 안에 구조체를 넣을 수도 있고, 그때는 점을 이어 씁니다.

- `typedef int Qi;`처럼 다른 형에도 쓸 수 있습니다. 새 형이 생기는 것이 아니라 `int`의 별명이 하나 느는 것입니다.
- `typedef` 없이 `struct Disciple`로 정의했다면 `Disciple hero;`라고 쓸 수 없습니다. `struct`를 함께 적어야 합니다.

두 방식 가운데 무엇을 써도 됩니다. 한 프로그램 안에서는 하나로 맞추십시오.
