module.exports = [
  {
    slug: 'nhap-xuat-vong-lap',
    order_index: 1,
    title: '1. Nhập xuất, rẽ nhánh & vòng lặp',
    short_desc: 'Nền tảng C++17 / Python 3, tăng tốc I/O, tràn số 64-bit, điều kiện biên và mô phỏng vòng lặp.',
    complexity_notes: 'O(1) cho công thức toán trực tiếp; O(N) cho vòng lặp đơn (N ≤ 10^7 trong 1 giây với C++).',
    common_pitfalls: 'Quên dùng `long long` khi tích/tổng vượt 2×10^9; quên `ios::sync_with_stdio(false); cin.tie(nullptr);`; nhầm điều kiện biên chẵn/lẻ (như bài Watermelon W=2).',
    theory_markdown: `## 1. Tư duy nền tảng lập trình thi đấu
Trong các kỳ thi **HSG Tin học, Tin học trẻ và ICPC**, dữ liệu đầu vào thường rất lớn ($N \\le 10^5 \\dots 10^6$). Hai quy tắc sống còn ở mọi bài toán là:
1. **Tăng tốc đọc/ghi (Fast I/O)**: Tránh bị \`TLE\` đáng tiếc khi đọc hàng trăm nghìn số.
2. **Kiểm soát kiểu dữ liệu**: Luôn ước lượng giá trị lớn nhất của kết quả. Nếu vượt $2 \\times 10^9$, bắt buộc dùng \`long long\` trong C++ ($\\approx 9 \\times 10^{18}$).

### Công thức chia trần (Ceiling Division) không dùng số thực
Để tính $\\lceil a / b \\rceil$ với $a, b > 0$ nguyên dương, tuyệt đối tránh \`ceil((double)a / b)\` vì sai số dấu phẩy động khi $a > 10^{15}$. Hãy dùng:
$$\\left\\lceil \\frac{a}{b} \\right\\rceil = \\frac{a + b - 1}{b}$$`,
    cpp_template: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long n;
    if (!(cin >> n)) return 0;
    // Xử lý bài toán
    cout << n << "\\n";
    return 0;
}`,
    python_template: `import sys

def solve():
    data = sys.stdin.read().split()
    if not data:
        return
    n = int(data[0])
    print(n)

if __name__ == "__main__":
    solve()`,
  },
  {
    slug: 'so-hoc',
    order_index: 2,
    title: '2. Số học & Tổ hợp Modulo',
    short_desc: 'Ước bội, GCD/LCM, sàng nguyên tố Eratosthenes, phân tích thừa số, lũy thừa nhanh và nghịch đảo modulo.',
    complexity_notes: 'Sàng nguyên tố: O(N log log N); Euclid GCD: O(log(min(a,b))); Lũy thừa nhị phân: O(log b).',
    common_pitfalls: 'Tính `(a * b) % MOD` bị tràn `long long` nếu không ép kiểu hoặc mod trước khi nhân; quên trường hợp `0^0 = 1` trong bài Exponentiation; tính `a^(b^c) mod M` phải giảm số mũ theo `M - 1` (Định lý Fermat nhỏ).',
    theory_markdown: `## 2. Số học trong lập trình thi đấu
### Sàng Eratosthenes & Đếm ước trong $O(N \\log N)$
Để đếm số ước $d(x)$ cho mọi $1 \\le x \\le 10^6$, thay vì thử chia $\\sqrt{x}$ cho từng truy vấn, ta duyệt bội:
$$\\text{for } i = 1 \\dots M: \\quad \\text{for } j = i, 2i, 3i \\dots \\le M: \\quad cnt[j]++$$

### Lũy thừa nhị phân & Nghịch đảo Modulo
Với $M = 10^9 + 7$ là số nguyên tố:
- Lũy thừa nhanh $a^b \\bmod M$ tính trong $O(\\log b)$.
- Nghịch đảo modulo của $a$ là $a^{M-2} \\bmod M$ (theo Fermat nhỏ), giúp tính tổ hợp:
$$\\binom{n}{k} \\bmod M = n! \\times (k!)^{-1} \\times ((n-k)!)^{-1} \\bmod M$$`,
    cpp_template: `#include <bits/stdc++.h>
using namespace std;
const long long MOD = 1e9 + 7;

long long power(long long a, long long b, long long m = MOD) {
    a %= m;
    long long res = 1;
    while (b > 0) {
        if (b & 1) res = (res * a) % m;
        a = (a * a) % m;
        b >>= 1;
    }
    return res;
}`,
    python_template: `MOD = 10**9 + 7
# Python tích hợp sẵn pow(a, b, MOD) chạy O(log b) cực nhanh:
def nCr(n, r, fact, inv_fact):
    if r < 0 or r > n:
        return 0
    return fact[n] * inv_fact[r] % MOD * inv_fact[n - r] % MOD`,
  },
  {
    slug: 'xu-ly-xau',
    order_index: 3,
    title: '3. Xử lý xâu (KMP, Z-Function, Rolling Hash)',
    short_desc: 'Xâu đối xứng, tần suất ký tự, chuẩn hóa xâu, Polynomial Hash, thuật toán KMP và mảng Z.',
    complexity_notes: 'KMP / Z-function / Rolling Hash đều xử lý so khớp mẫu trong thời gian tuyến tính O(|S| + |P|).',
    common_pitfalls: 'Dùng Hash 1 modulo dễ bị test anti-hash (nên dùng 2 modulo hoặc KMP/Z); cộng nối `s = s + c` trong vòng lặp tạo độ phức tạp O(N²) thay vì `s += c`.',
    theory_markdown: `## 3. Thuật toán xử lý xâu
### Hàm tiền tố KMP ($\\pi$-array)
Với xâu $S$ độ dài $n$, $\\pi[i]$ là độ dài lớn nhất của xâu con thực sự vừa là **tiền tố** vừa là **hậu tố** (border) của $S[0 \\dots i]$.
- Tìm kiếm xâu mẫu $P$ trong văn bản $T$: ghép $P + \\text{'#'} + T$, đếm số vị trí có $\\pi[i] = |P|$.
- Liệt kê mọi độ dài border của xâu $S$: nhảy dây chuyền $k = \\pi[n-1] \\to \\pi[k-1] \\to \\dots > 0$.`,
    cpp_template: `vector<int> prefix_function(const string& s) {
    int n = (int)s.size();
    vector<int> pi(n, 0);
    for (int i = 1; i < n; i++) {
        int j = pi[i - 1];
        while (j > 0 && s[i] != s[j]) j = pi[j - 1];
        if (s[i] == s[j]) j++;
        pi[i] = j;
    }
    return pi;
}`,
    python_template: `def prefix_function(s: str) -> list[int]:
    n = len(s)
    pi = [0] * n
    for i in range(1, n):
        j = pi[i - 1]
        while j > 0 and s[i] != s[j]:
            j = pi[j - 1]
        if s[i] == s[j]:
            j += 1
        pi[i] = j
    return pi`,
  },
  {
    slug: 'mang-ma-tran',
    order_index: 4,
    title: '4. Mảng 1 chiều, 2 chiều & Ma trận',
    short_desc: 'Kỹ thuật đánh dấu tần suất, xoay ma trận, duyệt biên xoắn ốc, Kadane và biến đổi tọa độ lưới.',
    complexity_notes: 'Duyệt mảng 1D: O(N); Ma trận R×C: O(R·C).',
    common_pitfalls: 'Truy cập ngoài chỉ số mảng `a[n]` gây lỗi `RE` (Segmentation Fault); khai báo mảng cục bộ quá lớn làm tràn Stack (hãy dùng `vector` hoặc mảng toàn cục).',
    theory_markdown: `## 4. Kỹ thuật Mảng & Ma trận
- **Mảng đánh dấu / bù trừ**: Tìm phần tử còn thiếu từ $1 \\dots N$ bằng tổng $N(N+1)/2$ hoặc phép \`XOR\`.
- **Duyệt 4 hướng trên lưới**: Dùng mảng hướng \`dx = {-1, 1, 0, 0}\`, \`dy = {0, 0, -1, 1}\` giúp mã nguồn ngắn gọn, tránh sai sót khi kiểm tra biên \`0 <= nx < R && 0 <= ny < C\`.`,
    cpp_template: `const int dx[4] = {-1, 1, 0, 0};
const int dy[4] = {0, 0, -1, 1};
// Kiểm tra ô hợp lệ: 0 <= r && r < n && 0 <= c && c < m`,
    python_template: `DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]`,
  },
  {
    slug: 'sap-xep-tim-kiem-nhi-phan',
    order_index: 5,
    title: '5. Sắp xếp & Chặt nhị phân kết quả',
    short_desc: 'std::sort, lower_bound/upper_bound, tìm kiếm nhị phân và kỹ thuật chặt nhị phân trên tập đáp án đơn điệu.',
    complexity_notes: 'Sắp xếp: O(N log N); Chặt nhị phân kết quả trên đoạn [L, R]: O(f(N) · log(R - L)).',
    common_pitfalls: 'Tràn số khi tính `mid = (lo + hi) / 2` hoặc khi kiểm tra hàm `check(mid)` (ví dụ bài Factory Machines tổng sản phẩm có thể vượt `10^18` nếu không dừng cộng sớm!).',
    theory_markdown: `## 5. Chặt nhị phân kết quả (Binary Search on Answer)
Khi bài toán yêu cầu **"tìm giá trị nhỏ nhất của giá trị lớn nhất"** (Min-Max) hoặc tìm thời gian ngắn nhất để đạt chỉ tiêu $T$, hãy kiểm tra tính **đơn điệu** của hàm kiểm tra \`check(x)\`:
- Nếu \`check(x) == true\` kéo theo \`check(x + 1) == true\`, ta chặt nhị phân tìm $x$ nhỏ nhất thỏa mãn.`,
    cpp_template: `long long lo = 1, hi = 1e18, ans = hi;
while (lo <= hi) {
    long long mid = lo + (hi - lo) / 2;
    if (check(mid)) {
        ans = mid;
        hi = mid - 1;
    } else {
        lo = mid + 1;
    }
}`,
    python_template: `lo, hi = 1, 10**18
ans = hi
while lo <= hi:
    mid = (lo + hi) // 2
    if check(mid):
        ans = mid
        hi = mid - 1
    else:
        lo = mid + 1`,
  },
  {
    slug: 'hai-con-tro',
    order_index: 6,
    title: '6. Hai con trỏ & Cửa sổ trượt (Two Pointers)',
    short_desc: 'Hai con trỏ ngược chiều, cùng chiều (sliding window) duy trì đoạn con tối ưu trong O(N).',
    complexity_notes: 'Mỗi con trỏ L và R chỉ tăng tối đa N bước → Tổng độ phức tạp O(N) hoặc O(N log N) nếu kèm sắp xếp/set.',
    common_pitfalls: 'Áp dụng cửa sổ trượt tính tổng = X cho mảng có **số âm** (hai con trỏ chỉ đúng khi các phần tử dương; nếu có số âm phải dùng Prefix Sum + Map!).',
    theory_markdown: `## 6. Kỹ thuật Hai con trỏ & Cửa sổ trượt
Giả sử mảng gồm các số nguyên dương $a_1, a_2, \\dots, a_n > 0$. Khi con trỏ phải $R$ tăng, tổng đoạn $[L, R]$ tăng đơn điệu; khi tổng vượt $X$, ta nhích $L$ sang phải. Vì cả $L$ và $R$ chỉ tiến về phía trước tối đa $N$ lần, thuật toán đạt $O(N)$.`,
    cpp_template: `long long sum = 0, ans = 0;
int l = 0;
for (int r = 0; r < n; r++) {
    sum += a[r];
    while (l <= r && sum > X) sum -= a[l++];
    if (sum == X) ans++;
}`,
    python_template: `cur_sum = 0
l = 0
ans = 0
for r, val in enumerate(a):
    cur_sum += val
    while l <= r and cur_sum > X:
        cur_sum -= a[l]
        l += 1
    if cur_sum == X:
        ans += 1`,
  },
  {
    slug: 'mang-cong-don',
    order_index: 7,
    title: '7. Mảng cộng dồn 1D/2D & Mảng hiệu',
    short_desc: 'Truy vấn tổng đoạn O(1), tổng hình chữ nhật con 2D (Inclusion-Exclusion) và cập nhật đoạn bằng mảng hiệu.',
    complexity_notes: 'Tiền xử lý O(N) hoặc O(N·M); trả lời mỗi truy vấn trong O(1).',
    common_pitfalls: 'Nhầm chỉ số 0-based và 1-based trong công thức bao hàm - loại trừ 2D; quên xử lý số dư âm `(pref % n + n) % n` trong bài Subarray Divisibility.',
    theory_markdown: `## 7. Mảng cộng dồn 2 chiều & Mảng hiệu
### Tổng hình chữ nhật con $(x_1, y_1) \\to (x_2, y_2)$ (1-indexed)
Dựng $P[i][j] = a[i][j] + P[i-1][j] + P[i][j-1] - P[i-1][j-1]$. Khi đó tổng vùng con là:
$$S = P[x_2][y_2] - P[x_1-1][y_2] - P[x_2][y_1-1] + P[x_1-1][y_1-1]$$`,
    cpp_template: `// Tiền xử lý Prefix Sum 2D (1-indexed)
for (int i = 1; i <= n; i++)
    for (int j = 1; j <= m; j++)
        P[i][j] = a[i][j] + P[i-1][j] + P[i][j-1] - P[i-1][j-1];`,
    python_template: `# Truy vấn tổng hình chữ nhật (x1, y1) -> (x2, y2):
def query_rect(P, x1, y1, x2, y2):
    return P[x2][y2] - P[x1-1][y2] - P[x2][y1-1] + P[x1-1][y1-1]`,
  },
  {
    slug: 'de-quy-quay-lui',
    order_index: 8,
    title: '8. Đệ quy, Quay lui & Nhánh cận',
    short_desc: 'Sinh tập con (bitmask/đệ quy), sinh hoán vị, bài toán 8 quân hậu (N-Queens), Tháp Hà Nội, Gray Code.',
    complexity_notes: 'Tập con: O(2^N); Hoán vị: O(N!); N-Queens: giảm mạnh nhờ cắt nhánh đường chéo.',
    common_pitfalls: 'Quên hoàn tác trạng thái (`used[i] = false`) sau lời gọi đệ quy quay lui; đệ quy quá sâu gây tràn bộ nhớ stack.',
    theory_markdown: `## 8. Mô hình Quay lui (Backtracking)
Quay lui thử từng lựa chọn tại bước $k$, đánh dấu trạng thái đã dùng, gọi đệ quy bước $k+1$, và **khôi phục trạng thái** ngay khi quay lui.
- Trong bài **8 Quân hậu**, ô $(r, c)$ nằm trên đường chéo chính $r - c + N$ và đường chéo phụ $r + c$.`,
    cpp_template: `void backtrack(int r) {
    if (r == 8) { ans++; return; }
    for (int c = 0; c < 8; c++) {
        if (board[r][c] == '*' || col[c] || diag1[r - c + 8] || diag2[r + c]) continue;
        col[c] = diag1[r - c + 8] = diag2[r + c] = true;
        backtrack(r + 1);
        col[c] = diag1[r - c + 8] = diag2[r + c] = false;
    }
}`,
    python_template: `def backtrack(r):
    global ans
    if r == 8:
        ans += 1
        return
    for c in range(8):
        if board[r][c] == '*' or col[c] or d1[r - c + 8] or d2[r + c]:
            continue
        col[c] = d1[r - c + 8] = d2[r + c] = True
        backtrack(r + 1)
        col[c] = d1[r - c + 8] = d2[r + c] = False`,
  },
  {
    slug: 'tham-lam',
    order_index: 9,
    title: '9. Thuật toán Tham lam (Greedy)',
    short_desc: 'Lập lịch đoạn thẳng (Movie Festival), trung vị tối ưu khoảng cách, quét sự kiện (Sweep Line).',
    complexity_notes: 'Thường là O(N log N) do bước sắp xếp quyết định thứ tự tham lam.',
    common_pitfalls: 'Chọn tiêu chí sắp xếp sai (ví dụ bài chọn nhiều đoạn không giao nhau nhất phải sắp xếp theo **thời điểm kết thúc tăng dần**, không phải thời điểm bắt đầu!).',
    theory_markdown: `## 9. Chiến lược Tham lam kinh điển
1. **Bài toán chọn đoạn không giao nhau (Interval Scheduling)**: Sắp xếp các đoạn theo đầu mút kết thúc $R_i$ tăng dần, luôn chọn đoạn tiếp theo có $L_i \\ge R_{\\text{last}}$.
2. **Tổng khoảng cách $\\sum |a_i - x|$ nhỏ nhất**: Giá trị tối ưu chính là **trung vị (median)** $x = a_{\\lfloor n/2 \\rfloor}$ sau khi sắp xếp.`,
    cpp_template: `sort(movies.begin(), movies.end(), [](auto &a, auto &b){
    return a.second < b.second;
});
int last_end = 0, cnt = 0;
for (auto &[start, finish] : movies) {
    if (start >= last_end) { cnt++; last_end = finish; }
}`,
    python_template: `movies.sort(key=lambda x: x[1])
last_end = 0
cnt = 0
for s, e in movies:
    if s >= last_end:
        cnt += 1
        last_end = e`,
  },
  {
    slug: 'cau-truc-du-lieu-stl',
    order_index: 10,
    title: '10. Stack, Queue, Deque, Priority Queue & Set/Map',
    short_desc: 'Ngăn xếp đơn điệu (Nearest Smaller Values), hàng đợi ưu tiên, multiset chặt nhị phân và cửa sổ trượt max/min.',
    complexity_notes: 'Monotonic Stack / Deque: O(N); Set / Map / Priority Queue: O(log N) mỗi thao tác.',
    common_pitfalls: 'Dùng `unordered_map` trên Codeforces không có custom hash dễ bị hack O(N²); xóa nhầm tất cả bản sao khi gọi `multiset.erase(val)` thay vì `multiset.erase(multiset.find(val))`!',
    theory_markdown: `## 10. Ngăn xếp đơn điệu & Multiset
- **Ngăn xếp đơn điệu (Monotonic Stack)**: Tìm phần tử nhỏ hơn gần nhất bên trái của mọi $a_i$ trong $O(N)$ bằng cách loại bỏ các phần tử đỉnh ngăn xếp $\\ge a_i$.
- **Multiset trong C++**: Dùng \`ms.upper_bound(x)\` rồi lùi iterator 1 bước để tìm vé lớn nhất $\\le x$ (bài *Concert Tickets*). Nhớ xóa 1 phần tử bằng \`ms.erase(it)\`!`,
    cpp_template: `stack<int> st;
for (int i = 0; i < n; i++) {
    while (!st.empty() && a[st.top()] >= a[i]) st.pop();
    cout << (st.empty() ? 0 : st.top() + 1) << " ";
    st.push(i);
}`,
    python_template: `st = []
out = []
for i, x in enumerate(a):
    while st and a[st[-1]] >= x:
        st.pop()
    out.append(0 if not st else st[-1] + 1)
    st.append(i)`,
  },
  {
    slug: 'quy-hoach-dong',
    order_index: 11,
    title: '11. Quy hoạch động (Cơ bản → Bitmask & DP Chữ số)',
    short_desc: 'Frog, Knapsack, Đổi xu, DP trên lưới, Edit Distance, LIS O(N log N), DP đoạn, DP Bitmask và DP chữ số.',
    complexity_notes: 'Knapsack: O(N·W); LIS tối ưu: O(N log N); Bitmask DP: O(N · 2^N); Digit DP: O(len · states).',
    common_pitfalls: 'Nhầm thứ tự duyệt vòng lặp giữa Coin Combinations I (đếm dãy có thứ tự: duyệt tổng trước) và Coin Combinations II (đếm tập không thứ tự: duyệt mệnh giá xu trước!).',
    theory_markdown: `## 11. Quy hoạch động toàn diện
### Các mô hình trọng tâm trong đề HSG Tỉnh & VOI
1. **Cái túi 0/1 (Knapsack)**: Duyệt trọng lượng $w$ **ngược từ $W$ về $w_i$** để tối ưu mảng 1 chiều $O(W)$ bộ nhớ.
2. **Dãy con tăng dài nhất (LIS) trong $O(N \\log N)$**: Duy trì mảng \`tails\` tăng dần và dùng \`lower_bound\`.
3. **DP Bitmask (*Elevator Rides*)**: Lưu cặp \`dp[mask] = {số chuyến nhỏ nhất, trọng lượng chuyến cuối}\` cho $N \\le 20$.
4. **DP Chữ số (*Counting Numbers*)**: Trạng thái \`dp(pos, prev_digit, tight, started)\` đếm số thỏa mãn trên đoạn $[A, B]$ qua $f(B) - f(A-1)$.`,
    cpp_template: `// Knapsack 0-1 tối ưu bộ nhớ O(W)
vector<long long> dp(W + 1, 0);
for (int i = 0; i < n; i++) {
    for (int w = W; w >= weight[i]; w--) {
        dp[w] = max(dp[w], dp[w - weight[i]] + val[i]);
    }
}`,
    python_template: `import bisect
def lis_length(arr):
    tails = []
    for x in arr:
        idx = bisect.bisect_left(tails, x)
        if idx == len(tails):
            tails.append(x)
        else:
            tails[idx] = x
    return len(tails)`,
  },
  {
    slug: 'do-thi',
    order_index: 12,
    title: '12. Lý thuyết Đồ thị (DFS, BFS, Dijkstra, Floyd, Topo, DSU, MST)',
    short_desc: 'Duyệt liên thông, đường đi ngắn nhất mê cung, hai phía, chu trình, sắp xếp Topo, Dijkstra, Floyd và Kruskal DSU.',
    complexity_notes: 'DFS/BFS/Topo: O(V + E); Dijkstra: O((V + E) log V); Floyd-Warshall: O(V^3); Kruskal MST: O(E log E).',
    common_pitfalls: 'Quên câu lệnh `if (d != dist[u]) continue;` trong Dijkstra khiến thuật toán bị TLE O(V·E) trên đồ thị dày đặc!',
    theory_markdown: `## 12. Các thuật toán Đồ thị cốt lõi
- **BFS không trọng số**: Tìm đường đi ít cạnh nhất (*Message Route*, *Labyrinth*).
- **Dijkstra với trọng số không âm**: Luôn bỏ qua đỉnh lỗi thời trong \`priority_queue\` bằng kiểm tra \`if (d > dist[u]) continue;\`.
- **Disjoint Set Union (DSU) + Kruskal**: Nén đường đi + gộp theo kích thước đạt gần $O(1)$ mỗi truy vấn, giải quyết bài toán liên thông động và Cây khung nhỏ nhất (*Road Reparation*).`,
    cpp_template: `priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq;
vector<long long> dist(n + 1, 4e18);
dist[1] = 0; pq.push({0, 1});
while (!pq.empty()) {
    auto [d, u] = pq.top(); pq.pop();
    if (d > dist[u]) continue;
    for (auto [v, w] : adj[u]) {
        if (dist[u] + w < dist[v]) {
            dist[v] = dist[u] + w;
            pq.push({dist[v], v});
        }
    }
}`,
    python_template: `import heapq
dist = [10**18] * (n + 1)
dist[1] = 0
pq = [(0, 1)]
while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]:
        continue
    for v, w in adj[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))`,
  },
  {
    slug: 'cay-lca-dp',
    order_index: 13,
    title: '13. Cây: Đường kính, Binary Lifting LCA & DP trên cây',
    short_desc: 'Kích thước cây con, 2 lần BFS tìm đường kính, Nâng nhị phân tìm tổ tiên bậc K & LCA, Quy hoạch động trên cây.',
    complexity_notes: 'DFS cây / Đường kính: O(N); Tiền xử lý LCA Binary Lifting: O(N log N), mỗi truy vấn LCA / khoảng cách: O(log N).',
    common_pitfalls: 'Đệ quy DFS sâu $N = 2 \\times 10^5$ trong Python bị lỗi `RecursionError` (nên tăng `sys.setrecursionlimit` hoặc duyệt cây bằng Stack lặp!).',
    theory_markdown: `## 13. Thuật toán trên Cây (Tree Algorithms)
- **Đường kính cây**: Từ đỉnh $1$, tìm đỉnh xa nhất $A$; từ $A$, tìm đỉnh xa nhất $B$. Khoảng cách $d(A, B)$ là đường kính cây.
- **Nâng nhị phân (Binary Lifting)**: Bảng \`up[k][u]\` lưu tổ tiên bậc $2^k$ của $u$. Khoảng cách giữa hai đỉnh $u, v$ bất kỳ:
$$\\text{dist}(u, v) = \\text{depth}[u] + \\text{depth}[v] - 2 \\times \\text{depth}[\\text{LCA}(u, v)]$$`,
    cpp_template: `int lca(int u, int v) {
    if (depth[u] < depth[v]) swap(u, v);
    int diff = depth[u] - depth[v];
    for (int k = 0; k < LOG; k++) if ((diff >> k) & 1) u = up[k][u];
    if (u == v) return u;
    for (int k = LOG - 1; k >= 0; k--)
        if (up[k][u] != up[k][v]) { u = up[k][u]; v = up[k][v]; }
    return up[0][u];
}`,
    python_template: `# Duyệt cây không đệ quy bằng thứ tự tô-pô ngược tránh tràn stack Python:
order = [1]
parent = [0] * (n + 1)
for u in order:
    for v in adj[u]:
        if v != parent[u]:
            parent[v] = u
            order.append(v)`,
  },
  {
    slug: 'segment-tree-bit',
    order_index: 14,
    title: '14. Cấu trúc dữ liệu nâng cao (Fenwick BIT, Segment Tree, Lazy)',
    short_desc: 'Fenwick Tree (BIT), Segment Tree điểm-đoạn, Lazy Propagation cập nhật đoạn, Sparse Table RMQ.',
    complexity_notes: 'BIT / Segment Tree / Lazy: O(log N) mỗi truy vấn; Sparse Table RMQ: dựng O(N log N), truy vấn O(1).',
    common_pitfalls: 'Khai báo mảng Segment Tree kích thước `< 4 * N` gây tràn bộ nhớ; quên đẩy nhãn `push(node)` xuống con trước khi truy vấn Lazy Propagation.',
    theory_markdown: `## 14. Fenwick Tree (BIT) & Segment Tree
- **Fenwick Tree (BIT)**: Cài đặt chỉ 10 dòng, hằng số cực nhỏ cho bài toán cập nhật điểm + tổng tiền tố hoặc cập nhật đoạn (kết hợp mảng hiệu).
- **Segment Tree & Lazy Propagation**: Xử lý mọi phép toán kết hợp (Min, Max, Sum, GCD, XOR) và cập nhật cộng/gán trên đoạn $[L, R]$ trong $O(\\log N)$.`,
    cpp_template: `struct BIT {
    int n; vector<long long> bit;
    BIT(int n): n(n), bit(n + 1, 0) {}
    void add(int i, long long delta) {
        for (; i <= n; i += i & -i) bit[i] += delta;
    }
    long long sum(int i) {
        long long s = 0;
        for (; i > 0; i -= i & -i) s += bit[i];
        return s;
    }
};`,
    python_template: `class BIT:
    def __init__(self, n):
        self.n = n
        self.bit = [0] * (n + 1)
    def add(self, i, delta):
        while i <= self.n:
            self.bit[i] += delta
            i += i & -i
    def query(self, i):
        s = 0
        while i > 0:
            s += self.bit[i]
            i -= i & -i
        return s`,
  },
  {
    slug: 'hinh-hoc-to-hop-xac-suat',
    order_index: 15,
    title: '15. Hình học tính toán, Tổ hợp & Xác suất',
    short_desc: 'Tích có hướng (Cross Product), vị trí tương đối điểm-đoạn thẳng, diện tích đa giác Shoelace, Bao lồi, Catalan & Kỳ vọng.',
    complexity_notes: 'Diện tích đa giác: O(N); Bao lồi Monotone Chain: O(N log N); Quy hoạch động xác suất: O(N²).',
    common_pitfalls: 'Dùng kiểu `float/double` khi hoàn toàn có thể tính chính xác trên số nguyên `long long` (ví dụ bài Polygon Area yêu cầu in $2 \\times \\text{Diện tích}$ để luôn là số nguyên!).',
    theory_markdown: `## 15. Hình học số nguyên & Tổ hợp
### Tích có hướng (Cross Product) & Công thức Shoelace
Với hai véc-tơ $\\vec{u} = (x_1, y_1)$ và $\\vec{v} = (x_2, y_2)$, tích có hướng $2D$ là:
$$\\vec{u} \\times \\vec{v} = x_1 y_2 - y_1 x_2$$
- Nếu $> 0$: rẽ trái (\`LEFT\`); $< 0$: rẽ phải (\`RIGHT\`); $= 0$: thẳng hàng (\`TOUCH\`).
- Hai lần diện tích đa giác đơn $N$ đỉnh: $2S = \\left| \\sum_{i=0}^{n-1} (x_i y_{i+1} - x_{i+1} y_i) \\right|$.`,
    cpp_template: `struct Pt { long long x, y; };
long long cross(Pt a, Pt b, Pt c) {
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}`,
    python_template: `def cross(ax, ay, bx, by, cx, cy):
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)`,
  },
  {
    slug: 'de-thi-tong-hop',
    order_index: 16,
    title: '16. Đề thi Tổng hợp (HSG Tỉnh, VOI, Tin học trẻ, ICPC)',
    short_desc: 'Bộ bài toán mô phỏng thực chiến đọc/ghi file .INP/.OUT, chấm điểm theo Subtask chuẩn kỳ thi HSG Tỉnh & Quốc gia.',
    complexity_notes: 'Phân tích ràng buộc từng Subtask: Subtask 1 (duyệt trâu 30–40% điểm) → Subtask cuối (thuật toán tối ưu 100% điểm).',
    common_pitfalls: 'Quên `freopen("BAI.INP", "r", stdin)` khi đề yêu cầu đọc file; bỏ qua Subtask nhỏ dễ lấy điểm khi chưa nghĩ ra lời giải tối ưu toàn phần.',
    theory_markdown: `## 16. Chiến thuật làm bài thi HSG Cấp Tỉnh, VOI & Tin Học Trẻ
1. **Đọc kỹ chế độ vào/ra**: Đề thi HSG Việt Nam thường đọc từ file \`TENBAI.INP\` và ghi ra \`TENBAI.OUT\`. Hệ thống THPT Phong Điền OJ hỗ trợ đầy đủ cả chế độ **stdin/stdout** lẫn **File I/O**.
2. **Chiến thuật ăn điểm Subtask**: Nếu chưa giải được $N \\le 2 \\times 10^5$, hãy viết nhánh \`if (n <= 2000)\` giải chắc chắn Subtask 1–2 để bảo toàn 40–60% số điểm trước khi tối ưu!`,
    cpp_template: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    if (fopen("BAI.INP", "r")) {
        freopen("BAI.INP", "r", stdin);
        freopen("BAI.OUT", "w", stdout);
    }
    // Code giải theo từng Subtask
    return 0;
}`,
    python_template: `import sys, os

if os.path.exists("BAI.INP"):
    sys.stdin = open("BAI.INP", "r")
    sys.stdout = open("BAI.OUT", "w")`,
  },
];
