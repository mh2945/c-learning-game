# 그대로 담기와 인자

`fprintf`는 수를 글자로 바꾸어 적습니다. **`fwrite`**는 메모리의 바이트를 그대로 적고, **`fread`**는 그대로 읽어 옵니다. 방식에는 `b`를 붙입니다.

```c
#include <stdio.h>

int main(void) {
    int floors[3] = {120000, 7, 30};
    FILE *out = fopen("floors.bin", "wb");
    if (out == NULL) {
        return 1;
    }
    fwrite(floors, sizeof(floors[0]), 3, out);
    fclose(out);

    FILE *in = fopen("floors.bin", "rb");
    if (in == NULL) {
        return 1;
    }
    int one;
    fseek(in, 2 * sizeof(int), SEEK_SET);
    if (fread(&one, sizeof(one), 1, in) == 1) {
        printf("%d\n", one);
    }
    fclose(in);
    return 0;
}
```

`30`이 찍힙니다. 두 함수에는 **주소, 하나의 크기, 개수, 파일**을 차례로 넘깁니다. 내놓는 값은 실제로 옮긴 개수이므로, 바란 수보다 적으면 끝이거나 오류입니다.

수마다 4바이트로 크기가 같으므로 `fseek(파일, 바이트 수, SEEK_SET)`으로 처음부터 몇 바이트 떨어진 곳으로 바로 갈 수 있습니다. 구조체도 통째로 담을 수 있지만, 안에 든 포인터는 주소만 남으므로 담아도 소용없습니다.

글로 적은 파일은 사람이 읽고 고치기 쉽습니다. 이진 파일은 빠르고 자리를 찾기 쉽지만, 수의 크기나 바이트의 차례가 다른 컴퓨터에서는 다르게 읽힐 수 있습니다.

## 명령줄 인자

프로그램을 시작하면서 낱말을 건넬 수 있습니다. 아래 첫 줄의 주석은 `./main wind 5`라고 실행했다는 표시입니다.

```c
// $ ./main wind 5
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    if (argc != 3) {
        fprintf(stderr, "%s 이름 층\n", argv[0]);
        return 1;
    }
    int floor = (int)strtol(argv[2], NULL, 10);
    printf("%d %s %d\n", argc, argv[1], floor + 1);
    return 0;
}
```

`3 wind 6`이 찍힙니다.

- `argc`는 낱말의 수입니다. 프로그램의 이름도 셉니다.
- `argv[0]`은 프로그램의 이름, `argv[1]`부터가 건넨 낱말입니다.
- 모두 **문자열**이므로 수로 쓰려면 `strtol`로 바꿉니다.

`argv[argc]`는 `NULL`입니다. 낱말이 모자라면 `argv[1]`이 `NULL`일 수 있으므로 `argc`부터 확인하십시오.
