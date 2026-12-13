# 노드를 빌려 잇기

몇 개가 들어올지 모르면 노드를 `malloc`으로 하나씩 빌려 잇습니다.

```c
#include <stdio.h>
#include <stdlib.h>

struct Node {
    int value;
    struct Node *next;
};

// 맨 앞에 넣고 새 머리를 내놓는다.
struct Node *pushFront(struct Node *head, int value) {
    struct Node *fresh = malloc(sizeof(struct Node));
    if (fresh == NULL) {
        return head;
    }
    fresh->value = value;
    fresh->next = head;
    return fresh;
}

void freeAll(struct Node *head) {
    while (head != NULL) {
        struct Node *rest = head->next;
        free(head);
        head = rest;
    }
}

int main(void) {
    struct Node *head = NULL;
    for (int i = 1; i <= 3; i++) {
        head = pushFront(head, i * 10);
    }
    struct Node *p = head;
    while (p != NULL) {
        printf("%d ", p->value);
        p = p->next;
    }
    printf("\n");
    freeAll(head);
    return 0;
}
```

늘 맨 앞에 넣었으므로 `30 20 10`이 찍힙니다.

## 맨 앞에 넣기

새 노드가 옛 머리를 가리키게 하고, 새 노드를 머리로 삼습니다. 함수가 받은 `head`는 사본이므로 새 머리를 **내놓고**, 부르는 쪽이 `head = pushFront(…)`로 받습니다. 받지 않으면 새 노드를 잃습니다.

머리의 주소를 넘기는 방법도 있습니다. `void pushFront(struct Node **head, int value)`로 받아 `*head = fresh;`로 고치고, `pushFront(&head, 10)`으로 부릅니다.

## 맨 뒤와 가운데

맨 뒤에 이으려면 **마지막 노드에 서야** 합니다. 그래서 이때만 `p->next != NULL`로 건너갑니다.

```text
fresh->next = NULL;   // 새 노드가 끝이 된다
while (p->next != NULL) {
    p = p->next;
}
p->next = fresh;
```

빈 리스트에는 마지막 노드가 없으므로 `head = fresh;`로 따로 다룹니다.

노드 `at`의 바로 뒤에 끼울 때는 순서가 중요합니다.

```text
fresh->next = at->next;   // 먼저 뒤를 잇고
at->next = fresh;         // 그다음 앞을 잇는다
```

거꾸로 하면 뒤쪽의 주소를 잃고, 새 노드가 자기 자신을 가리키게 됩니다.

## 모두 돌려주기

노드마다 빌렸으니 노드마다 돌려줍니다. `free(head)`만 부르면 첫 노드만 돌려주고 나머지는 누수가 됩니다. 돌려준 노드의 `next`는 읽을 수 없으므로, `freeAll`처럼 `free`를 부르기 **전에** 다음 주소를 적어 둡니다.
