# 첫 벡터

`std::vector`는 크기가 늘어나는 배열입니다. `push_back`으로 값을 하나 더 넣고, `size`로 값이 몇 개인지 봅니다. 첫 값은 `v[0]`입니다.

```cpp
#include <iostream>
#include <vector>

int main() {
  std::vector<int> v;
  v.push_back(7);
  std::cout << v.size() << "\n";
}
```
