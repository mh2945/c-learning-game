# 빌린 것을 돌려주기

함수는 값이 아니라 참조를 돌려줄 수도 있습니다. 반환형에 `&`를 붙입니다.

```cpp
#include <iostream>

int &strongest(int *power, int n) {
    int at = 0;
    for (int i = 1; i < n; i++) {
        if (power[i] > power[at]) {
            at = i;
        }
    }
    return power[at];
}

int main() {
    int power[3] = {4, 9, 6};
    strongest(power, 3) = 1;
    for (int i = 0; i < 3; i++) {
        std::cout << power[i] << ' ';
    }
    std::cout << '\n';
    return 0;
}
```

`4 1 6`이 찍힙니다. `strongest(power, 3)`은 `power[1]`의 별명입니다. 그래서 부른 자리에 값을 넣으면 배열이 바뀝니다. 반환형이 그냥 `int`라면 돌아오는 것은 사본이고, 거기에 값을 넣는 줄은 컴파일 오류입니다.

## 받는 쪽도 정해야 한다

참조를 돌려받아도, 보통 변수에 담으면 그 순간 **복사**됩니다.

```cpp
#include <iostream>

int &first(int *power) {
    return power[0];
}

int main() {
    int power[2] = {7, 5};
    int copy = first(power);
    int &alias = first(power);
    copy += 10;
    alias += 1;
    std::cout << copy << ' ' << power[0] << '\n';
    return 0;
}
```

`17 8`이 찍힙니다. `copy`는 제 값을 따로 지닌 변수라서 더한 10이 배열에 닿지 않습니다. `alias`는 `power[0]`의 별명이라서 더한 1이 배열에 남습니다. `alias`처럼 받는 쪽에도 `&`를 붙여야 별명이 이어집니다. `auto`도 마찬가지입니다. `auto copy`는 사본이고 `auto &alias`라고 적어야 별명입니다.

## 사라진 변수의 별명

지역 변수는 함수가 끝나면 사라집니다. 그 변수의 참조를 돌려주면 **주인 없는 별명**만 남습니다.

예를 들어 `int &pick()` 안에서 `int found = 7;`을 선언하고 `return found;`라고 적으면, 컴파일러는 경고만 하고 넘어갑니다. 그러나 돌려받은 별명으로 값을 읽거나 쓰는 것은 미정의 동작입니다. 이 게임에서는 사라진 변수를 읽으려 했다고 알리고 멈추지만, 다른 곳에서는 엉뚱한 값이 조용히 나오기도 합니다.

값으로 받은 매개변수도 지역 변수이므로 마찬가지입니다.

- **돌려줘도 되는 것:** `int &`로 받은 부른 쪽의 변수, 넘겨받은 배열의 원소처럼 함수가 끝나도 남아 있는 것입니다.
- **돌려주면 안 되는 것:** 함수 안에서 선언한 변수, 값으로 받은 매개변수입니다. 안에서 만든 값은 `&` 없이 **값으로** 돌려주십시오.

`const` 참조로 받은 것을 그대로 돌려줄 때도 조심하십시오. `const int &`는 `5`처럼 변수가 아닌 값도 받습니다. 그런 값은 **부른 줄이 끝날 때** 사라지므로, 돌려받은 별명을 다음 줄에서 쓰면 이미 늦습니다.
