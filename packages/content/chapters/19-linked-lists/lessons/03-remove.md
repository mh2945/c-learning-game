# 빼기, 스택과 큐

노드를 빼려면 **앞 노드**가 뒤 노드를 가리키게 합니다. 리스트는 앞으로만 갈 수 있으므로 건너갈 때마다 앞 노드를 기억해 둡니다.

```c
#include <stdio.h>
#include <stdlib.h>

struct Node {
    int value;
    struct Node *next;
};

// value를 담은 첫 노드를 빼고 새 머리를 내놓는다.
struct Node *drop(struct Node *head, int value) {
    struct Node *prev = NULL;
    struct Node *p = head;
    while (p != NULL && p->value != value) {
        prev = p;
        p = p->next;
    }
    if (p == NULL) {
        return head;
    }
    if (prev == NULL) {
        head = p->next;
    } else {
        prev->next = p->next;
    }
    free(p);
    return head;
}

int main(void) {
    struct Node *head = NULL;
    for (int i = 3; i >= 1; i--) {
        struct Node *one = malloc(sizeof(struct Node));
        if (one != NULL) {
            one->value = i * 10;
            one->next = head;
            head = one;
        }
    }
    head = drop(head, 20);
    while (head != NULL) {
        printf("%d ", head->value);
        head = drop(head, head->value);
    }
    printf("\n");
    return 0;
}
```

`10 30`이 찍힙니다. 세 가지 경우를 따로 봅니다.

- 찾지 못했으면 아무것도 빼지 않습니다.
- 첫 노드면 앞 노드가 없으므로 `head`를 옮깁니다.
- 그 밖에는 `prev->next = p->next;`로 건너뛰게 합니다.

`free(p)`는 `p->next`를 읽은 **다음**입니다.

## 스택

맨 앞에 넣고 맨 앞에서 빼면 **나중에 넣은 것이 먼저** 나옵니다. 이것이 **스택**입니다. 되돌리기처럼 가장 최근 일부터 거꾸로 풀 때 씁니다. 14장의 호출 스택도 나중에 부른 함수가 먼저 끝나는 같은 모양입니다.

## 큐

맨 뒤에 넣고 맨 앞에서 빼면 **먼저 넣은 것이 먼저** 나옵니다. 줄 서기와 같은 **큐**입니다. 넣을 때마다 끝까지 걸어가지 않도록 마지막 노드의 주소 `tail`도 적어 둡니다.

```text
fresh->next = NULL;   // 새 노드가 끝이 된다
if (tail == NULL) {
    head = fresh;
} else {
    tail->next = fresh;
}
tail = fresh;
```

하나 남은 노드를 빼서 `head`가 `NULL`이 되면 `tail`도 `NULL`로 바꿔야 합니다. 잊으면 이미 돌려준 노드의 뒤에 이으려 하게 됩니다.
