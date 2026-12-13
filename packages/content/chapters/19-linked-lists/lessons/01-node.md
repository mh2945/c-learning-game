# 다음을 가리키기

배열은 칸이 나란히 붙어 있어서, 가운데에 하나를 끼우려면 뒤를 모두 밀어야 합니다. **연결 리스트**는 값마다 구조체를 따로 두고, 다음 것이 어디 있는지를 포인터로 적어 둡니다. 이 구조체 하나를 **노드**라고 합니다.

```c
#include <stdio.h>

struct Node {
    int value;
    struct Node *next;
};

int main(void) {
    struct Node third = {30, NULL};
    struct Node second = {20, &third};
    struct Node first = {10, &second};
    struct Node *head = &first;
    struct Node *p = head;
    while (p != NULL) {
        printf("%d ", p->value);
        p = p->next;
    }
    printf("\n");
    return 0;
}
```

`10 20 30`이 찍힙니다.

## 자기와 같은 형을 가리키는 멤버

`struct Node *next;`는 같은 형의 다른 노드를 가리키는 포인터입니다. 별표를 빼고 `struct Node next;`라고 쓰면 구조체 안에 자기 자신을 통째로 넣으려는 것이라 컴파일 오류가 납니다. 포인터는 무엇을 가리키든 크기가 정해져 있으므로 괜찮습니다.

`typedef`로 이름을 붙이더라도 멤버를 적는 자리에서는 아직 그 이름이 없습니다. 거기서는 `struct Node *next;`라고 적어야 합니다.

## 머리와 끝

- **머리** `head`는 첫 노드의 주소입니다. 이것만 알면 나머지를 모두 찾아갈 수 있습니다. 거꾸로 머리를 잃으면 전부 잃습니다.
- 마지막 노드의 `next`는 `NULL`입니다. 이것이 끝이라는 표시입니다. 잊으면 끝을 모르고 엉뚱한 주소를 따라갑니다.
- 노드가 하나도 없는 빈 리스트는 `head`가 `NULL`입니다.

## 따라가기

`p = p->next`가 다음 노드로 건너가는 걸음입니다. 노드가 메모리에 차례대로 나란히 놓인다는 보장이 없으므로 `p++`로는 다음 노드에 갈 수 없습니다.

반복 조건은 `p != NULL`입니다. `p->next != NULL`이라고 쓰면 마지막 노드에서 멈추어 그 값을 보지 못하고, 빈 리스트에서는 `NULL`을 따라가다 멈춥니다.

배열은 `a[2]`로 셋째 칸에 바로 가지만, 리스트는 머리에서 두 번 건너가야 합니다. 그 대신 넣고 빼는 일이 쉽습니다.
