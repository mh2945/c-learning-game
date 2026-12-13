# 이름 붙은 선택지

문은 닫혀 있거나, 열려 있거나, 잠겨 있습니다. 이것을 0, 1, 2로 적어 두면 며칠 뒤에는 2가 무엇이었는지 잊어버립니다. **열거형**은 정해진 몇 가지 가운데 하나를 뜻하는 값에 이름을 붙이는 방법입니다.

```c
#include <stdio.h>

enum Gate { SHUT, OPEN, LOCKED };

int main(void) {
    enum Gate gate = SHUT;
    if (gate == SHUT) {
        gate = LOCKED;
    }
    printf("%d %d\n", gate, OPEN);
    return 0;
}
```

출력은 `2 1`입니다.

## 이름과 값

`enum Gate { SHUT, OPEN, LOCKED };`는 `enum Gate`라는 형과 이름 세 개를 만듭니다. 구조체처럼 끝에 세미콜론이 필요합니다.

- 이름은 정수 상수입니다. 첫 이름이 0이고 하나씩 커집니다.
- `{ LOW = 10, MID, HIGH = 50 }`처럼 값을 정할 수도 있습니다. 적지 않은 이름은 바로 앞의 값보다 1 큽니다. `MID`는 11입니다.
- 상수이므로 `OPEN = 5;`처럼 대입할 수 없습니다.
- 관례로 대문자로 씁니다. 같은 곳에서 보이는 열거형끼리는 이름이 겹칠 수 없습니다.

`printf`는 이름을 찍어 주지 않습니다. `%d`로 찍으면 수가 나옵니다. 이름을 보여 주려면 값마다 문자열을 정해 주어야 합니다.

## switch와 함께

열거형은 `switch`와 잘 어울립니다.

```c
#include <stdio.h>

enum Gate { SHUT, OPEN, LOCKED };

const char *nameOf(enum Gate gate) {
    switch (gate) {
    case SHUT:
        return "닫힘";
    case OPEN:
        return "열림";
    case LOCKED:
        return "잠김";
    }
    return "알 수 없음";
}

int main(void) {
    for (int i = SHUT; i <= LOCKED; i++) {
        printf("%d %s\n", i, nameOf(i));
    }
    return 0;
}
```

`0 닫힘`, `1 열림`, `2 잠김`이 찍힙니다. `default`를 쓰지 않은 까닭이 있습니다. `case LOCKED`를 빠뜨리면 컴파일러가 `enumeration value 'LOCKED' not handled in switch`라고 경고해 줍니다. 나중에 이름을 하나 더 만들었을 때 고쳐야 할 곳을 찾아 주는 셈입니다. `default`가 있으면 이 경고는 나오지 않습니다.

## 믿지 말아야 할 것

C의 열거형은 정수와 거의 같습니다. `gate = 7;`이라고 써도 컴파일러는 막지 않습니다. 입력에서 받은 수를 열거형에 넣을 때는 이름이 있는 값인지 먼저 확인하십시오. 위의 `nameOf`가 마지막에 `"알 수 없음"`을 돌려주는 것도 이 때문입니다.
