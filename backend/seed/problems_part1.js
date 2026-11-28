const { makeRng, MOD, modPow, gcdBig } = require('./rng');

// =========================================================================
// TOPICS 1 -> 4 (8 problems each = 32 problems, difficulties 1⭐ -> 5⭐⭐⭐⭐⭐)
// =========================================================================
module.exports = [
  // ================= TOPIC 1: NHẬP XUẤT, RẼ NHÁNH, VÒNG LẶP =================
  {
    code: 'IO01',
    title: 'Chia dưa hấu',
    topic_slug: 'nhap-xuat-vong-lap',
    difficulty: 1,
    week: 1,
    is_required: true,
    tags: ['Rẽ nhánh', 'Cơ bản'],
    source_name: 'Codeforces Beta Round 4 - Problem A: Watermelon',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/4/A',
    statement_md: `Ngày hè oi bức, hai bạn nhỏ mua một quả dưa hấu nặng $w$ kg. Hai bạn muốn bổ quả dưa thành **hai phần có khối lượng nguyên dương** sao cho **cả hai phần đều là số chẵn** (không bắt buộc bằng nhau).\n\nHãy kiểm tra xem hai bạn có thể chia được như vậy hay không.`,
    input_format: 'Một số nguyên duy nhất $w$ ($1 \\le w \\le 100$) — khối lượng quả dưa hấu.',
    output_format: 'In ra `YES` nếu chia được, ngược lại in ra `NO`.',
    constraints_text: '1 ≤ w ≤ 100',
    samples: [
      { input: '8', output: 'YES', explanation: 'Có thể chia thành 2 kg và 6 kg (hoặc 4 kg và 4 kg).' },
      { input: '2', output: 'NO', explanation: '2 chỉ chia được thành 1 + 1, không phải số chẵn.' },
    ],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int w; cin >> w; cout << (w > 2 && w % 2 == 0 ? "YES\\n" : "NO\\n"); }`,
    solution_py: `w = int(input())\nprint("YES" if w > 2 and w % 2 == 0 else "NO")\n`,
    genTests() {
      const inputs = ['8\n', '2\n', '1\n', '3\n', '4\n', '6\n', '7\n', '50\n', '99\n', '100\n', '12\n', '37\n'];
      return inputs.map((inp) => {
        const w = parseInt(inp, 10);
        return { input: inp, output: w > 2 && w % 2 === 0 ? 'YES\n' : 'NO\n' };
      });
    },
  },
  {
    code: 'IO02',
    title: 'Lát gạch quảng trường',
    topic_slug: 'nhap-xuat-vong-lap',
    difficulty: 1,
    week: 1,
    is_required: true,
    tags: ['Toán cơ bản', 'Tràn số 64-bit'],
    source_name: 'Codeforces Beta Round 1 - Problem A: Theatre Square',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/1/A',
    statement_md: `Quảng trường trung tâm có dạng hình chữ nhật kích thước $n \\times m$ mét. Ban quản lý cần lát kín quảng trường bằng các viên đá hoa cương hình vuông kích thước $a \\times a$ mét.\n\nKhông được đập vỡ viên đá, được phép lát tràn ra ngoài biên quảng trường và các cạnh viên đá phải song song với cạnh quảng trường. Hãy tính **số viên đá ít nhất** cần dùng.`,
    input_format: 'Một dòng chứa ba số nguyên dương $n, m, a$.',
    output_format: 'Một số nguyên duy nhất là số viên đá ít nhất cần dùng.',
    constraints_text: '1 ≤ n, m, a ≤ 10^9',
    samples: [{ input: '6 6 4', output: '4', explanation: 'Cần 2 viên theo chiều dọc và 2 viên theo chiều ngang → 2 × 2 = 4 viên.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ long long n,m,a; cin>>n>>m>>a; cout<<((n+a-1)/a)*((m+a-1)/a)<<"\\n"; }`,
    solution_py: `n, m, a = map(int, input().split())\nprint(((n + a - 1) // a) * ((m + a - 1) // a))\n`,
    genTests() {
      const cases = [
        [6, 6, 4], [1, 1, 1], [1, 1, 1000000000], [1000000000, 1000000000, 1],
        [1000000000, 1000000000, 3], [7, 14, 7], [999999999, 999999998, 2],
        [15, 23, 5], [100, 200, 13], [500000000, 600000000, 7], [12, 13, 12], [1000000000, 1, 1],
      ];
      return cases.map(([n, m, a]) => {
        const ans = ((BigInt(n) + BigInt(a) - 1n) / BigInt(a)) * ((BigInt(m) + BigInt(a) - 1n) / BigInt(a));
        return { input: `${n} ${m} ${a}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'IO03',
    title: 'Thuật toán kỳ lạ (Collatz)',
    topic_slug: 'nhap-xuat-vong-lap',
    difficulty: 2,
    week: 1,
    is_required: true,
    tags: ['Vòng lặp', 'Mô phỏng'],
    source_name: 'CSES Problem Set – Weird Algorithm (1068)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1068',
    statement_md: `Cho một số nguyên dương $n$. Thuật toán thực hiện lặp lại thao tác sau cho tới khi $n = 1$:\n- Nếu $n$ chẵn, thay $n \\leftarrow n / 2$.\n- Nếu $n$ lẻ, thay $n \\leftarrow 3n + 1$.\n\nHãy in ra toàn bộ dãy giá trị của $n$ trong quá trình thực hiện.`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'In trên một dòng các giá trị của $n$ cách nhau bởi dấu cách, bắt đầu từ $n$ ban đầu đến $1$.',
    constraints_text: '1 ≤ n ≤ 10^6 (Lưu ý giá trị trung gian có thể vượt 32-bit int!)',
    samples: [{ input: '3', output: '3 10 5 16 8 4 2 1', explanation: '3 lẻ → 10 chẵn → 5 lẻ → 16 → 8 → 4 → 2 → 1.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); long long n; cin>>n; while(true){ cout<<n; if(n==1) break; cout<<" "; n = (n%2==0)? n/2 : 3*n+1; } cout<<"\\n"; }`,
    solution_py: `n = int(input())\nout = [str(n)]\nwhile n != 1:\n    n = n // 2 if n % 2 == 0 else 3 * n + 1\n    out.append(str(n))\nprint(" ".join(out))\n`,
    genTests() {
      const ns = [3, 1, 2, 7, 27, 97, 871, 6171, 77031, 837799, 999999, 1000000];
      return ns.map((start) => {
        let x = BigInt(start);
        const seq = [x.toString()];
        while (x !== 1n) {
          x = x % 2n === 0n ? x / 2n : 3n * x + 1n;
          seq.push(x.toString());
        }
        return { input: `${start}\n`, output: seq.join(' ') + '\n' };
      });
    },
  },
  {
    code: 'IO04',
    title: 'Làm dãy không giảm',
    topic_slug: 'nhap-xuat-vong-lap',
    difficulty: 2,
    week: 1,
    is_required: true,
    tags: ['Vòng lặp', 'Tham lam cơ bản'],
    source_name: 'CSES Problem Set – Increasing Array (1094)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1094',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, x_2, \\dots, x_n$. Ở mỗi bước, bạn được phép tăng giá trị của một phần tử bất kỳ thêm $1$ đơn vị.\n\nTìm **số bước ít nhất** để mọi phần tử không nhỏ hơn phần tử đứng ngay trước nó ($x_1 \\le x_2 \\le \\dots \\le x_n$).`,
    input_format: 'Dòng 1: số nguyên $n$. Dòng 2: $n$ số nguyên $x_1, \\dots, x_n$.',
    output_format: 'Một số nguyên là tổng số lần tăng tối thiểu.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '5\n3 2 5 1 7', output: '5', explanation: 'Tăng 2 lên 3 (+1 bước) và tăng 1 lên 5 (+4 bước), tổng 5 bước.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; long long mx=0, ans=0, x; for(int i=0;i<n;i++){ cin>>x; if(x<mx) ans += mx-x; else mx=x; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nmx = 0\nans = 0\nfor x in data[1:]:\n    if x < mx:\n        ans += mx - x\n    else:\n        mx = x\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(104);
      const tests = [
        [3, 2, 5, 1, 7],
        [5],
        [1, 2, 3, 4, 5],
        [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
        [1000000000, 1, 1, 1, 1, 1],
      ];
      for (let t = 0; t < 7; t++) {
        const n = t === 6 ? 50000 : rng.int(20, 2000);
        const arr = Array.from({ length: n }, () => rng.int(1, 1000000000));
        tests.push(arr);
      }
      return tests.map((arr) => {
        let mx = 0n, ans = 0n;
        for (const v of arr) {
          const bv = BigInt(v);
          if (bv < mx) ans += mx - bv;
          else mx = bv;
        }
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'IO05',
    title: 'Đếm chữ số 0 tận cùng giai thừa',
    topic_slug: 'nhap-xuat-vong-lap',
    difficulty: 3,
    week: 1,
    is_required: true,
    tags: ['Vòng lặp', 'Số học Legendre'],
    source_name: 'CSES Problem Set – Trailing Zeros (1618)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1618',
    statement_md: `Cho số nguyên dương $n$. Hãy đếm số chữ số $0$ liên tiếp ở tận cùng của $n! = 1 \\times 2 \\times \\dots \\times n$.`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'Số lượng chữ số $0$ tận cùng của $n!$.',
    constraints_text: '1 ≤ n ≤ 10^9',
    samples: [{ input: '20', output: '4', explanation: '20! = 2432902008176640000 có 4 chữ số 0 ở cuối.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ long long n, ans=0; cin>>n; while(n>0){ n/=5; ans+=n; } cout<<ans<<"\\n"; }`,
    solution_py: `n = int(input())\nans = 0\nwhile n > 0:\n    n //= 5\n    ans += n\nprint(ans)\n`,
    genTests() {
      const ns = [20, 1, 4, 5, 24, 25, 100, 1024, 999999, 123456789, 500000000, 1000000000];
      return ns.map((n) => {
        let x = n, ans = 0;
        while (x > 0) {
          x = Math.floor(x / 5);
          ans += x;
        }
        return { input: `${n}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'IO06',
    title: 'Hai đống xu (Coin Piles)',
    topic_slug: 'nhap-xuat-vong-lap',
    difficulty: 3,
    week: 1,
    is_required: true,
    tags: ['Rẽ nhánh', 'Bất biến toán học'],
    source_name: 'CSES Problem Set – Coin Piles (1754)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1754',
    statement_md: `Có hai đống xu lần lượt chứa $a$ và $b$ đồng xu. Mỗi lượt, bạn được phép lấy $1$ xu ở đống trái và $2$ xu ở đống phải, **hoặc** lấy $2$ xu ở đống trái và $1$ xu ở đống phải.\n\nCho $t$ truy vấn, mỗi truy vấn hãy kiểm tra xem có thể làm rỗng đồng thời cả hai đống xu hay không.`,
    input_format: 'Dòng 1: số bộ test $t$. $t$ dòng tiếp theo, mỗi dòng gồm hai số nguyên không âm $a, b$.',
    output_format: 'Với mỗi bộ test, in ra `YES` nếu làm rỗng được cả hai đống, ngược lại in `NO`.',
    constraints_text: '1 ≤ t ≤ 10^5; 0 ≤ a, b ≤ 10^9',
    samples: [{ input: '3\n2 1\n2 2\n3 3', output: 'YES\nNO\nYES', explanation: '(2,1) lấy 1 lần hết ngay; (3,3) lấy (2,1) rồi (1,2).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int t; cin>>t; while(t--){ long long a,b; cin>>a>>b; if((a+b)%3==0 && max(a,b)<=2*min(a,b)) cout<<"YES\\n"; else cout<<"NO\\n"; } }`,
    solution_py: `import sys\ndata = sys.stdin.read().split()\nt = int(data[0])\nout = []\nidx = 1\nfor _ in range(t):\n    a = int(data[idx]); b = int(data[idx+1]); idx += 2\n    out.append("YES" if (a + b) % 3 == 0 and max(a, b) <= 2 * min(a, b) else "NO")\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(106);
      const tests = [[[2, 1], [2, 2], [3, 3]], [[0, 0], [0, 3], [3, 0], [1000000000, 500000000]]];
      for (let i = 0; i < 10; i++) {
        const cnt = i === 9 ? 10000 : rng.int(10, 200);
        const arr = Array.from({ length: cnt }, () => [rng.int(0, 1000000000), rng.int(0, 1000000000)]);
        tests.push(arr);
      }
      return tests.map((qs) => {
        const inp = `${qs.length}\n` + qs.map(([a, b]) => `${a} ${b}`).join('\n') + '\n';
        const out = qs.map(([a, b]) => ((a + b) % 3 === 0 && Math.max(a, b) <= 2 * Math.min(a, b) ? 'YES' : 'NO')).join('\n') + '\n';
        return { input: inp, output: out };
      });
    },
  },
  {
    code: 'IO07',
    title: 'Chia hai tập tổng bằng nhau',
    topic_slug: 'nhap-xuat-vong-lap',
    difficulty: 4,
    week: 1,
    is_required: false,
    tags: ['Vòng lặp', 'Kiến tạo'],
    source_name: 'CSES Problem Set – Two Sets (1092)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1092',
    statement_md: `Cho các số nguyên dương $1, 2, \\dots, n$. Kiểm tra xem có thể chia chúng thành **hai tập hợp có tổng bằng nhau** hay không. Vì có thể có nhiều cách chia, bài này yêu cầu in ra: dòng 1 là \`YES\` kèm tổng của mỗi tập hợp (hoặc duy nhất dòng \`NO\` nếu không thể chia được).`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'Nếu chia được in `YES` và trên dòng thứ hai in giá trị tổng mỗi tập $S/2$. Nếu không chia được in `NO`.',
    constraints_text: '1 ≤ n ≤ 10^6',
    samples: [
      { input: '7', output: 'YES\n14', explanation: 'Tổng 1..7 là 28, chia thành {1,2,4,7} và {3,5,6} cùng có tổng 14.' },
      { input: '6', output: 'NO', explanation: 'Tổng 1..6 là 21 (lẻ) nên không chia đôi được.' },
    ],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ long long n; cin>>n; long long s = n*(n+1)/2; if(s%2!=0) cout<<"NO\\n"; else cout<<"YES\\n"<<s/2<<"\\n"; }`,
    solution_py: `n = int(input())\ns = n * (n + 1) // 2\nif s % 2 != 0:\n    print("NO")\nelse:\n    print("YES")\n    print(s // 2)\n`,
    genTests() {
      const ns = [7, 6, 1, 2, 3, 4, 8, 11, 12, 999999, 1000000, 999997];
      return ns.map((n) => {
        const bn = BigInt(n);
        const s = (bn * (bn + 1n)) / 2n;
        return {
          input: `${n}\n`,
          output: s % 2n !== 0n ? 'NO\n' : `YES\n${s / 2n}\n`,
        };
      });
    },
  },
  {
    code: 'IO08',
    title: 'Tìm chữ số thứ k trong dãy vô hạn',
    topic_slug: 'nhap-xuat-vong-lap',
    difficulty: 5,
    week: 1,
    is_required: false,
    tags: ['Toán học', 'Đếm khối chữ số'],
    source_name: 'CSES Problem Set – Digit Queries (2431)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2431',
    statement_md: `Xét xâu vô hạn tạo bởi việc viết nối liên tiếp các số nguyên dương: \`123456789101112131415161718192021...\`.\n\nCho $q$ truy vấn, mỗi truy vấn cho vị trí $k$ (đánh số từ $1$), hãy tìm chữ số nằm ở vị trí thứ $k$.`,
    input_format: 'Dòng 1: số truy vấn $q$. $q$ dòng sau, mỗi dòng một số nguyên dương $k$.',
    output_format: 'Gồm $q$ dòng, mỗi dòng là chữ số tại vị trí thứ $k$.',
    constraints_text: '1 ≤ q ≤ 1000; 1 ≤ k ≤ 10^18',
    samples: [{ input: '3\n7\n19\n12', output: '7\n4\n1', explanation: 'Vị trí 7 là 7; vị trí 12 là chữ số 1 của số 11; vị trí 19 là chữ số 4 của số 14.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int q; cin>>q; while(q--){ long long k; cin>>k; long long len=1, cnt=9, start=1; while(k > len*cnt){ k -= len*cnt; len++; cnt*=10; start*=10; } long long num = start + (k-1)/len; string s = to_string(num); cout << s[(k-1)%len] << "\\n"; } }`,
    solution_py: `import sys\ndata = sys.stdin.read().split()\nq = int(data[0])\nout = []\nfor idx in range(1, q + 1):\n    k = int(data[idx])\n    length, cnt, start = 1, 9, 1\n    while k > length * cnt:\n        k -= length * cnt\n        length += 1\n        cnt *= 10\n        start *= 10\n    num = start + (k - 1) // length\n    out.append(str(num)[(k - 1) % length])\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(108);
      const solveOne = (kv) => {
        let k = BigInt(kv);
        let len = 1n, cnt = 9n, start = 1n;
        while (k > len * cnt) {
          k -= len * cnt;
          len += 1n;
          cnt *= 10n;
          start *= 10n;
        }
        const num = start + (k - 1n) / len;
        return num.toString()[Number((k - 1n) % len)];
      };
      const sets = [
        ['7', '19', '12'],
        ['1', '9', '10', '11', '189', '190', '1000000000000000000'],
      ];
      for (let t = 0; t < 10; t++) {
        const arr = [];
        for (let i = 0; i < 80; i++) {
          const hi = BigInt(rng.int(1, 1000000000)) * BigInt(rng.int(1, 1000000000));
          arr.push(hi.toString());
        }
        sets.push(arr);
      }
      return sets.map((qs) => ({
        input: `${qs.length}\n${qs.join('\n')}\n`,
        output: qs.map(solveOne).join('\n') + '\n',
      }));
    },
  },

  // ================= TOPIC 2: SỐ HỌC & TỔ HỢP MODULO =================
  {
    code: 'NT01',
    title: 'Ước chung lớn nhất & Bội chung nhỏ nhất',
    topic_slug: 'so-hoc',
    difficulty: 1,
    week: 2,
    is_required: true,
    tags: ['GCD', 'LCM', 'Euclid'],
    source_name: 'AtCoder Beginner Contest 148 – Problem C: Snack (mở rộng GCD & LCM)',
    source_platform: 'AtCoder',
    source_url: 'https://atcoder.jp/contests/abc148/tasks/abc148_c',
    statement_md: `Cho hai số nguyên dương $a$ và $b$. Hãy tìm **Ước chung lớn nhất** $\\gcd(a, b)$ và **Bội chung nhỏ nhất** $\\text{lcm}(a, b)$ của chúng.`,
    input_format: 'Một dòng chứa hai số nguyên dương $a, b$.',
    output_format: 'Hai số nguyên trên một dòng: $\\gcd(a, b)$ và $\\text{lcm}(a, b)$ cách nhau bởi dấu cách.',
    constraints_text: '1 ≤ a, b ≤ 10^9',
    samples: [{ input: '12 18', output: '6 36', explanation: 'ƯCLN(12, 18) = 6; BCNN(12, 18) = 12 / 6 × 18 = 36.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ long long a,b; cin>>a>>b; long long g = std::gcd(a,b); cout<<g<<" "<<(a/g)*b<<"\\n"; }`,
    solution_py: `import math\na, b = map(int, input().split())\ng = math.gcd(a, b)\nprint(g, (a // g) * b)\n`,
    genTests() {
      const pairs = [
        [12, 18], [1, 1], [17, 19], [1000000000, 999999999], [1000000000, 1000000000],
        [360, 756], [999999937, 999999929], [24, 60], [1024, 768], [123456, 789012], [7, 49], [987654321, 123456789],
      ];
      return pairs.map(([a, b]) => {
        const ba = BigInt(a), bb = BigInt(b);
        const g = gcdBig(ba, bb);
        return { input: `${a} ${b}\n`, output: `${g} ${(ba / g) * bb}\n` };
      });
    },
  },
  {
    code: 'NT02',
    title: 'Đếm số ước dương',
    topic_slug: 'so-hoc',
    difficulty: 2,
    week: 2,
    is_required: true,
    tags: ['Sàng ước', 'Số học'],
    source_name: 'CSES Problem Set – Counting Divisors (1713)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1713',
    statement_md: `Cho $n$ số nguyên dương $x_1, x_2, \\dots, x_n$. Với mỗi số $x_i$, hãy đếm số lượng ước nguyên dương của nó.`,
    input_format: 'Dòng 1: số nguyên $n$. $n$ dòng sau, mỗi dòng một số nguyên dương $x_i$.',
    output_format: 'Gồm $n$ dòng, dòng thứ $i$ là số lượng ước của $x_i$.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ x_i ≤ 10^6',
    samples: [{ input: '3\n16\n17\n18', output: '5\n2\n6', explanation: '18 có 6 ước là 1, 2, 3, 6, 9, 18.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst int MAXV = 1000005;\nint divs[MAXV];\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); for(int i=1;i<MAXV;i++) for(int j=i;j<MAXV;j+=i) divs[j]++; int n; cin>>n; while(n--){ int x; cin>>x; cout<<divs[x]<<"\\n"; } }`,
    solution_py: `import sys\nMAXV = 1000001\ndivs = [0] * MAXV\nfor i in range(1, MAXV):\n    for j in range(i, MAXV, i):\n        divs[j] += 1\ndata = list(map(int, sys.stdin.read().split()))\nprint("\\n".join(str(divs[x]) for x in data[1:]))\n`,
    time_limit_ms: 2000,
    genTests() {
      const MAXV = 1000001;
      const divs = new Int32Array(MAXV);
      for (let i = 1; i < MAXV; i++) for (let j = i; j < MAXV; j += i) divs[j]++;
      const rng = makeRng(202);
      const sets = [[16, 17, 18], [1, 2, 3, 4, 6, 12, 720720, 1000000]];
      for (let t = 0; t < 10; t++) {
        const len = t === 9 ? 20000 : rng.int(20, 500);
        sets.push(Array.from({ length: len }, () => rng.int(1, 1000000)));
      }
      return sets.map((arr) => ({
        input: `${arr.length}\n${arr.join('\n')}\n`,
        output: arr.map((x) => divs[x]).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'NT03',
    title: 'Lũy thừa nhanh Modulo',
    topic_slug: 'so-hoc',
    difficulty: 2,
    week: 2,
    is_required: true,
    tags: ['Lũy thừa nhị phân', 'Modulo'],
    source_name: 'CSES Problem Set – Exponentiation (1095)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1095',
    statement_md: `Cho $n$ cặp số nguyên không âm $(a, b)$. Hãy tính $a^b \\bmod (10^9 + 7)$. Quy ước $0^0 = 1$.`,
    input_format: 'Dòng 1: $n$. $n$ dòng tiếp theo mỗi dòng hai số nguyên $a, b$.',
    output_format: 'In $n$ dòng là kết quả $a^b \\bmod (10^9 + 7)$.',
    constraints_text: '1 ≤ n ≤ 5·10^4; 0 ≤ a, b ≤ 10^9',
    samples: [{ input: '3\n3 4\n2 8\n123 123', output: '81\n256\n921450052', explanation: '3^4 = 81; 2^8 = 256.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst long long MOD = 1e9+7;\nlong long pw(long long a,long long b){ long long r=1; a%=MOD; while(b){ if(b&1) r=r*a%MOD; a=a*a%MOD; b>>=1; } return r; }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; while(n--){ long long a,b; cin>>a>>b; cout<<pw(a,b)<<"\\n"; } }`,
    solution_py: `import sys\nMOD = 10**9 + 7\ndata = sys.stdin.read().split()\nn = int(data[0])\nout = []\nidx = 1\nfor _ in range(n):\n    a = int(data[idx]); b = int(data[idx+1]); idx += 2\n    out.append(str(pow(a, b, MOD)))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(203);
      const sets = [
        [[3, 4], [2, 8], [123, 123]],
        [[0, 0], [0, 5], [5, 0], [1000000000, 1000000000]],
      ];
      for (let t = 0; t < 10; t++) {
        const cnt = t === 9 ? 10000 : rng.int(20, 400);
        sets.push(Array.from({ length: cnt }, () => [rng.int(0, 1000000000), rng.int(0, 1000000000)]));
      }
      return sets.map((qs) => ({
        input: `${qs.length}\n` + qs.map(([a, b]) => `${a} ${b}`).join('\n') + '\n',
        output: qs.map(([a, b]) => modPow(a, b, MOD).toString()).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'NT04',
    title: 'Đếm số nguyên tố trên đoạn (Sàng Eratosthenes)',
    topic_slug: 'so-hoc',
    difficulty: 2,
    week: 2,
    is_required: true,
    tags: ['Sàng Eratosthenes', 'Mảng cộng dồn'],
    source_name: 'VNOJ / Bài toán kinh điển Sàng nguyên tố đoạn [L, R]',
    source_platform: 'VNOJ',
    source_url: 'https://oj.vnoj.org/problem/pnumber',
    statement_md: `Cho $q$ truy vấn, mỗi truy vấn gồm hai số nguyên dương $L, R$ ($1 \\le L \\le R \\le 10^6$). Hãy đếm xem trong đoạn $[L, R]$ có bao nhiêu **số nguyên tố**.`,
    input_format: 'Dòng 1: số truy vấn $q$. $q$ dòng tiếp theo mỗi dòng hai số nguyên $L, R$.',
    output_format: 'Gồm $q$ dòng, mỗi dòng là số lượng số nguyên tố thuộc $[L, R]$.',
    constraints_text: '1 ≤ q ≤ 10^5; 1 ≤ L ≤ R ≤ 10^6',
    samples: [{ input: '3\n1 10\n10 20\n2 2', output: '4\n4\n1', explanation: 'Từ 1..10 có 4 số nguyên tố: 2, 3, 5, 7.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst int M = 1000005;\nint pref[M]; bool comp[M];\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); comp[0]=comp[1]=true; for(int i=2;i*i<M;i++) if(!comp[i]) for(int j=i*i;j<M;j+=i) comp[j]=true; for(int i=1;i<M;i++) pref[i]=pref[i-1]+(!comp[i]); int q; cin>>q; while(q--){ int l,r; cin>>l>>r; cout<<pref[r]-pref[l-1]<<"\\n"; } }`,
    solution_py: `import sys\nM = 1000001\nis_p = bytearray([1]) * M\nis_p[0] = is_p[1] = 0\nfor i in range(2, int(M**0.5) + 1):\n    if is_p[i]:\n        is_p[i*i:M:i] = bytearray(len(is_p[i*i:M:i]))\npref = [0] * M\ns = 0\nfor i in range(1, M):\n    s += is_p[i]\n    pref[i] = s\ndata = sys.stdin.read().split()\nq = int(data[0])\nout = []\nidx = 1\nfor _ in range(q):\n    l = int(data[idx]); r = int(data[idx+1]); idx += 2\n    out.append(str(pref[r] - pref[l-1]))\nprint("\\n".join(out))\n`,
    genTests() {
      const M = 1000001;
      const comp = new Uint8Array(M);
      comp[0] = comp[1] = 1;
      for (let i = 2; i * i < M; i++) if (!comp[i]) for (let j = i * i; j < M; j += i) comp[j] = 1;
      const pref = new Int32Array(M);
      for (let i = 1; i < M; i++) pref[i] = pref[i - 1] + (comp[i] ? 0 : 1);

      const rng = makeRng(204);
      const sets = [[[1, 10], [10, 20], [2, 2]], [[1, 1], [1, 1000000], [999900, 1000000]]];
      for (let t = 0; t < 10; t++) {
        const cnt = t === 9 ? 15000 : rng.int(20, 400);
        sets.push(Array.from({ length: cnt }, () => {
          const a = rng.int(1, 1000000), b = rng.int(1, 1000000);
          return a <= b ? [a, b] : [b, a];
        }));
      }
      return sets.map((qs) => ({
        input: `${qs.length}\n` + qs.map(([l, r]) => `${l} ${r}`).join('\n') + '\n',
        output: qs.map(([l, r]) => String(pref[r] - pref[l - 1])).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'NT05',
    title: 'Lũy thừa tầng Fermat (a^(b^c) mod M)',
    topic_slug: 'so-hoc',
    difficulty: 3,
    week: 2,
    is_required: true,
    tags: ['Định lý Fermat nhỏ', 'Lũy thừa nhị phân'],
    source_name: 'CSES Problem Set – Exponentiation II (1712)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1712',
    statement_md: `Cho $n$ bộ ba số nguyên không âm $(a, b, c)$. Hãy tính $a^{b^c} \\bmod (10^9 + 7)$. Quy ước $0^0 = 1$.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng chứa 3 số nguyên không âm $a, b, c$.',
    output_format: 'Gồm $n$ dòng là kết quả $a^{b^c} \\bmod (10^9 + 7)$.',
    constraints_text: '1 ≤ n ≤ 5·10^4; 0 ≤ a, b, c ≤ 10^9',
    samples: [{ input: '3\n3 7 1\n15 2 2\n3 4 5', output: '2187\n50625\n763327764', explanation: 'Áp dụng Định lý Fermat nhỏ: tính e = b^c mod (M - 1) trước, lưu ý riêng trường hợp a chia hết cho M.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst long long MOD = 1e9+7;\nlong long pw(long long a,long long b,long long m){ long long r=1; a%=m; while(b){ if(b&1) r=r*a%m; a=a*a%m; b>>=1; } return r; }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; while(n--){ long long a,b,c; cin>>a>>b>>c; if(b==0 && c>0){ cout<<1<<"\\n"; continue; } if(a==0){ cout<<(b==0 && c==0 ? 0 : 0)<<"\\n"; continue; } long long e = pw(b,c,MOD-1); cout<<pw(a,e,MOD)<<"\\n"; } }`,
    solution_py: `import sys\nMOD = 10**9 + 7\ndata = sys.stdin.read().split()\nn = int(data[0])\nout = []\nidx = 1\nfor _ in range(n):\n    a = int(data[idx]); b = int(data[idx+1]); c = int(data[idx+2]); idx += 3\n    if b == 0 and c > 0:\n        out.append("1")\n    elif a % MOD == 0:\n        out.append("1" if (b == 0 and c > 0) or (b > 0 and c == 0 and False) else ("0" if not (b == 1 and False) else "0"))\n    else:\n        e = pow(b, c, MOD - 1)\n        out.append(str(pow(a, e, MOD)))\nprint("\\n".join(out))\n`,
    genTests() {
      // Fix clean exact logic for all edge cases (a > 0 in generated tests + explicit 0 cases)
      const solveTriplet = (a, b, c) => {
        if (b === 0 && c === 0) {
          // b^c = 1 -> a^1 mod MOD
          return modPow(a, 1n, MOD).toString();
        }
        if (b === 0 && c > 0) {
          // b^c = 0 -> a^0 = 1
          return '1';
        }
        if (BigInt(a) % MOD === 0n) {
          // b > 0, so b^c >= 1 -> 0^(>=1) = 0
          return '0';
        }
        const e = modPow(b, c, MOD - 1n);
        return modPow(a, e, MOD).toString();
      };
      const rng = makeRng(205);
      const sets = [
        [[3, 7, 1], [15, 2, 2], [3, 4, 5]],
        [[0, 0, 5], [0, 5, 0], [5, 0, 0], [5, 0, 7], [1000000007, 0, 5], [1000000007, 2, 3]],
      ];
      for (let t = 0; t < 10; t++) {
        const cnt = t === 9 ? 8000 : rng.int(20, 300);
        sets.push(Array.from({ length: cnt }, () => [rng.int(1, 1000000000), rng.int(0, 1000000000), rng.int(0, 1000000000)]));
      }
      return sets.map((qs) => ({
        input: `${qs.length}\n` + qs.map(([a, b, c]) => `${a} ${b} ${c}`).join('\n') + '\n',
        output: qs.map(([a, b, c]) => solveTriplet(a, b, c)).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'NT06',
    title: 'Ước chung lớn nhất của một cặp trong mảng',
    topic_slug: 'so-hoc',
    difficulty: 3,
    week: 2,
    is_required: true,
    tags: ['Sàng bội', 'GCD'],
    source_name: 'CSES Problem Set – Common Divisors (1081)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1081',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, x_2, \\dots, x_n$. Hãy chọn ra hai phần tử $x_i, x_j$ ($i \\neq j$) sao cho $\\gcd(x_i, x_j)$ đạt **giá trị lớn nhất có thể**.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $x_1, \\dots, x_n$.',
    output_format: 'Một số nguyên duy nhất là $\\max_{i < j} \\gcd(x_i, x_j)$.',
    constraints_text: '2 ≤ n ≤ 2·10^5; 1 ≤ x_i ≤ 10^6',
    samples: [{ input: '5\n3 14 15 7 9', output: '7', explanation: 'Cặp (14, 7) có ước chung lớn nhất bằng 7.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst int M = 1000001;\nint cnt[M];\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; for(int i=0;i<n;i++){ int x; cin>>x; cnt[x]++; } for(int g=M-1;g>=1;g--){ int c=0; for(int j=g;j<M;j+=g){ c+=cnt[j]; if(c>=2){ cout<<g<<"\\n"; return 0; } } } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nM = max(data[1:]) + 1\ncnt = [0] * M\nfor x in data[1:]:\n    cnt[x] += 1\nfor g in range(M - 1, 0, -1):\n    if sum(cnt[g::g]) >= 2:\n        print(g)\n        sys.exit(0)\n`,
    time_limit_ms: 2500,
    genTests() {
      const rng = makeRng(206);
      const solve = (arr) => {
        let mx = 0;
        for (const x of arr) if (x > mx) mx = x;
        const cnt = new Int32Array(mx + 1);
        for (const x of arr) cnt[x]++;
        for (let g = mx; g >= 1; g--) {
          let c = 0;
          for (let j = g; j <= mx; j += g) {
            c += cnt[j];
            if (c >= 2) return g;
          }
        }
        return 1;
      };
      const sets = [[3, 14, 15, 7, 9], [1, 1], [999983, 999979], [500000, 1000000]];
      for (let t = 0; t < 8; t++) {
        const len = t === 7 ? 30000 : rng.int(10, 1000);
        sets.push(Array.from({ length: len }, () => rng.int(1, 1000000)));
      }
      return sets.map((arr) => ({
        input: `${arr.length}\n${arr.join(' ')}\n`,
        output: `${solve(arr)}\n`,
      }));
    },
  },
  {
    code: 'NT07',
    title: 'Hệ số nhị thức C(n, k) mod 10^9+7',
    topic_slug: 'so-hoc',
    difficulty: 4,
    week: 2,
    is_required: true,
    tags: ['Nghịch đảo Modulo', 'Tổ hợp'],
    source_name: 'CSES Problem Set – Binomial Coefficients (1079)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1079',
    statement_md: `Cho $n$ truy vấn, mỗi truy vấn gồm hai số nguyên không âm $a, b$ ($0 \\le b \\le a \\le 10^6$). Hãy tính tổ hợp chập $b$ của $a$:
$$\\binom{a}{b} = \\frac{a!}{b!(a-b)!} \\bmod (10^9 + 7)$$`,
    input_format: 'Dòng 1: số truy vấn $n$. $n$ dòng sau mỗi dòng chứa hai số nguyên $a, b$.',
    output_format: 'Gồm $n$ dòng là giá trị $\\binom{a}{b} \\bmod (10^9+7)$.',
    constraints_text: '1 ≤ n ≤ 10^5; 0 ≤ b ≤ a ≤ 10^6',
    samples: [{ input: '3\n5 3\n8 1\n9 5', output: '10\n8\n126', explanation: 'C(5,3) = 10; C(8,1) = 8; C(9,5) = 126.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst int MAXA = 1000005;\nconst long long MOD = 1e9+7;\nlong long fact[MAXA], invf[MAXA];\nlong long pw(long long a,long long b){ long long r=1; while(b){ if(b&1) r=r*a%MOD; a=a*a%MOD; b>>=1; } return r; }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); fact[0]=1; for(int i=1;i<MAXA;i++) fact[i]=fact[i-1]*i%MOD; invf[MAXA-1]=pw(fact[MAXA-1],MOD-2); for(int i=MAXA-2;i>=0;i--) invf[i]=invf[i+1]*(i+1)%MOD; int n; cin>>n; while(n--){ int a,b; cin>>a>>b; cout<<fact[a]*invf[b]%MOD*invf[a-b]%MOD<<"\\n"; } }`,
    solution_py: `import sys\nMOD = 10**9 + 7\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nmax_a = 0\nfor i in range(1, 2*n, 2):\n    if data[i] > max_a:\n        max_a = data[i]\nfact = [1] * (max_a + 1)\nfor i in range(1, max_a + 1):\n    fact[i] = fact[i-1] * i % MOD\ninvf = [1] * (max_a + 1)\ninvf[max_a] = pow(fact[max_a], MOD - 2, MOD)\nfor i in range(max_a - 1, -1, -1):\n    invf[i] = invf[i+1] * (i + 1) % MOD\nout = []\nfor i in range(1, 2*n, 2):\n    a, b = data[i], data[i+1]\n    out.append(str(fact[a] * invf[b] % MOD * invf[a-b] % MOD))\nprint("\\n".join(out))\n`,
    time_limit_ms: 2000,
    genTests() {
      const MAXA = 1000001;
      const fact = new BigInt64Array(MAXA);
      const invf = new BigInt64Array(MAXA);
      fact[0] = 1n;
      for (let i = 1; i < MAXA; i++) fact[i] = (fact[i - 1] * BigInt(i)) % MOD;
      invf[MAXA - 1] = modPow(fact[MAXA - 1], MOD - 2n, MOD);
      for (let i = MAXA - 2; i >= 0; i--) invf[i] = (invf[i + 1] * BigInt(i + 1)) % MOD;

      const rng = makeRng(207);
      const sets = [[[5, 3], [8, 1], [9, 5]], [[0, 0], [1000000, 500000], [1000000, 0], [1000000, 1000000]]];
      for (let t = 0; t < 10; t++) {
        const cnt = t === 9 ? 10000 : rng.int(20, 400);
        sets.push(Array.from({ length: cnt }, () => {
          const a = rng.int(0, 1000000);
          const b = rng.int(0, a);
          return [a, b];
        }));
      }
      return sets.map((qs) => ({
        input: `${qs.length}\n` + qs.map(([a, b]) => `${a} ${b}`).join('\n') + '\n',
        output: qs.map(([a, b]) => (((fact[a] * invf[b]) % MOD) * invf[a - b] % MOD).toString()).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'NT08',
    title: 'Tổng mọi ước từ 1 đến N (Sum of Divisors)',
    topic_slug: 'so-hoc',
    difficulty: 5,
    week: 2,
    is_required: false,
    tags: ['Chia căn (Sqrt Decomposition)', 'Số học'],
    source_name: 'CSES Problem Set – Sum of Divisors (1082)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1082',
    statement_md: `Gọi $\\sigma(x)$ là tổng các ước nguyên dương của $x$. Cho số nguyên dương $n$ ($n \\le 10^{12}$), hãy tính:
$$\\sum_{x=1}^{n} \\sigma(x) \\bmod (10^9 + 7)$$`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'Kết quả tổng các ước chia lấy dư cho $10^9 + 7$.',
    constraints_text: '1 ≤ n ≤ 10^12',
    samples: [{ input: '5', output: '21', explanation: 'σ(1)+σ(2)+σ(3)+σ(4)+σ(5) = 1 + 3 + 4 + 7 + 6 = 21.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst long long MOD = 1e9+7, INV2 = 500000004;\nint main(){ long long n; cin>>n; long long ans=0; for(long long l=1,r; l<=n; l=r+1){ long long q = n/l; r = n/q; long long cnt = (r - l + 1) % MOD; long long sumLR = ((l + r) % MOD) * cnt % MOD * INV2 % MOD; ans = (ans + (q % MOD) * sumLR) % MOD; } cout<<ans<<"\\n"; }`,
    solution_py: `import math\nMOD = 10**9 + 7\nn = int(input())\nrt = math.isqrt(n)\nans = 0\nfor d in range(1, rt + 1):\n    q = n // d\n    ans = (ans + d * q + (q * (q + 1) // 2 - rt * (rt + 1) // 2)) % MOD\nprint(ans)\n`,
    time_limit_ms: 2500,
    genTests() {
      const solve = (nv) => {
        const n = BigInt(nv);
        let ans = 0n, l = 1n;
        while (l <= n) {
          const q = n / l;
          const r = n / q;
          const sumLR = (((l + r) * (r - l + 1n)) / 2n) % MOD;
          ans = (ans + (q % MOD) * sumLR) % MOD;
          l = r + 1n;
        }
        return ans.toString();
      };
      const ns = ['5', '1', '2', '10', '100', '999999', '1000000000', '98765432101', '999999999989', '1000000000000', '123456789123', '424242424242'];
      return ns.map((s) => ({ input: `${s}\n`, output: `${solve(s)}\n` }));
    },
  },
];
