# 자라는 배열

몇 개가 들어올지 끝까지 모를 때도 있습니다. 조금만 빌려 시작하고, 칸이 차면 더 큰 자리로 옮기면 됩니다. 옮기는 일은 `realloc`이 해 줍니다.

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int cap = 2;
    int count = 0;
    int *cells = malloc(cap * sizeof(int));
    if (cells == NULL) {
        return 1;
    }
    for (int value = 10; value <= 50; value += 10) {
        if (count == cap) {
            int size = 2 * cap * sizeof(int);
            int *more = realloc(cells, size);
            if (more == NULL) {
                free(cells);
                return 1;
            }
            cells = more;
            cap *= 2;
        }
        cells[count] = value;
        count++;
    }
    printf("%d칸 중 %d칸\n", cap, count);
    printf("%d %d\n", cells[0], cells[4]);
    free(cells);
    return 0;
}
```

`8칸 중 5칸`과 `10 50`이 찍힙니다. 두 칸에서 시작해 4칸, 8칸으로 두 번 자랐습니다.

## realloc

`realloc(옛 주소, 새 바이트 수)`는 크기를 바꾼 메모리의 주소를 돌려줍니다.

- 들어 있던 값은 그대로입니다. 새로 늘어난 칸에는 무엇이 들어 있을지 모릅니다.
- 성공하면 **옛 주소는 이미 돌려준 것**입니다. 그 자리에서 늘어났을 수도 있고 다른 곳으로 옮겨졌을 수도 있지만, 어느 쪽이든 옛 포인터를 쓰거나 `free`하면 안 됩니다.
- 실패하면 `NULL`을 돌려주고 옛 메모리는 그대로 둡니다.

그래서 `cells = realloc(cells, size);`라고 바로 덮어쓰지 않습니다. 실패하면 `cells`가 `NULL`이 되어 옛 주소를 잃기 때문입니다. 위처럼 새 변수로 받아 확인한 뒤에 옮기십시오.

한 칸씩 늘리면 칸이 하나 늘 때마다 모두 옮겨야 할 수 있습니다. 찰 때마다 **두 배**로 늘리면 옮기는 횟수가 훨씬 적습니다.

## 글을 꼭 맞게 담기

문자열도 길이를 잰 뒤에 빌리면 짧든 길든 꼭 맞게 담을 수 있습니다.

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// text의 사본을 새로 빌린 메모리에 담아 내놓는다.
// 받은 쪽이 free로 돌려주어야 한다.
char *copyText(const char *text) {
    char *copy = malloc(strlen(text) + 1);
    if (copy != NULL) {
        strcpy(copy, text);
    }
    return copy;
}

int main(void) {
    char word[20] = "mubaek";
    char *kept = copyText(word);
    if (kept == NULL) {
        return 1;
    }
    strcpy(word, "seol");
    printf("%s %s\n", word, kept);
    free(kept);
    return 0;
}
```

출력은 `seol mubaek`입니다. `kept`는 제 자리가 따로 있으므로 `word`를 고쳐도 그대로입니다. `strlen`은 널 문자를 세지 않으므로 `+ 1`을 잊지 마십시오.

구조체의 멤버가 이렇게 빌린 글을 가리킬 수도 있습니다. 그 구조체도 빌린 것이라면 **안쪽부터** 돌려줍니다.

```text
free(who->name);
free(who);
```

순서를 바꾸면 이미 돌려준 구조체에서 `name`을 읽게 됩니다.
