# 읽기만 하는 함수와 나

멤버 함수에는 객체를 바꾸는 것과 읽기만 하는 것이 있습니다. 읽기만 하는 함수는 괄호 뒤에 `const`를 붙여 **바꾸지 않겠다고 약속**합니다.

```cpp
#include <iostream>

class Blade {
public:
    void forge(int n) {
        power_ += n;
    }
    int power() const {
        return power_;
    }

private:
    int power_ = 10;
};

void show(const Blade &blade) {
    std::cout << blade.power() << '\n';
}

int main() {
    Blade neon;
    neon.forge(25);
    show(neon);
    return 0;
}
```

`35`가 찍힙니다.

- `const` 멤버 함수 안에서 멤버 변수를 고치면 컴파일 오류입니다.
- `const` 객체와 `const` 참조로는 **`const` 멤버 함수만** 부를 수 있습니다. `show`에서 `blade.forge(1)`은 컴파일 오류입니다.
- `power`에서 `const`를 빼면 `show`의 `blade.power()`도 컴파일 오류입니다. 실제로 바꾸지 않아도 소용없습니다. 컴파일러는 약속을 봅니다.
- 몸을 밖에 적을 때는 선언과 정의 **양쪽에** `const`를 적습니다.

바꾸지 않는 멤버 함수에는 늘 `const`를 붙이십시오. 앞 레슨의 `light()`와 `coins()`에도 붙이는 것이 맞습니다. 그래야 `const Blade relic;`처럼 처음부터 바꾸지 않을 객체에도 쓸 수 있습니다. `const` 참조로 받은 벡터에서 `size()`를 부를 수 있었던 것도 `size`가 `const` 멤버 함수이기 때문입니다.

## 나를 가리키는 this

멤버 함수 안에서 `this`는 **점 앞에 온 객체의 주소**입니다. `power_`라고만 적어도 컴파일러는 `this->power_`로 읽습니다. 그래서 보통은 적지 않습니다. 직접 적는 때는 주로 둘입니다.

하나는 매개변수의 이름이 멤버와 같을 때입니다. 이름만 적으면 **매개변수**입니다. 멤버는 `this->`로 부릅니다.

```cpp
#include <iostream>
#include <string>

struct Guest {
    std::string name = "손님";

    void rename(const std::string &name) {
        this->name = name;
    }
};

int main() {
    Guest guest;
    guest.rename("neon");
    std::cout << guest.name << '\n';
    return 0;
}
```

`neon`이 찍힙니다.

## 나를 돌려주어 이어 부르기

다른 하나는 **자기 자신을 돌려줄 때**입니다. `this`는 주소이므로 별표를 붙인 `*this`가 객체입니다.

```cpp
#include <iostream>

class Combo {
public:
    Combo &hit(int n) {
        total_ += n;
        return *this;
    }
    int total() const {
        return total_;
    }

private:
    int total_ = 0;
};

int main() {
    Combo combo;
    combo.hit(3).hit(4).hit(5);
    std::cout << combo.total() << '\n';
    return 0;
}
```

`12`가 찍힙니다. `combo.hit(3)`이 `combo`의 별명을 돌려주므로, 뒤의 `.hit(4)`도 `combo`가 합니다. `std::cout << a << b`가 이어지는 것도 `<<`가 흐름을 다시 돌려주기 때문입니다.

돌려주는 형에서 `&`를 빠뜨려 `Combo hit(int n)`이라고 적으면 **사본**을 돌려줍니다. 첫 타격만 `combo`에 들어가고 나머지는 사본에 들어가, `3`이 찍힙니다. 오류도 경고도 없으니 조심하십시오.
