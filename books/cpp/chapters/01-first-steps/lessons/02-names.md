# 이름에도 집이 있다

여러 사람이 만든 코드를 합치면 이름이 겹칩니다. 무당도 소림도 타격 함수를 `strike`라고 불렀다면, C에서는 같은 함수를 두 번 정의했다는 오류가 납니다. C++은 이름에 집을 지어 줍니다. **이름 공간**(namespace)입니다.

```cpp
#include <iostream>

namespace mudang {
int power = 30;

int strike(int n) {
    return power + n * 3;
}
}

namespace sorim {
int power = 50;

int strike(int n) {
    return power + n;
}
}

int main() {
    std::cout << mudang::strike(5) << '\n';
    std::cout << sorim::strike(5) << '\n';
    return 0;
}
```

`45`와 `55`가 찍힙니다. `::`의 왼쪽이 집이고 오른쪽이 그 집에 사는 이름입니다. `mudang::strike`는 "무당의 `strike`"입니다. 집 안에서는 같은 집의 이름을 그냥 부릅니다. 그래서 두 `strike`는 저마다 제 집의 `power`를 씁니다.

`std::cout`의 `std`도 이름 공간입니다. 표준 라이브러리의 이름은 모두 이 집에 삽니다.

## using으로 줄여 부르기

집 이름을 매번 적기 번거로우면 이름 하나를 데려올 수 있습니다.

```cpp
#include <iostream>

namespace sorim {
int guard(int n) {
    return n / 2;
}
}

int main() {
    using sorim::guard;
    std::cout << guard(9) << '\n';
    return 0;
}
```

`4`가 찍힙니다. `using sorim::guard;`는 그 이름 하나만 데려옵니다.

`using namespace sorim;`은 집 안의 이름을 통째로 보이게 합니다. 편해 보이지만 위험합니다. 내 이름과 겹치면 어느 쪽인지 모른다는 오류가 나거나, 더 나쁘게는 오류 없이 **남의 함수가 불립니다.**

```cpp
#include <iostream>

namespace workshop {
double weigh(double stones) {
    return stones * 100;
}
}

int weigh(int stones) {
    return stones;
}

using namespace workshop;

int main() {
    std::cout << weigh(3) << ' ' << weigh(3.5) << '\n';
    return 0;
}
```

`3 350`이 찍힙니다. C++에서는 이름이 같아도 받는 형이 다르면 함수를 따로 둘 수 있습니다(2장에서 자세히 배웁니다). 내 `weigh`는 `int`를 받고 공방의 `weigh`는 `double`을 받습니다. `3.5`에는 공방 쪽이 더 잘 맞으므로 말없이 그쪽이 불립니다. 다른 책에서 `using namespace std;`를 자주 보겠지만, 이 책은 `std::`를 붙여 씁니다.

## 바깥의 이름 부르기

함수 안에서 바깥 변수와 같은 이름을 선언하면 안쪽 이름이 가립니다. C와 같습니다. C++에서는 앞에 아무 집도 적지 않은 `::`로 맨 바깥의 이름을 부를 수 있습니다.

```cpp
#include <iostream>

int lamps = 100;

int main() {
    int lamps = 7;
    std::cout << lamps << ' ' << ::lamps << '\n';
    return 0;
}
```

`7 100`이 찍힙니다.
