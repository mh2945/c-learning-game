# 참, 추론, 없음

## 참과 거짓에는 bool

C언어 비급서에서는 참과 거짓을 `int`로 나타냈습니다. C++에서는 그 일만 맡는 형 `bool`을 씁니다. 값은 `true`와 `false` 둘뿐입니다.

```cpp
#include <iostream>

bool isOpen(int hour) {
    return hour >= 6 && hour < 18;
}

int main() {
    bool now = isOpen(9);
    std::cout << now << ' ' << isOpen(20) << '\n';
    std::cout << std::boolalpha << now;
    std::cout << ' ' << !now << '\n';
    return 0;
}
```

`1 0`과 `true false`가 찍힙니다. `bool`은 보통 `1`과 `0`으로 찍히고, `std::boolalpha`를 흘려보낸 뒤로는 글자로 찍힙니다.

`bool`에 수를 넣으면 `0`만 `false`이고 나머지는 모두 `true`가 됩니다. `bool lit = 5;`라고 써도 `lit`에는 5가 아니라 `true`가 남습니다.

거꾸로 `bool`을 더할 때는 `int`의 1과 0으로 바뀝니다. `true + true`는 2입니다. 하지만 그 2를 다시 `bool`에 담으면 `true`, 곧 1이 됩니다. 개수를 `bool` 변수로 세면 1에서 멈추는 까닭입니다.

## 형을 맡기는 auto

`auto`로 선언하면 컴파일러가 처음 넣는 값을 보고 형을 정합니다.

```cpp
#include <iostream>

int main() {
    auto count = 7;
    auto half = count / 2;
    auto exact = count / 2.0;
    std::cout << half << ' ' << exact << '\n';
    return 0;
}
```

`3 3.5`가 찍힙니다. `half`는 정수끼리 나눈 값이라 `int`이고, `exact`는 `double`입니다.

- 처음 값이 있어야 합니다. `auto n;`은 컴파일 오류입니다.
- 형은 **한 번 정해지면 바뀌지 않습니다.** `count`에 나중에 `4.9`를 넣으면 `4`만 남습니다.
- 계산을 대신해 주지는 않습니다. 정수끼리 나누면 `auto`로 받아도 소수점 아래는 이미 없습니다.

## 없음에는 nullptr

아무것도 가리키지 않는 포인터를 C에서는 `NULL`로 적었습니다. C++에서는 `nullptr`로 적습니다.

```cpp
#include <iostream>

const int *findDim(const int *lamps, int n, int limit) {
    for (int i = 0; i < n; i++) {
        if (lamps[i] < limit) {
            return &lamps[i];
        }
    }
    return nullptr;
}

int main() {
    int lamps[4] = {9, 4, 7, 2};
    const int *dim = findDim(lamps, 4, 5);
    if (dim != nullptr) {
        std::cout << *dim << '\n';
    }
    if (findDim(lamps, 4, 1) == nullptr) {
        std::cout << "없음\n";
    }
    return 0;
}
```

`4`와 `없음`이 찍힙니다. `nullptr`는 포인터에만 넣을 수 있습니다. `int n = nullptr;`는 컴파일 오류입니다. C++에서 `NULL`을 쓰면 `int n = NULL;`이 오류 없이 지나가서, 주소와 수를 헷갈린 실수를 잡지 못합니다.

쓰기 전에 살피는 버릇은 C와 같습니다. `nullptr`가 가리키는 곳에는 아무것도 없으므로, `*`를 붙여 읽는 것은 미정의 동작입니다. 이 게임에서는 프로그램이 멈춥니다.
