# 제 일을 아는 구조체

C의 구조체는 값만 담았습니다. 값을 다루는 함수는 밖에 따로 있어서, 부를 때마다 구조체의 주소를 넘겼습니다. C++의 구조체는 **함수도 품습니다**.

```cpp
#include <iostream>

struct Lamp {
    int light = 0;

    void brighten(int n) {
        light += n;
    }
};

int main() {
    Lamp gate;
    Lamp yard;
    gate.brighten(30);
    yard.brighten(5);
    gate.brighten(10);
    std::cout << gate.light << ' ';
    std::cout << yard.light << '\n';
    return 0;
}
```

`40 5`가 찍힙니다.

- 안에 든 함수를 **멤버 함수**, 안에 든 변수를 **멤버 변수**라고 합니다.
- 부를 때는 `gate.brighten(30)`처럼 점으로 잇습니다. 함수 안의 `light`는 **점 앞에 온 것의** `light`입니다. 그래서 `gate`와 `yard`가 섞이지 않습니다.
- 포인터로 부를 때는 C에서 멤버를 고를 때처럼 `p->brighten(30)`입니다.
- `int light = 0;`의 0은 하나를 만들 때마다 들어가는 **첫 값**입니다. `Lamp gate = {40};`처럼 만들 때 값을 주면 0 대신 그 값이 듭니다. 첫 값을 적지 않으면 지역 변수로 만든 `Lamp`의 `light`는 값이 정해져 있지 않습니다. 넣기 전에 읽으면 미정의 동작입니다.

앞 장에서 쓴 `name.size()`도 이것입니다. `size`는 `std::string`의 멤버 함수입니다.

## 몸을 밖에 적기

함수가 길면 안에는 모양만 선언하고, 몸은 밖에 적습니다. 이때 어느 구조체의 함수인지를 `Lamp::`로 밝힙니다.

```cpp
#include <iostream>

struct Lamp {
    int light = 0;
    bool dimmer(const Lamp &other);
};

bool Lamp::dimmer(const Lamp &other) {
    return light < other.light;
}

int main() {
    Lamp gate = {40};
    Lamp yard = {5};
    if (yard.dimmer(gate)) {
        std::cout << "뜰이 더 어둡습니다\n";
    }
    return 0;
}
```

`뜰이 더 어둡습니다`가 찍힙니다. `light`는 점 앞에 온 `yard`의 것이고, `other.light`는 넘겨받은 `gate`의 것입니다.

`Lamp::`를 빠뜨리면 아무 데도 속하지 않은 새 함수가 됩니다. 그 안의 `light`가 무엇인지 알 수 없어 컴파일 오류가 납니다.

한 멤버 함수 안에서 다른 멤버 함수를 부를 때는 점 없이 이름만 적습니다. 점 앞에 온 바로 그것이 그 일도 합니다.

## 클래스와 객체

이렇게 값과 할 일을 묶은 설계도를 **클래스**라고 하고, 설계도로 만든 하나하나를 **객체**라고 합니다. `Lamp`는 클래스이고, `gate`와 `yard`는 객체입니다.
