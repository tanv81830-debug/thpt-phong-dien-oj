const { makeRng, MOD } = require('./rng');

// =========================================================================
// TOPICS 9, 10, 11 (8 + 8 + 12 = 28 problems)
// =========================================================================
module.exports = [
  // ================= TOPIC 9: THAM LAM (GREEDY) =================
  {
    code: 'GR01',
    title: 'Đổi tiền xu tham lam mệnh giá chuẩn',
    topic_slug: 'tham-lam',
    difficulty: 1,
    week: 4,
    is_required: true,
    tags: ['Tham lam cơ bản'],
    source_name: 'Codeforces Round 492 (Div. 2) – Problem A: Hit the Lottery',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/996/A',
    statement_md: `Ngân hàng có các tờ tiền mệnh giá \`100\`, \`20\`, \`10\`, \`5\` và \`1\` đô-la với số lượng không giới hạn. Hãy tìm **số tờ tiền ít nhất** để rút đúng số tiền $n$.`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'Số lượng tờ tiền ít nhất.',
    constraints_text: '1 ≤ n ≤ 10^9',
    samples: [{ input: '125', output: '3', explanation: '100 + 20 + 5 = 3 tờ.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ long long n, ans=0; cin>>n; for(int c:{100,20,10,5,1}){ ans+=n/c; n%=c; } cout<<ans<<"\\n"; }`,
    solution_py: `n = int(input())\nans = 0\nfor c in (100, 20, 10, 5, 1):\n    ans += n // c\n    n %= c\nprint(ans)\n`,
    genTests() {
      const ns = [125, 1, 4, 19, 99, 100, 43, 1000000000, 999999999, 87654321, 389, 2026];
      return ns.map((v) => {
        let n = v, ans = 0;
        for (const c of [100, 20, 10, 5, 1]) { ans += Math.floor(n / c); n %= c; }
        return { input: `${v}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'GR02',
    title: 'Chi phí chỉnh độ dài que gỗ bằng nhau (Stick Lengths)',
    topic_slug: 'tham-lam',
    difficulty: 2,
    week: 4,
    is_required: true,
    tags: ['Tham lam', 'Trung vị'],
    source_name: 'CSES Problem Set – Stick Lengths (1074)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1074',
    statement_md: `Có $n$ que gỗ có độ dài $p_1, \\dots, p_n$. Chi phí nối dài hoặc cắt ngắn một que từ độ dài $a$ sang $b$ là $|a - b|$. Tìm **tổng chi phí nhỏ nhất** để tất cả $n$ que có độ dài bằng nhau.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $p_1, \\dots, p_n$.',
    output_format: 'Tổng chi phí tối thiểu.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ p_i ≤ 10^9',
    samples: [{ input: '5\n2 3 1 5 2', output: '5', explanation: 'Đưa tất cả về trung vị 2 tốn |2-2|+|3-2|+|1-2|+|5-2|+|2-2| = 5.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<long long> p(n); for(auto &x:p) cin>>x; sort(p.begin(),p.end()); long long m=p[n/2], ans=0; for(auto x:p) ans+=abs(x-m); cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\np = sorted(data[1:])\nm = p[len(p)//2]\nprint(sum(abs(x - m) for x in p))\n`,
    genTests() {
      const rng = makeRng(902);
      const sets = [[2, 3, 1, 5, 2], [10], [1, 1000000000], [5, 5, 5, 5]];
      for (let t = 0; t < 8; t++) {
        const n = t === 7 ? 30000 : rng.int(10, 800);
        sets.push(Array.from({ length: n }, () => rng.int(1, 1000000000)));
      }
      return sets.map((arr) => {
        const s = [...arr].sort((a, b) => a - b);
        const m = BigInt(s[Math.floor(s.length / 2)]);
        let ans = 0n;
        for (const x of s) {
          const bx = BigInt(x);
          ans += bx >= m ? bx - m : m - bx;
        }
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'GR03',
    title: 'Liên hoan phim (Movie Festival)',
    topic_slug: 'tham-lam',
    difficulty: 2,
    week: 4,
    is_required: true,
    tags: ['Tham lam đoạn thẳng'],
    source_name: 'CSES Problem Set – Movie Festival (1629)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1629',
    statement_md: `Tại liên hoan phim có $n$ bộ phim, bộ phim thứ $i$ bắt đầu lúc $a_i$ và kết thúc lúc $b_i$. Bạn chỉ xem được một phim tại một thời điểm (nếu phim trước kết thúc lúc $x$ thì có thể xem ngay phim tiếp theo bắt đầu lúc $\\ge x$). Hỏi bạn xem trọn vẹn được **tối đa bao nhiêu bộ phim**?`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng hai số nguyên dương $a_i < b_i$.',
    output_format: 'Số bộ phim tối đa xem được.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ a_i < b_i ≤ 10^9',
    samples: [{ input: '3\n3 5\n4 9\n5 8', output: '2', explanation: 'Xem phim [3, 5] và [5, 8].' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<pair<int,int>> v(n); for(auto &[b,a]:v) cin>>a>>b; sort(v.begin(),v.end()); int last=0, cnt=0; for(auto [b,a]:v) if(a>=last){ cnt++; last=b; } cout<<cnt<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nmv = sorted(((data[2*i+2], data[2*i+1]) for i in range(n)))\nlast = cnt = 0\nfor b, a in mv:\n    if a >= last:\n        cnt += 1\n        last = b\nprint(cnt)\n`,
    genTests() {
      const rng = makeRng(903);
      const sets = [[[3, 5], [4, 9], [5, 8]], [[1, 100], [2, 3], [3, 4], [4, 5]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 25000 : rng.int(10, 600);
        sets.push(Array.from({ length: n }, () => {
          const a = rng.int(1, 100000);
          return [a, a + rng.int(1, 500)];
        }));
      }
      return sets.map((mv) => {
        const s = [...mv].sort((x, y) => x[1] - y[1]);
        let last = 0, cnt = 0;
        for (const [a, b] of s) if (a >= last) { cnt++; last = b; }
        return { input: `${mv.length}\n` + mv.map(([a, b]) => `${a} ${b}`).join('\n') + '\n', output: `${cnt}\n` };
      });
    },
  },
  {
    code: 'GR04',
    title: 'Lượng khách đông nhất trong nhà hàng (Restaurant Customers)',
    topic_slug: 'tham-lam',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Quét sự kiện (Sweep Line)', 'Sắp xếp'],
    source_name: 'CSES Problem Set – Restaurant Customers (1619)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1619',
    statement_md: `Cho thời điểm đến $a_i$ và thời điểm rời đi $b_i$ của $n$ vị khách tại nhà hàng (các thời điểm đôi một phân biệt). Hãy tìm số lượng khách có mặt cùng lúc nhiều nhất tại một thời điểm bất kỳ.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng chứa hai số nguyên dương $a_i < b_i$.',
    output_format: 'Số lượng khách tối đa cùng có mặt.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ a_i < b_i ≤ 10^9',
    samples: [{ input: '3\n5 8\n2 4\n3 9', output: '2' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<pair<int,int>> ev; ev.reserve(2*n); for(int i=0;i<n;i++){ int a,b; cin>>a>>b; ev.push_back({a,1}); ev.push_back({b,-1}); } sort(ev.begin(),ev.end()); int cur=0, ans=0; for(auto [t,d]:ev){ cur+=d; ans=max(ans,cur); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\na = sorted(data[1::2])\nb = sorted(data[2::2])\ni = j = cur = ans = 0\nwhile i < n:\n    if a[i] < b[j]:\n        cur += 1\n        if cur > ans: ans = cur\n        i += 1\n    else:\n        cur -= 1\n        j += 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(904);
      const sets = [[[5, 8], [2, 4], [3, 9]], [[1, 10], [2, 9], [3, 8]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 20000 : rng.int(10, 500);
        const pts = rng.shuffle(Array.from({ length: 2 * n }, (_, i) => i * 3 + rng.int(1, 2)));
        const pairs = [];
        for (let i = 0; i < 2 * n; i += 2) {
          const x = pts[i], y = pts[i + 1];
          pairs.push(x < y ? [x, y] : [y, x]);
        }
        sets.push(pairs);
      }
      return sets.map((pairs) => {
        const ev = [];
        for (const [a, b] of pairs) { ev.push([a, 1]); ev.push([b, -1]); }
        ev.sort((x, y) => (x[0] !== y[0] ? x[0] - y[0] : x[1] - y[1]));
        let cur = 0, ans = 0;
        for (const [, d] of ev) { cur += d; if (cur > ans) ans = cur; }
        return { input: `${pairs.length}\n` + pairs.map(([a, b]) => `${a} ${b}`).join('\n') + '\n', output: `${ans}\n` };
      });
    },
  },
  {
    code: 'GR05',
    title: 'Tổng xu nhỏ nhất không thể tạo thành (Missing Coin Sum)',
    topic_slug: 'tham-lam',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Tham lam', 'Sắp xếp'],
    source_name: 'CSES Problem Set – Missing Coin Sum (2183)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2183',
    statement_md: `Bạn có $n$ đồng xu với mệnh giá nguyên dương $x_1, x_2, \\dots, x_n$. Hãy tìm **tổng nguyên dương nhỏ nhất** không thể tạo được bằng cách chọn một tập con từ $n$ đồng xu này.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $x_1, \\dots, x_n$.',
    output_format: 'Số nguyên dương nhỏ nhất không biểu diễn được.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '5\n2 9 1 2 7', output: '6', explanation: 'Tạo được 1..5 nhưng không thể tạo được 6.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<long long> a(n); for(auto &x:a) cin>>x; sort(a.begin(),a.end()); long long reach=1; for(auto x:a){ if(x>reach) break; reach+=x; } cout<<reach<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\na = sorted(data[1:])\nreach = 1\nfor x in a:\n    if x > reach:\n        break\n    reach += x\nprint(reach)\n`,
    genTests() {
      const rng = makeRng(905);
      const sets = [[2, 9, 1, 2, 7], [2, 3, 4], [1, 1, 1, 1], [1, 2, 4, 8, 16, 32]];
      for (let t = 0; t < 8; t++) {
        const arr = [1, 1, 2];
        const len = t === 7 ? 20000 : rng.int(10, 500);
        let sum = 4;
        for (let i = 0; i < len; i++) {
          const v = rng.next() < 0.85 ? rng.int(1, Math.min(sum + 1, 1000000)) : sum + rng.int(2, 50);
          arr.push(v);
          if (v <= sum) sum += v;
        }
        sets.push(rng.shuffle(arr));
      }
      return sets.map((arr) => {
        const s = [...arr].sort((a, b) => a - b);
        let reach = 1n;
        for (const x of s) {
          const bx = BigInt(x);
          if (bx > reach) break;
          reach += bx;
        }
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: `${reach}\n` };
      });
    },
  },
  {
    code: 'GR06',
    title: 'Lập lịch công việc & Hạn chót (Tasks and Deadlines)',
    topic_slug: 'tham-lam',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Tham lam SPT'],
    source_name: 'CSES Problem Set – Tasks and Deadlines (1630)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1630',
    statement_md: `Bạn cần xử lý lần lượt $n$ công việc (mỗi thời điểm làm 1 việc, bắt đầu từ thời điểm $0$). Công việc thứ $i$ cần thời gian thực hiện $a_i$ và có hạn chót $d_i$. Nếu công việc kết thúc tại thời điểm $f_i$, bạn nhận được phần thưởng $d_i - f_i$ (có thể âm). Tìm **tổng phần thưởng lớn nhất** khi chọn thứ tự thực hiện tối ưu.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng chứa hai số nguyên dương $a_i, d_i$.',
    output_format: 'Tổng phần thưởng cực đại.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ a_i, d_i ≤ 10^6',
    samples: [{ input: '3\n6 10\n8 15\n5 12', output: '2', explanation: 'Làm việc (5,12) xong lúc 5 (+7), việc (6,10) xong lúc 11 (-1), việc (8,15) xong lúc 19 (-4) → tổng = 2.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<pair<long long,long long>> v(n); for(auto &[a,d]:v) cin>>a>>d; sort(v.begin(),v.end()); long long t=0, ans=0; for(auto [a,d]:v){ t+=a; ans += d - t; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\na = sorted(data[1::2])\nsum_d = sum(data[2::2])\nt = pen = 0\nfor dur in a:\n    t += dur\n    pen += t\nprint(sum_d - pen)\n`,
    genTests() {
      const rng = makeRng(906);
      const sets = [[[6, 10], [8, 15], [5, 12]], [[10, 5]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 25000 : rng.int(10, 600);
        sets.push(Array.from({ length: n }, () => [rng.int(1, 100000), rng.int(1, 100000)]));
      }
      return sets.map((tasks) => {
        const a = tasks.map((x) => x[0]).sort((x, y) => x - y);
        let t = 0n, ans = 0n;
        for (const [, d] of tasks) ans += BigInt(d);
        for (const dur of a) { t += BigInt(dur); ans -= t; }
        return { input: `${tasks.length}\n` + tasks.map(([x, y]) => `${x} ${y}`).join('\n') + '\n', output: `${ans}\n` };
      });
    },
  },
  {
    code: 'GR07',
    title: 'Xếp tháp khối hộp (Towers)',
    topic_slug: 'tham-lam',
    difficulty: 4,
    week: 4,
    is_required: false,
    tags: ['Tham lam', 'upper_bound'],
    source_name: 'CSES Problem Set – Towers (1073)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1073',
    statement_md: `Các khối lập phương xuất hiện lần lượt với kích thước $k_1, k_2, \\dots, k_n$. Bạn phải đặt mỗi khối lên đỉnh một tháp hiện có (chỉ đặt được nếu khối mới **nhỏ hơn thực sự** khối đỉnh tháp đó), hoặc bắt đầu một tháp mới. Tìm **số lượng tháp ít nhất** sau khi đặt hết $n$ khối.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $k_1, \\dots, k_n$.',
    output_format: 'Số lượng tháp tối thiểu.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ k_i ≤ 10^9',
    samples: [{ input: '5\n3 8 2 1 5', output: '2', explanation: 'Tháp 1: [3, 2, 1]; Tháp 2: [8, 5].' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<int> tops; for(int i=0;i<n;i++){ int x; cin>>x; auto it=upper_bound(tops.begin(), tops.end(), x); if(it==tops.end()) tops.push_back(x); else *it=x; } cout<<tops.size()<<"\\n"; }`,
    solution_py: `import sys, bisect\ndata = list(map(int, sys.stdin.read().split()))\ntops = []\nfor x in data[1:]:\n    idx = bisect.bisect_right(tops, x)\n    if idx == len(tops):\n        tops.append(x)\n    else:\n        tops[idx] = x\nprint(len(tops))\n`,
    genTests() {
      const rng = makeRng(907);
      const sets = [[3, 8, 2, 1, 5], [5, 5, 5, 5], [5, 4, 3, 2, 1], [1, 2, 3, 4, 5]];
      for (let t = 0; t < 8; t++) {
        const n = t === 7 ? 30000 : rng.int(20, 1000);
        sets.push(Array.from({ length: n }, () => rng.int(1, 500)));
      }
      return sets.map((arr) => {
        const tops = [];
        for (const x of arr) {
          let l = 0, r = tops.length;
          while (l < r) {
            const m = (l + r) >> 1;
            if (tops[m] > x) r = m; else l = m + 1;
          }
          if (l === tops.length) tops.push(x); else tops[l] = x;
        }
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: `${tops.length}\n` };
      });
    },
  },
  {
    code: 'GR08',
    title: 'Liên hoan phim nhiều thành viên (Movie Festival II)',
    topic_slug: 'tham-lam',
    difficulty: 5,
    week: 4,
    is_required: false,
    tags: ['Tham lam', 'Multiset'],
    source_name: 'CSES Problem Set – Movie Festival II (1632)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1632',
    statement_md: `Câu lạc bộ Tin học có $k$ thành viên cùng đi xem liên hoan phim gồm $n$ bộ phim $[a_i, b_i]$. Mỗi bộ phim chỉ được tối đa $1$ thành viên xem, và mỗi thành viên tại một thời điểm chỉ xem được $1$ phim. Tìm tổng số bộ phim tối đa cả nhóm xem được.`,
    input_format: 'Dòng 1: $n, k$. $n$ dòng sau mỗi dòng chứa hai số nguyên $a_i < b_i$.',
    output_format: 'Tổng số bộ phim tối đa cả nhóm xem được.',
    constraints_text: '1 ≤ k ≤ n ≤ 10^5; 1 ≤ a_i < b_i ≤ 10^9',
    samples: [{ input: '5 2\n1 5\n8 10\n3 6\n2 5\n6 9', output: '4' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,k; cin>>n>>k; vector<pair<int,int>> mv(n); for(auto &[b,a]:mv) cin>>a>>b; sort(mv.begin(),mv.end()); multiset<int> freeAt; for(int i=0;i<k;i++) freeAt.insert(0); int ans=0; for(auto [b,a]:mv){ auto it = freeAt.upper_bound(a); if(it!=freeAt.begin()){ --it; freeAt.erase(it); freeAt.insert(b); ans++; } } cout<<ans<<"\\n"; }`,
    solution_py: `import sys, bisect\ndata = list(map(int, sys.stdin.read().split()))\nn, k = data[0], data[1]\nmv = sorted((data[2*i+3], data[2*i+2]) for i in range(n))\n# Maintain sorted list of member finish times\nfree_at = [0] * k\nans = 0\nfor b, a in mv:\n    idx = bisect.bisect_right(free_at, a) - 1\n    if idx >= 0:\n        free_at.pop(idx)\n        bisect.insort(free_at, b)\n        ans += 1\nprint(ans)\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(908);
      const sets = [[2, [[1, 5], [8, 10], [3, 6], [2, 5], [6, 9]]], [1, [[1, 3], [2, 5], [3, 6]]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 5000 : rng.int(10, 400);
        const k = rng.int(1, Math.min(n, 200));
        sets.push([k, Array.from({ length: n }, () => {
          const a = rng.int(1, 10000);
          return [a, a + rng.int(1, 500)];
        })]);
      }
      return sets.map(([k, mvRaw]) => {
        const mv = [...mvRaw].sort((x, y) => (x[1] !== y[1] ? x[1] - y[1] : x[0] - y[0]));
        const freeAt = Array(k).fill(0);
        let ans = 0;
        for (const [a, b] of mv) {
          let l = 0, r = freeAt.length;
          while (l < r) { const m = (l + r) >> 1; if (freeAt[m] <= a) l = m + 1; else r = m; }
          const idx = l - 1;
          if (idx >= 0) {
            freeAt.splice(idx, 1);
            let il = 0, ir = freeAt.length;
            while (il < ir) { const m = (il + ir) >> 1; if (freeAt[m] < b) il = m + 1; else ir = m; }
            freeAt.splice(il, 0, b);
            ans++;
          }
        }
        return { input: `${mvRaw.length} ${k}\n` + mvRaw.map(([a, b]) => `${a} ${b}`).join('\n') + '\n', output: `${ans}\n` };
      });
    },
  },

  // ================= TOPIC 10: STACK, QUEUE, DEQUE, PQ, SET/MAP =================
  {
    code: 'DS01',
    title: 'Kiểm tra dãy ngoặc hợp lệ (Stack)',
    topic_slug: 'cau-truc-du-lieu-stl',
    difficulty: 1,
    week: 4,
    is_required: true,
    tags: ['Stack'],
    source_name: 'VNOJ / LeetCode 20 – Valid Parentheses',
    source_platform: 'VNOJ',
    source_url: 'https://oj.vnoj.org/problem/parentheses',
    statement_md: `Cho $t$ xâu chỉ gồm các ký tự ngoặc \`()\`, \`[]\`, \`{}\`. Với mỗi xâu, kiểm tra xem dãy ngoặc có đúng quy tắc đóng mở hay không.`,
    input_format: 'Dòng 1: $t$. $t$ dòng sau mỗi dòng một xâu ngoặc không rỗng.',
    output_format: 'Gồm $t$ dòng, in `YES` nếu hợp lệ, `NO` nếu không hợp lệ.',
    constraints_text: '1 ≤ t ≤ 100; tổng độ dài các xâu ≤ 2·10^5',
    samples: [{ input: '3\n([]){}\n([)]\n(((', output: 'YES\nNO\nNO' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nbool ok(const string& s){ string st; for(char c:s){ if(c=='('||c=='['||c=='{') st.push_back(c); else { if(st.empty()) return false; char o=st.back(); st.pop_back(); if((c==')'&&o!='(')||(c==']'&&o!='[')||(c=='}'&&o!='{')) return false; } } return st.empty(); }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int t; cin>>t; while(t--){ string s; cin>>s; cout<<(ok(s)?"YES\\n":"NO\\n"); } }`,
    solution_py: `import sys\nmp = {')': '(', ']': '[', '}': '{'}\ndef ok(s):\n    st = []\n    for c in s:\n        if c in '([{': st.append(c)\n        else:\n            if not st or st[-1] != mp[c]: return False\n            st.pop()\n    return not st\nlines = sys.stdin.read().split()[1:]\nprint("\\n".join("YES" if ok(s) else "NO" for s in lines))\n`,
    genTests() {
      const check = (s) => {
        const st = [];
        const mp = { ')': '(', ']': '[', '}': '{' };
        for (const c of s) {
          if ('([{'.includes(c)) st.push(c);
          else { if (!st.length || st.pop() !== mp[c]) return 'NO'; }
        }
        return st.length === 0 ? 'YES' : 'NO';
      };
      const rng = makeRng(1001);
      const sets = [['([]){}', '([)]', '((('], [')', '()', '{}[]()']];
      for (let t = 0; t < 10; t++) {
        const arr = [];
        for (let i = 0; i < 20; i++) {
          if (i % 2 === 0) {
            let s = '';
            const pairs = ['()', '[]', '{}'];
            for (let k = 0; k < 25; k++) s = pairs[rng.int(0, 2)][0] + s + pairs[rng.int(0, 2)][1];
            arr.push(s);
          } else {
            arr.push(rng.str(30, '()[]{}'));
          }
        }
        sets.push(arr);
      }
      return sets.map((arr) => ({
        input: `${arr.length}\n${arr.join('\n')}\n`,
        output: arr.map(check).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'DS02',
    title: 'Hệ thống đăng ký tên tài khoản (Map)',
    topic_slug: 'cau-truc-du-lieu-stl',
    difficulty: 2,
    week: 4,
    is_required: true,
    tags: ['Map / Dictionary'],
    source_name: 'Codeforces Beta Round 4 (Div. 2) – Problem C: Registration System',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/4/C',
    statement_md: `Có $n$ yêu cầu tạo tài khoản theo thứ tự. Nếu tên \`s\` chưa từng xuất hiện, hệ thống chấp nhận và in ra \`OK\`. Nếu \`s\` đã tồn tại, hệ thống cấp tên mới \`s1\`, \`s2\`, \`s3\`... và in ra tên mới vừa cấp.`,
    input_format: 'Dòng 1: $n$. $n$ dòng tiếp theo mỗi dòng một xâu chữ thường `a`–`z`.',
    output_format: 'Gồm $n$ dòng tương ứng phản hồi của hệ thống.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ |s| ≤ 32',
    samples: [{ input: '4\nabacaba\nacaba\nabacaba\nacab', output: 'OK\nOK\nabacaba1\nOK' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; unordered_map<string,int> mp; while(n--){ string s; cin>>s; int c=mp[s]++; if(c==0) cout<<"OK\\n"; else cout<<s<<c<<"\\n"; } }`,
    solution_py: `import sys\nwords = sys.stdin.read().split()[1:]\nmp = {}\nout = []\nfor w in words:\n    c = mp.get(w, 0)\n    mp[w] = c + 1\n    out.append("OK" if c == 0 else f"{w}{c}")\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1002);
      const sets = [['abacaba', 'acaba', 'abacaba', 'acab'], ['user', 'user', 'user', 'user']];
      for (let t = 0; t < 10; t++) {
        const pool = Array.from({ length: 40 }, () => rng.str(rng.int(3, 8)));
        const n = t === 9 ? 15000 : 200;
        sets.push(Array.from({ length: n }, () => rng.choice(pool)));
      }
      return sets.map((ws) => {
        const mp = new Map();
        const out = ws.map((w) => {
          const c = mp.get(w) || 0;
          mp.set(w, c + 1);
          return c === 0 ? 'OK' : `${w}${c}`;
        });
        return { input: `${ws.length}\n${ws.join('\n')}\n`, output: out.join('\n') + '\n' };
      });
    },
  },
  {
    code: 'DS03',
    title: 'Vòng tròn Josephus I (Queue)',
    topic_slug: 'cau-truc-du-lieu-stl',
    difficulty: 2,
    week: 4,
    is_required: true,
    tags: ['Queue'],
    source_name: 'CSES Problem Set – Josephus Problem I (2162)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2162',
    statement_md: `Có $n$ bạn nhỏ ngồi thành vòng tròn đánh số $1, 2, \\dots, n$. Bắt đầu từ bạn số $1$, cứ bỏ qua 1 bạn thì loại bạn kế tiếp ra khỏi vòng tròn cho đến khi không còn ai. Hãy in ra thứ tự các bạn bị loại.`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'Một dòng gồm $n$ số nguyên là thứ tự rời vòng tròn.',
    constraints_text: '1 ≤ n ≤ 2·10^5',
    samples: [{ input: '7', output: '2 4 6 1 5 3 7' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; queue<int> q; for(int i=1;i<=n;i++) q.push(i); bool skip=true, first=true; while(!q.empty()){ int u=q.front(); q.pop(); if(skip) q.push(u); else { if(!first) cout<<" "; first=false; cout<<u; } skip=!skip; } cout<<"\\n"; }`,
    solution_py: `from collections import deque\nn = int(input())\nq = deque(range(1, n + 1))\nout = []\nwhile q:\n    q.append(q.popleft())\n    out.append(str(q.popleft()))\nprint(" ".join(out))\n`,
    genTests() {
      const ns = [7, 1, 2, 3, 4, 10, 15, 100, 999, 5000, 20000, 50000];
      return ns.map((n) => {
        const q = Array.from({ length: n }, (_, i) => i + 1);
        let head = 0;
        const out = [];
        while (head < q.length) {
          q.push(q[head++]);
          out.push(q[head++]);
        }
        return { input: `${n}\n`, output: out.join(' ') + '\n' };
      });
    },
  },
  {
    code: 'DS04',
    title: 'Phần tử nhỏ hơn gần nhất bên trái (Monotonic Stack)',
    topic_slug: 'cau-truc-du-lieu-stl',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Monotonic Stack'],
    source_name: 'CSES Problem Set – Nearest Smaller Values (1645)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1645',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, \\dots, x_n$. Với mỗi vị trí $i$ ($1 \\le i \\le n$), hãy tìm vị trí gần nhất bên trái $j < i$ sao cho $x_j < x_i$ (in ra $0$ nếu không tồn tại).`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $x_1, \\dots, x_n$.',
    output_format: 'Một dòng gồm $n$ số nguyên tương ứng kết quả từng vị trí.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '8\n2 5 1 4 8 3 2 5', output: '0 1 0 3 4 3 3 7' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<int> a(n), st; for(int i=0;i<n;i++){ cin>>a[i]; while(!st.empty() && a[st.back()]>=a[i]) st.pop_back(); cout<<(i?" ":"")<<(st.empty()?0:st.back()+1); st.push_back(i); } cout<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\na = data[1:]\nst = []\nout = []\nfor i, x in enumerate(a):\n    while st and a[st[-1]] >= x:\n        st.pop()\n    out.append("0" if not st else str(st[-1] + 1))\n    st.append(i)\nprint(" ".join(out))\n`,
    genTests() {
      const rng = makeRng(1004);
      const sets = [[2, 5, 1, 4, 8, 3, 2, 5], [5, 4, 3, 2, 1], [1, 2, 3, 4, 5]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(10, 800);
        sets.push(Array.from({ length: n }, () => rng.int(1, 1000)));
      }
      return sets.map((a) => {
        const st = [], out = [];
        for (let i = 0; i < a.length; i++) {
          while (st.length && a[st[st.length - 1]] >= a[i]) st.pop();
          out.push(st.length ? st[st.length - 1] + 1 : 0);
          st.push(i);
        }
        return { input: `${a.length}\n${a.join(' ')}\n`, output: out.join(' ') + '\n' };
      });
    },
  },
  {
    code: 'DS05',
    title: 'Bán vé hòa nhạc (Concert Tickets - Multiset)',
    topic_slug: 'cau-truc-du-lieu-stl',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Multiset', 'Tìm kiếm nhị phân'],
    source_name: 'CSES Problem Set – Concert Tickets (1091)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1091',
    statement_md: `Có $n$ tấm vé hòa nhạc với giá $h_1, \\dots, h_n$. Lần lượt $m$ khách hàng đến mua; khách thứ $i$ đưa ra mức giá tối đa $t_i$ họ sẵn sàng trả và sẽ nhận tấm vé đắt nhất còn lại có giá $\\le t_i$ (nếu không còn vé nào $\\le t_i$, in ra \`-1\`).`,
    input_format: 'Dòng 1: $n, m$. Dòng 2: $n$ giá vé $h_i$. Dòng 3: $m$ mức giá tối đa $t_j$.',
    output_format: 'Gồm $m$ dòng là giá vé từng khách mua được (hoặc `-1`).',
    constraints_text: '1 ≤ n, m ≤ 10^5; 1 ≤ h_i, t_j ≤ 10^9',
    samples: [{ input: '5 3\n5 3 7 8 5\n4 8 3', output: '3\n8\n-1' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; multiset<int> ms; for(int i=0;i<n;i++){ int x; cin>>x; ms.insert(x); } while(m--){ int t; cin>>t; auto it=ms.upper_bound(t); if(it==ms.begin()) cout<<-1<<"\\n"; else { --it; cout<<*it<<"\\n"; ms.erase(it); } } }`,
    solution_py: `import sys, bisect\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\nh = sorted(data[2:2+n])\nparent = list(range(n + 1))\ndef find(x):\n    while parent[x] != x:\n        parent[x] = parent[parent[x]]\n        x = parent[x]\n    return x\nout = []\nfor t in data[2+n:2+n+m]:\n    idx = bisect.bisect_right(h, t)\n    avail = find(idx)\n    if avail == 0:\n        out.append("-1")\n    else:\n        out.append(str(h[avail - 1]))\n        parent[avail] = find(avail - 1)\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1005);
      const sets = [[[5, 3, 7, 8, 5], [4, 8, 3]], [[10], [5, 10, 10]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 20000 : rng.int(10, 500);
        const m = t === 9 ? 20000 : rng.int(10, 500);
        sets.push([Array.from({ length: n }, () => rng.int(1, 1000)), Array.from({ length: m }, () => rng.int(1, 1000))]);
      }
      return sets.map(([hRaw, qRaw]) => {
        const h = [...hRaw].sort((a, b) => a - b);
        const n = h.length;
        const par = Array.from({ length: n + 1 }, (_, i) => i);
        const find = (x) => {
          while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; }
          return x;
        };
        const out = qRaw.map((t) => {
          let l = 0, r = n;
          while (l < r) { const mid = (l + r) >> 1; if (h[mid] <= t) l = mid + 1; else r = mid; }
          const av = find(l);
          if (av === 0) return '-1';
          par[av] = find(av - 1);
          return String(h[av - 1]);
        });
        return { input: `${hRaw.length} ${qRaw.length}\n${hRaw.join(' ')}\n${qRaw.join(' ')}\n`, output: out.join('\n') + '\n' };
      });
    },
  },
  {
    code: 'DS06',
    title: 'Ghép thanh kim loại chi phí nhỏ nhất (Priority Queue / Huffman)',
    topic_slug: 'cau-truc-du-lieu-stl',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Priority Queue', 'Min-Heap'],
    source_name: 'VNOJ QBSCHOOL / UVa 10954 – Add All (Nối dây)',
    source_platform: 'VNOJ',
    source_url: 'https://oj.vnoj.org/problem/heap1',
    statement_md: `Có $n$ thanh kim loại có độ dài $a_1, \\dots, a_n$. Mỗi lần hàn hai thanh độ dài $x$ và $y$ thành một thanh độ dài $x + y$ tốn chi phí bằng $x + y$. Tìm **tổng chi phí nhỏ nhất** để hàn tất cả thành 1 thanh duy nhất.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $a_1, \\dots, a_n$.',
    output_format: 'Tổng chi phí hàn tối thiểu.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ a_i ≤ 10^9',
    samples: [{ input: '4\n4 3 2 6', output: '29', explanation: 'Hàn (2,3)=5, hàn (4,5)=9, hàn (6,9)=15 → Tổng 5 + 9 + 15 = 29.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; priority_queue<long long, vector<long long>, greater<>> pq; for(int i=0;i<n;i++){ long long x; cin>>x; pq.push(x); } long long ans=0; while(pq.size()>1){ long long x=pq.top(); pq.pop(); long long y=pq.top(); pq.pop(); ans+=x+y; pq.push(x+y); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys, heapq\ndata = list(map(int, sys.stdin.read().split()))\nh = data[1:]\nheapq.heapify(h)\nans = 0\nwhile len(h) > 1:\n    s = heapq.heappop(h) + heapq.heappop(h)\n    ans += s\n    heapq.heappush(h, s)\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(1006);
      const sets = [[4, 3, 2, 6], [10], [1, 2, 3], [5, 5, 5, 5, 5]];
      for (let t = 0; t < 8; t++) {
        const n = t === 7 ? 25000 : rng.int(10, 600);
        sets.push(Array.from({ length: n }, () => rng.int(1, 1000000)));
      }
      return sets.map((arr) => {
        // Two-queue O(N log N) Huffman
        const q1 = [...arr].sort((a, b) => a - b).map(BigInt);
        const q2 = [];
        let i1 = 0, i2 = 0;
        const popMin = () => {
          if (i1 < q1.length && (i2 >= q2.length || q1[i1] <= q2[i2])) return q1[i1++];
          return q2[i2++];
        };
        let ans = 0n;
        while (q1.length - i1 + (q2.length - i2) > 1) {
          const s = popMin() + popMin();
          ans += s;
          q2.push(s);
        }
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'DS07',
    title: 'Phân phòng khách sạn (Room Allocation - Priority Queue)',
    topic_slug: 'cau-truc-du-lieu-stl',
    difficulty: 4,
    week: 4,
    is_required: false,
    tags: ['Priority Queue', 'Sắp xếp'],
    source_name: 'CSES Problem Set – Room Allocation (1164) (tính số phòng tối thiểu)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1164',
    statement_md: `Có $n$ vị khách đặt phòng khách sạn; khách thứ $i$ ở từ ngày $a_i$ đến hết ngày $b_i$ (hai khách chỉ ở chung 1 phòng nếu khách trước trả phòng vào ngày $< $ ngày nhận phòng của khách sau, tức $b_{\\text{trước}} < a_{\\text{sau}}$). Hãy tìm **số lượng phòng khách sạn ít nhất** cần có.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng chứa hai số nguyên dương $a_i \\le b_i$.',
    output_format: 'Số phòng ít nhất cần chuẩn bị.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ a_i ≤ b_i ≤ 10^9',
    samples: [{ input: '3\n1 2\n2 4\n4 4', output: '2', explanation: 'Ngày 2 có khách [1,2] và [2,4] trùng ngày, ngày 4 có [2,4] và [4,4] trùng ngày → cần 2 phòng.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<pair<int,int>> ev; for(int i=0;i<n;i++){ int a,b; cin>>a>>b; ev.push_back({a, -1}); ev.push_back({b, 1}); } sort(ev.begin(), ev.end()); int cur=0, ans=0; for(auto [t,tp]:ev){ if(tp==-1){ cur++; ans=max(ans,cur); } else cur--; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\na = sorted(data[1::2])\nb = sorted(data[2::2])\ni = j = cur = ans = 0\nwhile i < n:\n    if a[i] <= b[j]:\n        cur += 1\n        if cur > ans: ans = cur\n        i += 1\n    else:\n        cur -= 1\n        j += 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(1007);
      const sets = [[[1, 2], [2, 4], [4, 4]], [[1, 5], [6, 10]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 25000 : rng.int(10, 600);
        sets.push(Array.from({ length: n }, () => {
          const a = rng.int(1, 5000);
          return [a, a + rng.int(0, 300)];
        }));
      }
      return sets.map((segs) => {
        const a = segs.map((s) => s[0]).sort((x, y) => x - y);
        const b = segs.map((s) => s[1]).sort((x, y) => x - y);
        let i = 0, j = 0, cur = 0, ans = 0;
        while (i < a.length) {
          if (a[i] <= b[j]) { cur++; if (cur > ans) ans = cur; i++; }
          else { cur--; j++; }
        }
        return { input: `${segs.length}\n` + segs.map(([x, y]) => `${x} ${y}`).join('\n') + '\n', output: `${ans}\n` };
      });
    },
  },
  {
    code: 'DS08',
    title: 'Hình chữ nhật quảng cáo lớn nhất (Advertisement - Histogram Stack)',
    topic_slug: 'cau-truc-du-lieu-stl',
    difficulty: 5,
    week: 4,
    is_required: false,
    tags: ['Monotonic Stack', 'Histogram'],
    source_name: 'CSES Problem Set – Advertisement (1142)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1142',
    statement_md: `Hàng rào gồm $n$ tấm ván ghép sát nhau, mỗi tấm rộng $1$ đơn vị và tấm thứ $i$ cao $k_i$ đơn vị. Hãy tìm diện tích lớn nhất của một tấm biển quảng cáo hình chữ nhật có thể gắn nằm gọn trên hàng rào.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $k_1, \\dots, k_n$.',
    output_format: 'Diện tích hình chữ nhật lớn nhất.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ k_i ≤ 10^9',
    samples: [{ input: '8\n4 1 5 3 3 2 4 1', output: '10', explanation: 'Ghép 5 cột giữa cao tối thiểu 2 (5×2=10) hoặc 3 cột cao 3 (3×3=9) → max 10.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<long long> h(n+1,0); for(int i=0;i<n;i++) cin>>h[i]; vector<int> st; long long ans=0; for(int i=0;i<=n;i++){ while(!st.empty() && h[st.back()]>=h[i]){ long long height=h[st.back()]; st.pop_back(); long long w = st.empty()? i : i - st.back() - 1; ans=max(ans, height*w); } st.push_back(i); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nh = data[1:] + [0]\nst = []\nans = 0\nfor i, x in enumerate(h):\n    while st and h[st[-1]] >= x:\n        height = h[st.pop()]\n        w = i if not st else i - st[-1] - 1\n        area = height * w\n        if area > ans: ans = area\n    st.append(i)\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(1008);
      const sets = [[4, 1, 5, 3, 3, 2, 4, 1], [1000000000, 1000000000], [5]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(10, 800);
        sets.push(Array.from({ length: n }, () => rng.int(1, 1000000000)));
      }
      return sets.map((arr) => {
        const h = [...arr, 0];
        const st = [];
        let ans = 0n;
        for (let i = 0; i < h.length; i++) {
          while (st.length && h[st[st.length - 1]] >= h[i]) {
            const height = BigInt(h[st.pop()]);
            const w = BigInt(st.length === 0 ? i : i - st[st.length - 1] - 1);
            const area = height * w;
            if (area > ans) ans = area;
          }
          st.push(i);
        }
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },

  // ================= TOPIC 11: QUY HOẠCH ĐỘNG (12 BÀI) =================
  {
    code: 'DP01',
    title: 'Chú ếch nhảy đá 1 (AtCoder DP A - Frog 1)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 1,
    week: 5,
    is_required: true,
    tags: ['DP cơ bản'],
    source_name: 'AtCoder Educational DP Contest – Problem A: Frog 1',
    source_platform: 'AtCoder',
    source_url: 'https://atcoder.jp/contests/dp/tasks/dp_a',
    statement_md: `Có $n$ hòn đá đánh số $1 \\dots n$, hòn đá $i$ có độ cao $h_i$. Chú ếch xuất phát từ hòn đá $1$, mỗi bước nhảy sang hòn $i+1$ hoặc $i+2$ với chi phí $|h_i - h_j|$. Tìm tổng chi phí nhỏ nhất để đến hòn đá $n$.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên $h_1, \\dots, h_n$.',
    output_format: 'Tổng chi phí tối thiểu.',
    constraints_text: '2 ≤ n ≤ 10^5; 1 ≤ h_i ≤ 10^4',
    samples: [{ input: '4\n10 30 40 20', output: '30', explanation: 'Nhảy 1 → 2 → 4 tốn |10-30| + |30-20| = 30.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<long long> h(n), dp(n,4e18); for(auto &x:h) cin>>x; dp[0]=0; for(int i=1;i<n;i++){ dp[i]=dp[i-1]+abs(h[i]-h[i-1]); if(i>1) dp[i]=min(dp[i], dp[i-2]+abs(h[i]-h[i-2])); } cout<<dp[n-1]<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]; h = data[1:]\ndp0, dp1 = 0, abs(h[1] - h[0])\nfor i in range(2, n):\n    dp0, dp1 = dp1, min(dp1 + abs(h[i] - h[i-1]), dp0 + abs(h[i] - h[i-2]))\nprint(dp1)\n`,
    genTests() {
      const rng = makeRng(1101);
      const sets = [[10, 30, 40, 20], [10, 10], [30, 10, 60, 10, 60, 50]];
      for (let t = 0; t < 9; t++) sets.push(Array.from({ length: t === 8 ? 30000 : rng.int(10, 800) }, () => rng.int(1, 10000)));
      return sets.map((h) => {
        const dp = Array(h.length).fill(0);
        dp[1] = Math.abs(h[1] - h[0]);
        for (let i = 2; i < h.length; i++) dp[i] = Math.min(dp[i - 1] + Math.abs(h[i] - h[i - 1]), dp[i - 2] + Math.abs(h[i] - h[i - 2]));
        return { input: `${h.length}\n${h.join(' ')}\n`, output: `${dp[h.length - 1]}\n` };
      });
    },
  },
  {
    code: 'DP02',
    title: 'Tổng xúc xắc (Dice Combinations)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 1,
    week: 5,
    is_required: true,
    tags: ['DP đếm cơ bản'],
    source_name: 'CSES Problem Set – Dice Combinations (1633)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1633',
    statement_md: `Đếm số cách tung một con xúc xắc $6$ mặt (giá trị $1 \\dots 6$) một hoặc nhiều lần sao cho tổng số chấm đúng bằng $n$. Kết quả chia lấy dư cho $10^9 + 7$.`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'Số cách chia dư cho $10^9 + 7$.',
    constraints_text: '1 ≤ n ≤ 2·10^5',
    samples: [{ input: '3', output: '4', explanation: '1+1+1, 1+2, 2+1 và 3.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst int MOD=1e9+7;\nint main(){ int n; cin>>n; vector<int> dp(n+1,0); dp[0]=1; for(int i=1;i<=n;i++) for(int d=1;d<=6 && d<=i;d++){ dp[i]+=dp[i-d]; if(dp[i]>=MOD) dp[i]-=MOD; } cout<<dp[n]<<"\\n"; }`,
    solution_py: `MOD = 10**9 + 7\nn = int(input())\ndp = [0] * (n + 1)\ndp[0] = 1\ns = 1\nfor i in range(1, n + 1):\n    dp[i] = s\n    s = (s + dp[i]) % MOD\n    if i >= 6:\n        s = (s - dp[i - 6]) % MOD\nprint(dp[n])\n`,
    genTests() {
      const ns = [3, 1, 2, 6, 7, 10, 50, 500, 5000, 50000, 100000, 200000];
      const maxN = 200000, M = 1000000007;
      const dp = new Int32Array(maxN + 1);
      dp[0] = 1;
      for (let i = 1; i <= maxN; i++) {
        let s = 0;
        for (let d = 1; d <= 6 && d <= i; d++) s = (s + dp[i - d]) % M;
        dp[i] = s;
      }
      return ns.map((n) => ({ input: `${n}\n`, output: `${dp[n]}\n` }));
    },
  },
  {
    code: 'DP03',
    title: 'Chú ếch nhảy đá K bước (AtCoder DP B - Frog 2)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 2,
    week: 5,
    is_required: true,
    tags: ['DP 1D'],
    source_name: 'AtCoder Educational DP Contest – Problem B: Frog 2',
    source_platform: 'AtCoder',
    source_url: 'https://atcoder.jp/contests/dp/tasks/dp_b',
    statement_md: `Tương tự bài Frog 1, nhưng từ hòn đá $i$ chú ếch có thể nhảy tới bất kỳ hòn đá $i + 1, i + 2, \\dots, i + k$. Tìm tổng chi phí nhỏ nhất để đến hòn đá $n$.`,
    input_format: 'Dòng 1: $n, k$. Dòng 2: $n$ số nguyên $h_1, \\dots, h_n$.',
    output_format: 'Chi phí nhỏ nhất.',
    constraints_text: '2 ≤ n ≤ 3·10^4; 1 ≤ k ≤ 100; 1 ≤ h_i ≤ 10^4',
    samples: [{ input: '5 3\n10 30 40 50 20', output: '30' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,k; cin>>n>>k; vector<int> h(n), dp(n, 2e9); for(int &x:h) cin>>x; dp[0]=0; for(int i=1;i<n;i++) for(int j=max(0,i-k); j<i; j++) dp[i]=min(dp[i], dp[j]+abs(h[i]-h[j])); cout<<dp[n-1]<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, k = data[0], data[1]\nh = data[2:]\ndp = [10**15] * n\ndp[0] = 0\nfor i in range(1, n):\n    hi = h[i]\n    lo = 0 if i < k else i - k\n    dp[i] = min(dp[j] + abs(hi - h[j]) for j in range(lo, i))\nprint(dp[-1])\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(1103);
      const sets = [[3, [10, 30, 40, 50, 20]], [1, [10, 20, 30]], [100, [10, 40, 20]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 8000 : rng.int(15, 400);
        const k = rng.int(2, 50);
        sets.push([k, Array.from({ length: n }, () => rng.int(1, 10000))]);
      }
      return sets.map(([k, h]) => {
        const dp = Array(h.length).fill(1e15);
        dp[0] = 0;
        for (let i = 1; i < h.length; i++)
          for (let j = Math.max(0, i - k); j < i; j++) dp[i] = Math.min(dp[i], dp[j] + Math.abs(h[i] - h[j]));
        return { input: `${h.length} ${k}\n${h.join(' ')}\n`, output: `${dp[h.length - 1]}\n` };
      });
    },
  },
  {
    code: 'DP04',
    title: 'Kỳ nghỉ mùa hè (AtCoder DP C - Vacation)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 2,
    week: 5,
    is_required: true,
    tags: ['DP trạng thái'],
    source_name: 'AtCoder Educational DP Contest – Problem C: Vacation',
    source_platform: 'AtCoder',
    source_url: 'https://atcoder.jp/contests/dp/tasks/dp_c',
    statement_md: `Kỳ nghỉ kéo dài $n$ ngày. Ngày thứ $i$, Taro chọn 1 trong 3 hoạt động: bơi biển (+$a_i$ điểm), bắt bọ (+$b_i$ điểm) hoặc làm bài tập (+$c_i$ điểm), với điều kiện **không làm cùng một hoạt động trong 2 ngày liên tiếp**. Tìm tổng điểm hạnh phúc lớn nhất.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng chứa ba số nguyên dương $a_i, b_i, c_i$.',
    output_format: 'Tổng điểm lớn nhất.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ a_i, b_i, c_i ≤ 10^4',
    samples: [{ input: '3\n10 40 70\n20 50 80\n30 60 90', output: '210', explanation: 'Ngày 1 chọn C (70), ngày 2 chọn B (50), ngày 3 chọn C (90) → 210.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; long long x=0,y=0,z=0; while(n--){ long long a,b,c; cin>>a>>b>>c; tie(x,y,z)=make_tuple(a+max(y,z), b+max(x,z), c+max(x,y)); } cout<<max({x,y,z})<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nx = y = z = 0\nidx = 1\nfor _ in range(n):\n    a = data[idx]; b = data[idx+1]; c = data[idx+2]; idx += 3\n    x, y, z = a + max(y, z), b + max(x, z), c + max(x, y)\nprint(max(x, y, z))\n`,
    genTests() {
      const rng = makeRng(1104);
      const sets = [[[10, 40, 70], [20, 50, 80], [30, 60, 90]], [[100, 10, 1]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 20000 : rng.int(10, 500);
        sets.push(Array.from({ length: n }, () => [rng.int(1, 10000), rng.int(1, 10000), rng.int(1, 10000)]));
      }
      return sets.map((rows) => {
        let x = 0, y = 0, z = 0;
        for (const [a, b, c] of rows) [x, y, z] = [a + Math.max(y, z), b + Math.max(x, z), c + Math.max(x, y)];
        return { input: `${rows.length}\n` + rows.map((r) => r.join(' ')).join('\n') + '\n', output: `${Math.max(x, y, z)}\n` };
      });
    },
  },
  {
    code: 'DP05',
    title: 'Đổi xu ít tờ nhất (Minimizing Coins)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 2,
    week: 5,
    is_required: true,
    tags: ['DP đổi xu'],
    source_name: 'CSES Problem Set – Minimizing Coins (1634)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1634',
    statement_md: `Cho $n$ mệnh giá tiền xu $c_1, \\dots, c_n$ (mỗi mệnh giá có vô hạn đồng) và tổng tiền $X$. Tìm **số đồng xu ít nhất** để tạo thành tổng $X$, hoặc in \`-1\` nếu không thể.`,
    input_format: 'Dòng 1: $n, X$. Dòng 2: $n$ mệnh giá nguyên dương $c_1, \\dots, c_n$.',
    output_format: 'Số xu ít nhất hoặc `-1`.',
    constraints_text: '1 ≤ n ≤ 100; 1 ≤ X ≤ 5·10^4; 1 ≤ c_i ≤ 5·10^4',
    samples: [{ input: '3 11\n1 5 7', output: '3', explanation: '5 + 5 + 1 = 11 (3 xu).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,X; cin>>n>>X; vector<int> c(n), dp(X+1, 1e9); for(int &v:c) cin>>v; dp[0]=0; for(int v:c) for(int s=v;s<=X;s++) dp[s]=min(dp[s], dp[s-v]+1); cout<<(dp[X]>=1e9?-1:dp[X])<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, X = data[0], data[1]\ncoins = data[2:]\nINF = 10**9\ndp = [INF] * (X + 1)\ndp[0] = 0\nfor c in coins:\n    for s in range(c, X + 1):\n        if dp[s - c] + 1 < dp[s]:\n            dp[s] = dp[s - c] + 1\nprint(-1 if dp[X] >= INF else dp[X])\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(1105);
      const sets = [[11, [1, 5, 7]], [7, [2, 4, 6]], [100, [1, 3, 4]]];
      for (let t = 0; t < 9; t++) {
        const X = t === 8 ? 30000 : rng.int(100, 4000);
        const n = rng.int(3, 40);
        sets.push([X, Array.from({ length: n }, () => rng.int(1, 500))]);
      }
      return sets.map(([X, coins]) => {
        const dp = new Int32Array(X + 1).fill(1e9);
        dp[0] = 0;
        for (const c of coins) for (let s = c; s <= X; s++) if (dp[s - c] + 1 < dp[s]) dp[s] = dp[s - c] + 1;
        return { input: `${coins.length} ${X}\n${coins.join(' ')}\n`, output: `${dp[X] >= 1e9 ? -1 : dp[X]}\n` };
      });
    },
  },
  {
    code: 'DP06',
    title: 'Bài toán Cái túi 0/1 (AtCoder DP D - Knapsack 1)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 3,
    week: 5,
    is_required: true,
    tags: ['Knapsack 0/1'],
    source_name: 'AtCoder Educational DP Contest – Problem D: Knapsack 1',
    source_platform: 'AtCoder',
    source_url: 'https://atcoder.jp/contests/dp/tasks/dp_d',
    statement_md: `Có $n$ đồ vật, vật thứ $i$ có trọng lượng $w_i$ và giá trị $v_i$. Chiếc túi chịu được trọng lượng tối đa $W$. Mỗi vật chỉ được chọn tối đa $1$ lần. Hãy tìm **tổng giá trị lớn nhất** có thể mang theo.`,
    input_format: 'Dòng 1: $n, W$. $n$ dòng sau mỗi dòng chứa hai số nguyên dương $w_i, v_i$.',
    output_format: 'Tổng giá trị lớn nhất.',
    constraints_text: '1 ≤ n ≤ 100; 1 ≤ W ≤ 5·10^4; 1 ≤ w_i ≤ W; 1 ≤ v_i ≤ 10^9',
    samples: [{ input: '3 8\n3 30\n4 50\n5 60', output: '90', explanation: 'Chọn vật 1 (3, 30) và vật 3 (5, 60) → tổng nặng 8, giá trị 90.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,W; cin>>n>>W; vector<long long> dp(W+1,0); while(n--){ int w; long long v; cin>>w>>v; for(int j=W;j>=w;j--) dp[j]=max(dp[j], dp[j-w]+v); } cout<<dp[W]<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, W = data[0], data[1]\ndp = [0] * (W + 1)\nidx = 2\nfor _ in range(n):\n    w = data[idx]; v = data[idx+1]; idx += 2\n    for j in range(W, w - 1, -1):\n        nv = dp[j - w] + v\n        if nv > dp[j]: dp[j] = nv\nprint(dp[W])\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(1106);
      const sets = [[8, [[3, 30], [4, 50], [5, 60]]], [5, [[5, 100]]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 80 : rng.int(5, 40);
        const W = t === 9 ? 25000 : rng.int(100, 3000);
        sets.push([W, Array.from({ length: n }, () => [rng.int(1, W), rng.int(1, 1000000000)])]);
      }
      return sets.map(([W, items]) => {
        const dp = Array(W + 1).fill(0n);
        for (const [w, v] of items) {
          const bv = BigInt(v);
          for (let j = W; j >= w; j--) if (dp[j - w] + bv > dp[j]) dp[j] = dp[j - w] + bv;
        }
        return { input: `${items.length} ${W}\n` + items.map(([w, v]) => `${w} ${v}`).join('\n') + '\n', output: `${dp[W]}\n` };
      });
    },
  },
  {
    code: 'DP07',
    title: 'Đường đi trên lưới có chướng ngại vật (Grid Paths)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 3,
    week: 5,
    is_required: true,
    tags: ['DP trên lưới'],
    source_name: 'CSES Problem Set – Grid Paths (1638)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1638',
    statement_md: `Cho lưới vuông $n \\times n$ gồm các ô trống \`.\` và bẫy \`*\`. Đếm số đường đi từ ô $(1, 1)$ đến ô $(n, n)$ nếu mỗi bước chỉ được sang phải hoặc xuống dưới và không đi vào bẫy. Kết quả chia dư cho $10^9 + 7$.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mô tả lưới.',
    output_format: 'Số đường đi chia lấy dư cho $10^9 + 7$.',
    constraints_text: '1 ≤ n ≤ 500',
    samples: [{ input: '4\n....\n.*..\n...*\n*...', output: '3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst int MOD=1e9+7;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<int> dp(n,0); for(int i=0;i<n;i++){ string s; cin>>s; for(int j=0;j<n;j++){ if(s[j]=='*') dp[j]=0; else if(i==0 && j==0) dp[j]=1; else { if(j>0){ dp[j]+=dp[j-1]; if(dp[j]>=MOD) dp[j]-=MOD; } } } } cout<<dp[n-1]<<"\\n"; }`,
    solution_py: `import sys\nMOD = 10**9 + 7\ndata = sys.stdin.read().split()\nn = int(data[0])\ndp = [0] * n\nfor i in range(n):\n    s = data[1 + i]\n    for j in range(n):\n        if s[j] == '*':\n            dp[j] = 0\n        elif i == 0 and j == 0:\n            dp[j] = 1\n        elif j > 0:\n            dp[j] = (dp[j] + dp[j-1]) % MOD\nprint(dp[-1])\n`,
    genTests() {
      const rng = makeRng(1107);
      const sets = [['....', '.*..', '...*', '*...'], ['*...', '....', '....', '....'], ['.']];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 350 : rng.int(5, 60);
        sets.push(Array.from({ length: n }, () => Array.from({ length: n }, () => (rng.next() < 0.15 ? '*' : '.')).join('')));
      }
      return sets.map((g) => {
        const n = g.length, M = 1000000007;
        const dp = new Int32Array(n);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            if (g[i][j] === '*') dp[j] = 0;
            else if (i === 0 && j === 0) dp[j] = 1;
            else if (j > 0) dp[j] = (dp[j] + dp[j - 1]) % M;
          }
        return { input: `${n}\n${g.join('\n')}\n`, output: `${dp[n - 1]}\n` };
      });
    },
  },
  {
    code: 'DP08',
    title: 'Khoảng cách chỉnh sửa xâu (Edit Distance)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 3,
    week: 5,
    is_required: true,
    tags: ['DP hai xâu', 'Levenshtein'],
    source_name: 'CSES Problem Set – Edit Distance (1639)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1639',
    statement_md: `Cho hai xâu $A$ và $B$. Mỗi phép biến đổi cho phép: thêm 1 ký tự, xóa 1 ký tự, hoặc thay thế 1 ký tự. Tìm **số phép biến đổi ít nhất** để biến xâu $A$ thành xâu $B$.`,
    input_format: 'Dòng 1: xâu $A$. Dòng 2: xâu $B$ (chỉ gồm chữ cái in hoa `A`–`Z`).',
    output_format: 'Khoảng cách chỉnh sửa nhỏ nhất.',
    constraints_text: '1 ≤ |A|, |B| ≤ 1500',
    samples: [{ input: 'LOVE\nMOVIE', output: '2', explanation: 'LOVE → MOVE → MOVIE (2 bước).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); string a,b; cin>>a>>b; int n=a.size(), m=b.size(); vector<int> dp(m+1); iota(dp.begin(),dp.end(),0); for(int i=1;i<=n;i++){ int prev=dp[0]; dp[0]=i; for(int j=1;j<=m;j++){ int tmp=dp[j]; if(a[i-1]==b[j-1]) dp[j]=prev; else dp[j]=1+min({prev, dp[j], dp[j-1]}); prev=tmp; } } cout<<dp[m]<<"\\n"; }`,
    solution_py: `import sys\na, b = sys.stdin.read().split()\nn, m = len(a), len(b)\ndp = list(range(m + 1))\nfor i in range(1, n + 1):\n    ai = a[i - 1]\n    ndp = [i] + [0] * m\n    for j in range(1, m + 1):\n        if ai == b[j - 1]:\n            ndp[j] = dp[j - 1]\n        else:\n            v = dp[j - 1]\n            if dp[j] < v: v = dp[j]\n            if ndp[j - 1] < v: v = ndp[j - 1]\n            ndp[j] = v + 1\n    dp = ndp\nprint(dp[m])\n`,
    time_limit_ms: 2500,
    genTests() {
      const rng = makeRng(1108);
      const pairs = [['LOVE', 'MOVIE'], ['ABC', 'ABC'], ['AAAA', 'BBBB'], ['A', 'Z']];
      for (let t = 0; t < 8; t++) {
        const l1 = t === 7 ? 700 : rng.int(10, 120);
        const l2 = t === 7 ? 700 : rng.int(10, 120);
        pairs.push([rng.str(l1, 'ABCDEF'), rng.str(l2, 'ABCDEF')]);
      }
      return pairs.map(([a, b]) => {
        const m = b.length;
        let dp = Array.from({ length: m + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
          const ndp = new Int32Array(m + 1);
          ndp[0] = i;
          for (let j = 1; j <= m; j++) {
            ndp[j] = a[i - 1] === b[j - 1] ? dp[j - 1] : 1 + Math.min(dp[j - 1], dp[j], ndp[j - 1]);
          }
          dp = ndp;
        }
        return { input: `${a}\n${b}\n`, output: `${dp[m]}\n` };
      });
    },
  },
  {
    code: 'DP09',
    title: 'Dãy con tăng nghiêm ngặt dài nhất (LIS O(N log N))',
    topic_slug: 'quy-hoach-dong',
    difficulty: 3,
    week: 5,
    is_required: true,
    tags: ['LIS', 'DP + Binary Search'],
    source_name: 'CSES Problem Set – Increasing Subsequence (1145)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1145',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, \\dots, x_n$. Tìm độ dài của **dãy con tăng nghiêm ngặt dài nhất** ($x_{i_1} < x_{i_2} < \\dots < x_{i_k}$ với $i_1 < i_2 < \\dots < i_k$).`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $x_1, \\dots, x_n$.',
    output_format: 'Độ dài dãy con tăng dài nhất.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '8\n7 3 5 3 6 2 9 8', output: '4', explanation: 'Dãy con [3, 5, 6, 9] có độ dài 4.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<int> t; for(int i=0;i<n;i++){ int x; cin>>x; auto it=lower_bound(t.begin(),t.end(),x); if(it==t.end()) t.push_back(x); else *it=x; } cout<<t.size()<<"\\n"; }`,
    solution_py: `import sys, bisect\ndata = list(map(int, sys.stdin.read().split()))\nt = []\nfor x in data[1:]:\n    idx = bisect.bisect_left(t, x)\n    if idx == len(t): t.append(x)\n    else: t[idx] = x\nprint(len(t))\n`,
    genTests() {
      const rng = makeRng(1109);
      const sets = [[7, 3, 5, 3, 6, 2, 9, 8], [5, 4, 3, 2, 1], [1, 2, 3, 4, 5], [7, 7, 7, 7]];
      for (let t = 0; t < 8; t++) sets.push(Array.from({ length: t === 7 ? 35000 : rng.int(20, 1000) }, () => rng.int(1, 100000)));
      return sets.map((arr) => {
        const tails = [];
        for (const x of arr) {
          let l = 0, r = tails.length;
          while (l < r) { const m = (l + r) >> 1; if (tails[m] >= x) r = m; else l = m + 1; }
          if (l === tails.length) tails.push(x); else tails[l] = x;
        }
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: `${tails.length}\n` };
      });
    },
  },
  {
    code: 'DP10',
    title: 'Trò chơi bốc điểm hai đầu (DP Đoạn - Removal Game)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 4,
    week: 5,
    is_required: true,
    tags: ['DP trên đoạn', 'Trò chơi đối kháng'],
    source_name: 'CSES Problem Set – Removal Game (1097)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1097',
    statement_md: `Trên bàn có dãy $n$ số nguyên $x_1, \\dots, x_n$. Hai người chơi lần lượt lấy số ở **đầu trái** hoặc **đầu phải** của dãy còn lại và cộng vào điểm của mình. Cả hai đều chơi tối ưu. Hãy tính **tổng điểm tối đa người đi trước** đạt được.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên $x_1, \\dots, x_n$.',
    output_format: 'Số điểm của người đi trước.',
    constraints_text: '1 ≤ n ≤ 1200; -10^9 ≤ x_i ≤ 10^9',
    samples: [{ input: '4\n4 5 1 3', output: '8', explanation: 'Người 1 lấy 4, Người 2 lấy 5, Người 1 lấy 3, Người 2 lấy 1 → Người 1 được 4 + 3... hoặc lấy 3 trước ép lấy 1 → 3 + 5 = 8!' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<long long> x(n), dp(n); long long sum=0; for(int i=0;i<n;i++){ cin>>x[i]; dp[i]=x[i]; sum+=x[i]; } for(int l=n-2;l>=0;l--) for(int r=l+1;r<n;r++) dp[r]=max(x[l]-dp[r], x[r]-dp[r-1]); cout<<(sum+dp[n-1])/2<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]; x = data[1:]\ndp = x[:]\nfor l in range(n - 2, -1, -1):\n    xl = x[l]\n    for r in range(l + 1, n):\n        v1 = xl - dp[r]\n        v2 = x[r] - dp[r - 1]\n        dp[r] = v1 if v1 > v2 else v2\nprint((sum(x) + dp[n - 1]) // 2)\n`,
    time_limit_ms: 2500,
    genTests() {
      const rng = makeRng(1110);
      const sets = [[4, 5, 1, 3], [10], [-5, 10, -2], [1, 100, 1, 1]];
      for (let t = 0; t < 8; t++) sets.push(Array.from({ length: t === 7 ? 700 : rng.int(10, 150) }, () => rng.int(-100000, 100000)));
      return sets.map((x) => {
        const n = x.length;
        const dp = x.map(BigInt);
        let sum = 0n;
        for (const v of dp) sum += v;
        for (let l = n - 2; l >= 0; l--) {
          const xl = BigInt(x[l]);
          for (let r = l + 1; r < n; r++) {
            const v1 = xl - dp[r], v2 = BigInt(x[r]) - dp[r - 1];
            dp[r] = v1 > v2 ? v1 : v2;
          }
        }
        return { input: `${n}\n${x.join(' ')}\n`, output: `${(sum + dp[n - 1]) / 2n}\n` };
      });
    },
  },
  {
    code: 'DP11',
    title: 'Thang máy tải trọng X (DP Bitmask - Elevator Rides)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 4,
    week: 5,
    is_required: true,
    tags: ['DP Bitmask'],
    source_name: 'CSES Problem Set – Elevator Rides (1653)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1653',
    statement_md: `Có $n$ người ($n \\le 17$) với cân nặng $w_1, \\dots, w_n$ cần đi thang máy có tải trọng tối đa $X$ cho mỗi chuyến. Hãy tìm **số chuyến thang máy ít nhất** để đưa hết $n$ người lên tầng.`,
    input_format: 'Dòng 1: $n, X$. Dòng 2: $n$ số nguyên dương $w_1, \\dots, w_n \\le X$.',
    output_format: 'Số chuyến thang máy tối thiểu.',
    constraints_text: '1 ≤ n ≤ 17; 1 ≤ w_i ≤ X ≤ 10^9',
    samples: [{ input: '4 10\n4 8 6 1', output: '2', explanation: 'Chuyến 1 chở (4, 6), chuyến 2 chở (8, 1).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int n; long long X; cin>>n>>X; vector<long long> w(n); for(auto &x:w) cin>>x; vector<pair<int,long long>> dp(1<<n, {n+1, 0}); dp[0]={1,0}; for(int m=1;m<(1<<n);m++){ for(int i=0;i<n;i++) if((m>>i)&1){ auto [r,last]=dp[m^(1<<i)]; if(last+w[i]<=X) dp[m]=min(dp[m], {r, last+w[i]}); else dp[m]=min(dp[m], {r+1, w[i]}); } } cout<<dp[(1<<n)-1].first<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, X = data[0], data[1]\nw = data[2:]\ndp_r = [n + 1] * (1 << n)\ndp_w = [0] * (1 << n)\ndp_r[0] = 1\nfor m in range(1, 1 << n):\n    br = n + 1; bw = 0\n    for i in range(n):\n        if (m >> i) & 1:\n            pm = m ^ (1 << i)\n            r = dp_r[pm]; lw = dp_w[pm] + w[i]\n            if lw > X:\n                r += 1; lw = w[i]\n            if r < br or (r == br and lw < bw):\n                br, bw = r, lw\n    dp_r[m] = br; dp_w[m] = bw\nprint(dp_r[-1])\n`,
    time_limit_ms: 2500,
    genTests() {
      const rng = makeRng(1111);
      const sets = [[10, [4, 8, 6, 1]], [10, [10, 10, 10]], [100, [10, 20, 30]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 16 : rng.int(5, 14);
        const X = rng.int(50, 500);
        sets.push([X, Array.from({ length: n }, () => rng.int(10, X))]);
      }
      return sets.map(([X, w]) => {
        const n = w.length;
        const dr = new Int32Array(1 << n).fill(n + 1);
        const dw = new Float64Array(1 << n);
        dr[0] = 1;
        for (let m = 1; m < 1 << n; m++) {
          let br = n + 1, bw = 0;
          for (let i = 0; i < n; i++) if ((m >> i) & 1) {
            const pm = m ^ (1 << i);
            let r = dr[pm], lw = dw[pm] + w[i];
            if (lw > X) { r++; lw = w[i]; }
            if (r < br || (r === br && lw < bw)) { br = r; bw = lw; }
          }
          dr[m] = br; dw[m] = bw;
        }
        return { input: `${n} ${X}\n${w.join(' ')}\n`, output: `${dr[(1 << n) - 1]}\n` };
      });
    },
  },
  {
    code: 'DP12',
    title: 'Đếm số không có hai chữ số kề giống nhau (DP Chữ số)',
    topic_slug: 'quy-hoach-dong',
    difficulty: 5,
    week: 5,
    is_required: false,
    tags: ['DP Chữ số (Digit DP)'],
    source_name: 'CSES Problem Set – Counting Numbers (2220)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2220',
    statement_md: `Cho hai số nguyên không âm $a, b$ ($0 \\le a \\le b \\le 10^{18}$). Hãy đếm xem trong đoạn $[a, b]$ có bao nhiêu số nguyên mà **không có hai chữ số đứng cạnh nhau nào giống nhau**.`,
    input_format: 'Một dòng chứa hai số nguyên không âm $a, b$.',
    output_format: 'Số lượng số thỏa mãn trong đoạn $[a, b]$.',
    constraints_text: '0 ≤ a ≤ b ≤ 10^18',
    samples: [{ input: '123 321', output: '171' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nlong long memo[20][11][2][2];\nstring S;\nlong long dfs(int pos,int prev,int tight,int started){\n  if(pos==(int)S.size()) return 1;\n  long long &res = memo[pos][prev][tight][started];\n  if(res!=-1) return res;\n  res=0; int lim = tight ? (S[pos]-'0') : 9;\n  for(int d=0;d<=lim;d++){\n    int nstarted = started || (d>0);\n    if(nstarted && d==prev) continue;\n    res += dfs(pos+1, nstarted?d:10, tight&&(d==lim), nstarted);\n  }\n  return res;\n}\nlong long countUpTo(long long x){ if(x<0) return 0; S=to_string(x); memset(memo,-1,sizeof(memo)); return dfs(0,10,1,0); }\nint main(){ long long a,b; cin>>a>>b; cout<<countUpTo(b)-countUpTo(a-1)<<"\\n"; }`,
    solution_py: `from functools import lru_cache\ndef count_up_to(x: int) -> int:\n    if x < 0: return 0\n    s = str(x)\n    @lru_cache(maxsize=None)\n    def dfs(pos, prev, tight, started):\n        if pos == len(s): return 1\n        lim = int(s[pos]) if tight else 9\n        total = 0\n        for d in range(lim + 1):\n            ns = started or (d > 0)\n            if ns and d == prev:\n                continue\n            total += dfs(pos + 1, d if ns else 10, tight and (d == lim), ns)\n        return total\n    return dfs(0, 10, True, False)\na, b = map(int, input().split())\nprint(count_up_to(b) - count_up_to(a - 1))\n`,
    genTests() {
      const countUpTo = (xv) => {
        const x = BigInt(xv);
        if (x < 0n) return 0n;
        const s = x.toString();
        const mp = new Map();
        const dfs = (pos, prev, tight, started) => {
          if (pos === s.length) return 1n;
          const key = `${pos},${prev},${tight},${started}`;
          if (mp.has(key)) return mp.get(key);
          const lim = tight ? Number(s[pos]) : 9;
          let tot = 0n;
          for (let d = 0; d <= lim; d++) {
            const ns = started || d > 0 ? 1 : 0;
            if (ns && d === prev) continue;
            tot += dfs(pos + 1, ns ? d : 10, tight && d === lim ? 1 : 0, ns);
          }
          mp.set(key, tot);
          return tot;
        };
        return dfs(0, 10, 1, 0);
      };
      const pairs = [
        ['123', '321'], ['0', '0'], ['0', '10'], ['0', '100'], ['11', '11'],
        ['1', '1000000'], ['987654321', '1234567890'], ['0', '1000000000000000000'],
        ['100000000000000000', '999999999999999999'], ['5555555555', '6666666666'],
        ['42', '424242424242'], ['999999999999999990', '1000000000000000000'],
      ];
      return pairs.map(([a, b]) => ({
        input: `${a} ${b}\n`,
        output: `${countUpTo(b) - countUpTo(BigInt(a) - 1n)}\n`,
      }));
    },
  },
];
