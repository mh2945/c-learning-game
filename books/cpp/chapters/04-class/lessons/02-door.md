# 열린 문과 닫힌 문

밝기는 0에서 100 사이여야 한다고 합시다. `light`를 누구나 고칠 수 있으면, 어느 날 -50이 들어 있어도 누가 그랬는지 알 길이 없습니다. 클래스는 속을 **닫을** 수 있습니다.

```cpp
#include <iostream>

class Lamp {
public:
    void set(int n) {
        if (n < 0) {
            n = 0;
        }
        if (n > 100) {
            n = 100;
        }
        light_ = n;
    }
    int light() {
        return light_;
    }

private:
    int light_ = 0;
};

int main() {
    Lamp gate;
    gate.set(250);
    std::cout << gate.light() << '\n';
    gate.set(-3);
    std::cout << gate.light() << '\n';
    return 0;
}
```

`100`과 `0`이 찍힙니다.

- `public:` 아래의 것은 누구나 씁니다.
- `private:` 아래의 것은 **그 클래스의 멤버 함수만** 씁니다. `main`에서 `gate.light_ = 250;`이라고 적으면 컴파일 오류입니다. 읽기만 해도 오류입니다.
- `set`은 **아래에** 적은 `light_`를 씁니다. 멤버 함수의 몸은 클래스를 끝까지 읽은 다음에 풀이하므로, 클래스 안에서는 적은 차례가 상관없습니다.
- 문은 객체마다가 아니라 클래스마다 있습니다. 그래서 `Lamp`의 멤버 함수는 다른 `Lamp`의 `light_`도 볼 수 있습니다.
- 이름 끝의 `_`는 문법이 아니라 흔한 약속입니다. 속에 둔 변수임을 알리고, 함수 이름 `light`와 겹치지 않게 합니다.

## class와 struct

둘은 거의 같습니다. 아무것도 적지 않았을 때 `struct`는 `public`이고 `class`는 `private`입니다. 보통 값만 묶을 때는 `struct`, 속을 닫을 때는 `class`를 씁니다. `class`에 `public:`을 빠뜨리면 멤버 함수까지 닫혀서 아무도 부르지 못합니다.

속을 닫으면 밖에서 `Lamp gate = {40};`처럼 값을 넣어 만들 수도 없습니다. 첫 값은 클래스 안에 적으십시오. 만드는 쪽에서 정하는 법은 다음 장에서 배웁니다.

## 닫는 까닭은 약속입니다

숨기려고 닫는 것이 아닙니다. **약속을 지키려고** 닫습니다. 위의 등은 "밝기는 언제나 0에서 100 사이"라고 약속합니다. 값을 바꾸는 길이 멤버 함수뿐이고 그 함수들이 모두 약속을 지키면, 프로그램이 아무리 길어도 약속은 깨지지 않습니다. 이번에는 돈주머니, 전대를 만들어 봅시다.

```cpp
#include <iostream>

class Purse {
public:
    void earn(int n) {
        if (n > 0) {
            coins_ += n;
        }
    }
    bool pay(int price) {
        if (price < 0 || price > coins_) {
            return false;
        }
        coins_ -= price;
        return true;
    }
    int coins() {
        return coins_;
    }

private:
    int coins_ = 0;
};

int main() {
    Purse purse;
    purse.earn(50);
    bool sword = purse.pay(70);
    bool tea = purse.pay(8);
    std::cout << sword << ' ' << tea << ' ';
    std::cout << purse.coins() << '\n';
    return 0;
}
```

`0 1 42`가 찍힙니다. 전대의 약속은 "돈은 0보다 적어지지 않는다"입니다. `pay`는 먼저 살피고, 안 되면 **아무것도 바꾸지 않고** `false`로 알립니다.

- 멤버 함수 하나라도 살피기를 빠뜨리면 거기가 구멍입니다. 값을 바꾸는 함수마다 약속을 확인하십시오.
- 아무 값이나 넣는 `setCoins(int n)`을 열어 두면 문을 닫은 뜻이 없습니다. `earn`과 `pay`처럼 **할 일**로 이름을 지으십시오.

`std::vector`도 그렇게 만들었습니다. `size()`는 묻기만 하고, 든 값의 수를 바꾸려면 `push_back`이나 `pop_back` 같은 멤버 함수를 거쳐야 합니다. 그래서 크기와 든 값의 수가 어긋나지 않습니다.
