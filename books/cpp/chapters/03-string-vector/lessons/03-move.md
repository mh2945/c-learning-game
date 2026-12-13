# 집을 옮기는 벡터

벡터의 값들은 배열처럼 **한 줄로 붙어** 있습니다. 그래서 자리가 다 차면 옆으로 늘릴 수 없습니다. 더 넓은 자리를 새로 얻어 모두 옮기고, 옛 자리는 돌려줍니다.

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> box = {1, 2, 3};
    box.reserve(4);
    box.push_back(4);
    std::cout << box.size() << '/';
    std::cout << box.capacity() << '\n';
    box.push_back(5);
    bool moved = box.capacity() > 4;
    std::cout << box.size() << ' ' << moved << '\n';
    return 0;
}
```

`4/4`와 `5 1`이 찍힙니다.

- **크기**(`size`)는 지금 든 값의 수입니다.
- **용량**(`capacity`)은 이사하지 않고 담을 수 있는 수입니다.
- `reserve(4)`는 자리만 미리 잡습니다. 크기는 그대로이므로, 잡아 둔 자리에 인덱스로 바로 넣을 수는 없습니다.

이사할 때 얼마나 넓은 자리를 얻는지는 라이브러리마다 다릅니다. 보통 몇 배로 넓혀서 이사가 잦지 않게 합니다.

## 옛 주소로 찾아가면

`int &first = box[0];`처럼 칸의 별명을 잡아 두었는데 벡터가 이사하면, 그 별명은 **옛 자리**를 가리킵니다. 옛 자리는 이미 돌려준 메모리입니다. 거기서 읽거나 쓰는 것은 미정의 동작입니다. 포인터도 똑같습니다.

무서운 점은 늘 틀리지는 않는다는 것입니다. 용량이 남아 있으면 이사하지 않으므로 멀쩡히 돕니다. 값이 많아진 어느 날에만 틀립니다.

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> box = {7, 8};
    int first = 0;
    box.push_back(9);
    box[first] += 100;
    std::cout << box[first] << '\n';
    return 0;
}
```

`107`이 찍힙니다. 별명 대신 **몇 번째인지**를 적어 두었습니다. 이사해도 차례는 바뀌지 않으므로 `box[first]`는 언제나 새 자리를 찾아갑니다.

- 별명이나 포인터는 벡터가 자라기 **전에** 다 쓰고 버리십시오. 자란 뒤에는 다시 얻으십시오.
- 범위 `for`로 훑는 동안 그 벡터에 `push_back`하지 마십시오. 훑던 자리가 사라질 수 있습니다. 넣을 것은 다른 벡터에 모았다가 끝난 뒤에 넣으십시오.
- `std::string`도 자라면서 이사합니다. 규칙이 같습니다.
