const { makeRng } = require('./rng');

// =========================================================================
// TOPICS 5 -> 8 (8 problems each = 32 problems)
// =========================================================================
module.exports = [
  // ================= TOPIC 5: SẮP XẾP & CHẶT NHỊ PHÂN =================
  {
    code: 'BS01',
    title: 'Đếm số giá trị phân biệt',
    topic_slug: 'sap-xep-tim-kiem-nhi-phan',
    difficulty: 1,
    week: 3,
    is_required: true,
    tags: ['Sắp xếp', 'Cơ bản'],
    source_name: 'CSES Problem Set – Distinct Numbers (1621)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1621',
    statement_md: `Cho danh sách gồm $n$ số nguyên dương. Hãy đếm xem có bao nhiêu **giá trị khác nhau** xuất hiện trong danh sách.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên $x_1, \\dots, x_n$.',
    output_format: 'Số lượng giá trị phân biệt.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '5\n2 3 2 2 3', output: '2' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<int> a(n); for(int &x:a) cin>>x; sort(a.begin(), a.end()); a.erase(unique(a.begin(), a.end()), a.end()); cout<<a.size()<<"\\n"; }`,
    solution_py: `import sys\ndata = sys.stdin.read().split()\nprint(len(set(data[1:])))\n`,
    genTests() {
      const rng = makeRng(501);
      const sets = [[2, 3, 2, 2, 3], [7], [1, 2, 3, 4, 5], [9, 9, 9, 9]];
      for (let t = 0; t < 8; t++) {
        const n = t === 7 ? 50000 : rng.int(20, 1500);
        sets.push(Array.from({ length: n }, () => rng.int(1, t % 2 === 0 ? 200 : 1000000000)));
      }
      return sets.map((a) => ({
        input: `${a.length}\n${a.join(' ')}\n`,
        output: `${new Set(a).size}\n`,
      }));
    },
  },
  {
    code: 'BS02',
    title: 'Truy vấn tìm kiếm nhị phân (Lower Bound)',
    topic_slug: 'sap-xep-tim-kiem-nhi-phan',
    difficulty: 1,
    week: 3,
    is_required: true,
    tags: ['Tìm kiếm nhị phân', 'lower_bound'],
    source_name: 'Codeforces EDU – Binary Search Step 1: Closest to the Right',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/edu/course/2/lesson/6/1/practice/contest/283911/problem/C',
    statement_md: `Cho mảng $n$ số nguyên được sắp xếp không giảm $a_1 \\le a_2 \\le \\dots \\le a_n$ và $q$ truy vấn. Mỗi truy vấn cho số nguyên $x$, hãy tìm chỉ số nhỏ nhất $i$ ($1 \\le i \\le n$) sao cho $a_i \\ge x$. Nếu không tồn tại phần tử nào $\\ge x$, in ra $n + 1$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ số nguyên không giảm. Dòng 3: $q$ số nguyên truy vấn.',
    output_format: 'Gồm $q$ dòng tương ứng kết quả từng truy vấn.',
    constraints_text: '1 ≤ n, q ≤ 10^5; -10^9 ≤ a_i, x ≤ 10^9',
    samples: [{ input: '5 5\n3 3 5 8 9\n2 4 8 1 10', output: '1\n3\n4\n1\n6' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<long long> a(n); for(auto &x:a) cin>>x; while(q--){ long long x; cin>>x; cout<<(lower_bound(a.begin(), a.end(), x)-a.begin()+1)<<"\\n"; } }`,
    solution_py: `import sys, bisect\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\na = data[2:2+n]\nqs = data[2+n:2+n+q]\nprint("\\n".join(str(bisect.bisect_left(a, x) + 1) for x in qs))\n`,
    genTests() {
      const rng = makeRng(502);
      const lb = (a, x) => {
        let l = 0, r = a.length;
        while (l < r) {
          const m = (l + r) >> 1;
          if (a[m] >= x) r = m;
          else l = m + 1;
        }
        return l + 1;
      };
      const sets = [[[3, 3, 5, 8, 9], [2, 4, 8, 1, 10]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 20000 : rng.int(10, 500);
        const q = t === 10 ? 20000 : rng.int(10, 500);
        const a = Array.from({ length: n }, () => rng.int(-100000, 100000)).sort((x, y) => x - y);
        const qs = Array.from({ length: q }, () => rng.int(-120000, 120000));
        sets.push([a, qs]);
      }
      return sets.map(([a, qs]) => ({
        input: `${a.length} ${qs.length}\n${a.join(' ')}\n${qs.join(' ')}\n`,
        output: qs.map((x) => lb(a, x)).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'BS03',
    title: 'Phân phối căn hộ (Apartments)',
    topic_slug: 'sap-xep-tim-kiem-nhi-phan',
    difficulty: 2,
    week: 3,
    is_required: true,
    tags: ['Sắp xếp', 'Hai con trỏ'],
    source_name: 'CSES Problem Set – Apartments (1084)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1084',
    statement_md: `Có $n$ người đăng ký thuê căn hộ và $m$ căn hộ trống. Người thứ $i$ mong muốn diện tích $a_i$ và chấp nhận mọi căn hộ có diện tích nằm trong đoạn $[a_i - k, a_i + k]$. Hãy ghép sao cho **nhiều người nhận được căn hộ nhất**.`,
    input_format: 'Dòng 1: $n, m, k$. Dòng 2: $n$ số nguyên $a_1, \\dots, a_n$. Dòng 3: $m$ số nguyên $b_1, \\dots, b_m$.',
    output_format: 'Số lượng người tối đa được nhận căn hộ.',
    constraints_text: '1 ≤ n, m ≤ 2·10^5; 0 ≤ k ≤ 10^9; 1 ≤ a_i, b_j ≤ 10^9',
    samples: [{ input: '4 3 5\n60 45 80 60\n30 60 75', output: '2' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; long long k; cin>>n>>m>>k; vector<long long> a(n), b(m); for(auto &x:a) cin>>x; for(auto &x:b) cin>>x; sort(a.begin(),a.end()); sort(b.begin(),b.end()); int i=0,j=0,ans=0; while(i<n && j<m){ if(abs(a[i]-b[j])<=k){ ans++; i++; j++; } else if(b[j]<a[i]-k) j++; else i++; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m, k = data[0], data[1], data[2]\na = sorted(data[3:3+n])\nb = sorted(data[3+n:3+n+m])\ni = j = ans = 0\nwhile i < n and j < m:\n    if abs(a[i] - b[j]) <= k:\n        ans += 1; i += 1; j += 1\n    elif b[j] < a[i] - k:\n        j += 1\n    else:\n        i += 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(503);
      const sets = [[5, [60, 45, 80, 60], [30, 60, 75]], [0, [10, 20, 30], [15, 20, 25]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 25000 : rng.int(10, 600);
        const m = t === 9 ? 25000 : rng.int(10, 600);
        const k = rng.int(0, 50);
        sets.push([k, Array.from({ length: n }, () => rng.int(1, 1000)), Array.from({ length: m }, () => rng.int(1, 1000))]);
      }
      return sets.map(([k, aRaw, bRaw]) => {
        const a = [...aRaw].sort((x, y) => x - y);
        const b = [...bRaw].sort((x, y) => x - y);
        let i = 0, j = 0, ans = 0;
        while (i < a.length && j < b.length) {
          if (Math.abs(a[i] - b[j]) <= k) { ans++; i++; j++; }
          else if (b[j] < a[i] - k) j++;
          else i++;
        }
        return { input: `${aRaw.length} ${bRaw.length} ${k}\n${aRaw.join(' ')}\n${bRaw.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'BS04',
    title: 'Vòng quay Mặt Trời (Ferris Wheel)',
    topic_slug: 'sap-xep-tim-kiem-nhi-phan',
    difficulty: 2,
    week: 3,
    is_required: true,
    tags: ['Sắp xếp', 'Tham lam hai đầu'],
    source_name: 'CSES Problem Set – Ferris Wheel (1090)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1090',
    statement_md: `Có $n$ em nhỏ muốn ngồi cabin vòng quay Mặt Trời, trọng lượng từng em là $p_1, \\dots, p_n$. Mỗi cabin chứa **tối đa 2 em nhỏ** và tổng trọng lượng trong mỗi cabin không vượt quá $x$. Tìm số cabin ít nhất cần dùng.`,
    input_format: 'Dòng 1: $n, x$. Dòng 2: $n$ số nguyên dương $p_i \\le x$.',
    output_format: 'Số cabin ít nhất cần dùng.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ p_i ≤ x ≤ 10^9',
    samples: [{ input: '4 10\n7 2 3 9', output: '3', explanation: 'Các cabin: (2, 7), (3), (9).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long x; cin>>n>>x; vector<long long> p(n); for(auto &v:p) cin>>v; sort(p.begin(),p.end()); int l=0,r=n-1,ans=0; while(l<=r){ if(p[l]+p[r]<=x) l++; r--; ans++; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, x = data[0], data[1]\np = sorted(data[2:])\nl, r, ans = 0, n - 1, 0\nwhile l <= r:\n    if p[l] + p[r] <= x:\n        l += 1\n    r -= 1\n    ans += 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(504);
      const sets = [[10, [7, 2, 3, 9]], [10, [5, 5, 5, 5]], [10, [10, 10, 10]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(10, 800);
        const x = rng.int(50, 1000);
        sets.push([x, Array.from({ length: n }, () => rng.int(1, x))]);
      }
      return sets.map(([x, pRaw]) => {
        const p = [...pRaw].sort((a, b) => a - b);
        let l = 0, r = p.length - 1, ans = 0;
        while (l <= r) {
          if (p[l] + p[r] <= x) l++;
          r--;
          ans++;
        }
        return { input: `${pRaw.length} ${x}\n${pRaw.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'BS05',
    title: 'Dây chuyền sản xuất nhà máy (Factory Machines)',
    topic_slug: 'sap-xep-tim-kiem-nhi-phan',
    difficulty: 3,
    week: 3,
    is_required: true,
    tags: ['Chặt nhị phân kết quả'],
    source_name: 'CSES Problem Set – Factory Machines (1620)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1620',
    statement_md: `Nhà máy có $n$ máy hoạt động song song. Máy thứ $i$ cần đúng $k_i$ giây để sản xuất xong $1$ sản phẩm. Hãy tìm **thời gian ngắn nhất** để cả nhà máy sản xuất được tổng cộng ít nhất $t$ sản phẩm.`,
    input_format: 'Dòng 1: $n, t$. Dòng 2: $n$ số nguyên dương $k_1, \\dots, k_n$.',
    output_format: 'Một số nguyên là thời gian tối thiểu (tính bằng giây).',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ t ≤ 10^9; 1 ≤ k_i ≤ 10^9',
    samples: [{ input: '3 7\n3 2 5', output: '8', explanation: 'Trong 8 giây: máy 1 làm 2, máy 2 làm 4, máy 3 làm 1 → tổng 7 sản phẩm.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long t; cin>>n>>t; vector<long long> k(n); long long mn=2e9; for(auto &x:k){ cin>>x; mn=min(mn,x); } long long lo=1, hi=mn*t, ans=hi; while(lo<=hi){ long long mid=lo+(hi-lo)/2, s=0; for(auto x:k){ s += mid/x; if(s>=t) break; } if(s>=t){ ans=mid; hi=mid-1; } else lo=mid+1; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, t = data[0], data[1]\nk = data[2:]\nlo, hi = 1, min(k) * t\nans = hi\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    s = 0\n    for x in k:\n        s += mid // x\n        if s >= t:\n            break\n    if s >= t:\n        ans = mid\n        hi = mid - 1\n    else:\n        lo = mid + 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(505);
      const sets = [[7, [3, 2, 5]], [1000000000, [1000000000]], [1, [5, 10, 15]]];
      for (let i = 0; i < 9; i++) {
        const n = i === 8 ? 25000 : rng.int(5, 500);
        const t = rng.int(10, 1000000000);
        sets.push([t, Array.from({ length: n }, () => rng.int(1, 1000000000))]);
      }
      return sets.map(([t, k]) => {
        let lo = 1n, hi = BigInt(Math.min(...k)) * BigInt(t), ans = hi;
        const bt = BigInt(t);
        while (lo <= hi) {
          const mid = (lo + hi) / 2n;
          let s = 0n;
          for (const x of k) {
            s += mid / BigInt(x);
            if (s >= bt) break;
          }
          if (s >= bt) { ans = mid; hi = mid - 1n; }
          else lo = mid + 1n;
        }
        return { input: `${k.length} ${t}\n${k.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'BS06',
    title: 'Chia mảng thành K đoạn liên tiếp (Array Division)',
    topic_slug: 'sap-xep-tim-kiem-nhi-phan',
    difficulty: 4,
    week: 3,
    is_required: true,
    tags: ['Chặt nhị phân kết quả', 'Tham lam'],
    source_name: 'CSES Problem Set – Array Division (1085)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1085',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, \\dots, x_n$. Bạn cần chia mảng thành đúng $k$ đoạn con liên tiếp không rỗng sao cho **tổng lớn nhất trong các đoạn con đạt giá trị nhỏ nhất có thể**.`,
    input_format: 'Dòng 1: $n, k$. Dòng 2: $n$ số nguyên dương $x_1, \\dots, x_n$.',
    output_format: 'Giá trị nhỏ nhất của tổng đoạn lớn nhất.',
    constraints_text: '1 ≤ k ≤ n ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '5 3\n2 4 7 3 5', output: '8', explanation: 'Chia thành [2, 4], [7], [3, 5] có tổng lần lượt 6, 7, 8 → max = 8.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,k; cin>>n>>k; vector<long long> a(n); long long lo=0, hi=0; for(auto &x:a){ cin>>x; lo=max(lo,x); hi+=x; } long long ans=hi; while(lo<=hi){ long long mid=lo+(hi-lo)/2, cur=0; int parts=1; for(auto x:a){ if(cur+x>mid){ parts++; cur=x; } else cur+=x; } if(parts<=k){ ans=mid; hi=mid-1; } else lo=mid+1; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, k = data[0], data[1]\na = data[2:]\nlo, hi = max(a), sum(a)\nans = hi\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    parts, cur = 1, 0\n    for x in a:\n        if cur + x > mid:\n            parts += 1\n            cur = x\n        else:\n            cur += x\n    if parts <= k:\n        ans = mid\n        hi = mid - 1\n    else:\n        lo = mid + 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(506);
      const sets = [[3, [2, 4, 7, 3, 5]], [1, [10, 20, 30]], [4, [5, 5, 5, 5]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 25000 : rng.int(10, 600);
        const k = rng.int(1, n);
        sets.push([k, Array.from({ length: n }, () => rng.int(1, 1000000000))]);
      }
      return sets.map(([k, a]) => {
        let lo = 0n, hi = 0n;
        for (const x of a) {
          const bx = BigInt(x);
          if (bx > lo) lo = bx;
          hi += bx;
        }
        let ans = hi;
        while (lo <= hi) {
          const mid = (lo + hi) / 2n;
          let parts = 1, cur = 0n;
          for (const x of a) {
            const bx = BigInt(x);
            if (cur + bx > mid) { parts++; cur = bx; }
            else cur += bx;
          }
          if (parts <= k) { ans = mid; hi = mid - 1n; }
          else lo = mid + 1n;
        }
        return { input: `${a.length} ${k}\n${a.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'BS07',
    title: 'Đặt bò vào chuồng (Aggressive Cows)',
    topic_slug: 'sap-xep-tim-kiem-nhi-phan',
    difficulty: 4,
    week: 3,
    is_required: false,
    tags: ['Chặt nhị phân kết quả', 'Sắp xếp'],
    source_name: 'SPOJ AGGRCOW / USACO – Aggressive Cows',
    source_platform: 'SPOJ / USACO',
    source_url: 'https://www.spoj.com/problems/AGGRCOW/',
    statement_md: `Trên một đường thẳng có $n$ ngăn chuồng tại các tọa độ nguyên $x_1, x_2, \\dots, x_n$. Cần xếp $c$ con bò vào các ngăn sao cho **khoảng cách nhỏ nhất giữa hai con bò bất kỳ là lớn nhất có thể**.`,
    input_format: 'Dòng 1: $n, c$ ($2 \\le c \\le n$). Dòng 2: $n$ số nguyên không âm $x_1, \\dots, x_n$.',
    output_format: 'Khoảng cách nhỏ nhất cực đại tìm được.',
    constraints_text: '2 ≤ c ≤ n ≤ 10^5; 0 ≤ x_i ≤ 10^9',
    samples: [{ input: '5 3\n1 2 8 4 9', output: '3', explanation: 'Đặt bò tại tọa độ 1, 4 và 8 (hoặc 9) có khoảng cách tối thiểu là 3.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,c; cin>>n>>c; vector<long long> x(n); for(auto &v:x) cin>>v; sort(x.begin(),x.end()); long long lo=0, hi=x.back()-x.front(), ans=0; while(lo<=hi){ long long mid=lo+(hi-lo)/2, last=x[0]; int cnt=1; for(int i=1;i<n;i++) if(x[i]-last>=mid){ cnt++; last=x[i]; } if(cnt>=c){ ans=mid; lo=mid+1; } else hi=mid-1; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, c = data[0], data[1]\nx = sorted(data[2:])\nlo, hi = 0, x[-1] - x[0]\nans = 0\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    cnt, last = 1, x[0]\n    for v in x[1:]:\n        if v - last >= mid:\n            cnt += 1\n            last = v\n    if cnt >= c:\n        ans = mid\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(507);
      const sets = [[3, [1, 2, 8, 4, 9]], [2, [0, 1000000000]], [4, [5, 5, 5, 5]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 25000 : rng.int(10, 600);
        const c = rng.int(2, n);
        sets.push([c, Array.from({ length: n }, () => rng.int(0, 1000000000))]);
      }
      return sets.map(([c, arr]) => {
        const x = [...arr].sort((a, b) => a - b);
        let lo = 0, hi = x[x.length - 1] - x[0], ans = 0;
        while (lo <= hi) {
          const mid = Math.floor((lo + hi) / 2);
          let cnt = 1, last = x[0];
          for (let i = 1; i < x.length; i++) if (x[i] - last >= mid) { cnt++; last = x[i]; }
          if (cnt >= c) { ans = mid; lo = mid + 1; } else hi = mid - 1;
        }
        return { input: `${arr.length} ${c}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'BS08',
    title: 'Phần tử trung vị trong bảng nhân N×N',
    topic_slug: 'sap-xep-tim-kiem-nhi-phan',
    difficulty: 5,
    week: 3,
    is_required: false,
    tags: ['Chặt nhị phân kết quả', 'Đếm ước'],
    source_name: 'CSES Problem Set – Multiplication Table (2422)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2422',
    statement_md: `Xét bảng cửu chương kích thước $n \\times n$ ($n$ là số nguyên dương **lẻ**), trong đó ô $(i, j)$ chứa giá trị $i \\times j$. Nếu sắp xếp toàn bộ $n^2$ phần tử của bảng theo thứ tự không giảm, phần tử đứng chính giữa (thứ $\\frac{n^2+1}{2}$) có giá trị bằng bao nhiêu?`,
    input_format: 'Một số nguyên dương lẻ $n$.',
    output_format: 'Giá trị trung vị của bảng nhân $n \\times n$.',
    constraints_text: '1 ≤ n < 10^6 (n lẻ)',
    samples: [{ input: '3', output: '3', explanation: 'Bảng 3×3 gồm [1, 2, 2, 3, 3, 4, 6, 6, 9], phần tử thứ 5 là 3.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ long long n; cin>>n; long long need=(n*n+1)/2, lo=1, hi=n*n, ans=hi; while(lo<=hi){ long long mid=lo+(hi-lo)/2, cnt=0; for(long long i=1;i<=n;i++) cnt += min(n, mid/i); if(cnt>=need){ ans=mid; hi=mid-1; } else lo=mid+1; } cout<<ans<<"\\n"; }`,
    solution_py: `n = int(input())\nneed = (n * n + 1) // 2\nlo, hi = 1, n * n\nans = hi\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    cnt = 0\n    for i in range(1, n + 1):\n        q = mid // i\n        cnt += n if q > n else q\n    if cnt >= need:\n        ans = mid\n        hi = mid - 1\n    else:\n        lo = mid + 1\nprint(ans)\n`,
    time_limit_ms: 2500,
    genTests() {
      const ns = [3, 1, 5, 7, 11, 99, 999, 4999, 19999, 49999, 99999, 199999];
      return ns.map((n) => {
        const bn = BigInt(n);
        const need = (bn * bn + 1n) / 2n;
        let lo = 1n, hi = bn * bn, ans = hi;
        while (lo <= hi) {
          const mid = (lo + hi) / 2n;
          let cnt = 0n;
          for (let i = 1n; i <= bn; i++) {
            const q = mid / i;
            cnt += q > bn ? bn : q;
          }
          if (cnt >= need) { ans = mid; hi = mid - 1n; } else lo = mid + 1n;
        }
        return { input: `${n}\n`, output: `${ans}\n` };
      });
    },
  },

  // ================= TOPIC 6: HAI CON TRỎ & CỬA SỔ TRƯỢT =================
  {
    code: 'TP01',
    title: 'Trộn hai dãy đã sắp xếp',
    topic_slug: 'hai-con-tro',
    difficulty: 1,
    week: 3,
    is_required: true,
    tags: ['Hai con trỏ'],
    source_name: 'Codeforces EDU – Two Pointers Step 1: Merging Arrays',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/edu/course/2/lesson/9/1/practice/contest/307092/problem/A',
    statement_md: `Cho hai mảng nguyên $A$ (gồm $n$ phần tử) và $B$ (gồm $m$ phần tử) đều đã được sắp xếp không giảm. Hãy trộn hai mảng thành một mảng duy nhất gồm $n + m$ phần tử cũng theo thứ tự không giảm.`,
    input_format: 'Dòng 1: $n, m$. Dòng 2: $n$ số nguyên của $A$. Dòng 3: $m$ số nguyên của $B$.',
    output_format: 'Một dòng chứa $n + m$ số nguyên sau khi trộn.',
    constraints_text: '1 ≤ n, m ≤ 10^5; -10^9 ≤ A_i, B_j ≤ 10^9',
    samples: [{ input: '6 7\n1 6 9 13 18 18\n2 3 8 13 15 21 25', output: '1 2 3 6 8 9 13 13 15 18 18 21 25' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<int> a(n), b(m); for(int &x:a) cin>>x; for(int &x:b) cin>>x; int i=0,j=0; bool f=true; while(i<n||j<m){ int v; if(j==m || (i<n && a[i]<=b[j])) v=a[i++]; else v=b[j++]; if(!f) cout<<" "; f=false; cout<<v; } cout<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\nres = sorted(data[2:2+n+m])\nprint(" ".join(map(str, res)))\n`,
    genTests() {
      const rng = makeRng(601);
      const sets = [[[1, 6, 9, 13, 18, 18], [2, 3, 8, 13, 15, 21, 25]], [[1], [2]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 20000 : rng.int(10, 500);
        const m = t === 9 ? 20000 : rng.int(10, 500);
        const a = Array.from({ length: n }, () => rng.int(-10000, 10000)).sort((x, y) => x - y);
        const b = Array.from({ length: m }, () => rng.int(-10000, 10000)).sort((x, y) => x - y);
        sets.push([a, b]);
      }
      return sets.map(([a, b]) => ({
        input: `${a.length} ${b.length}\n${a.join(' ')}\n${b.join(' ')}\n`,
        output: [...a, ...b].sort((x, y) => x - y).join(' ') + '\n',
      }));
    },
  },
  {
    code: 'TP02',
    title: 'Kiểm tra cặp phần tử có tổng bằng X',
    topic_slug: 'hai-con-tro',
    difficulty: 2,
    week: 3,
    is_required: true,
    tags: ['Hai con trỏ', 'Sắp xếp'],
    source_name: 'CSES Problem Set – Sum of Two Values (1640) (đếm số cặp)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1640',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $a_1, \\dots, a_n$ và số nguyên dương $X$. Hãy đếm số cặp chỉ số $(i, j)$ với $1 \\le i < j \\le n$ sao cho $a_i + a_j = X$.`,
    input_format: 'Dòng 1: $n, X$. Dòng 2: $n$ số nguyên dương $a_1, \\dots, a_n$.',
    output_format: 'Số lượng cặp $(i, j)$ có tổng bằng $X$.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ a_i, X ≤ 10^9',
    samples: [{ input: '4 8\n2 7 5 1', output: '1', explanation: 'Chỉ có duy nhất cặp (7, 1) có tổng bằng 8.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long X; cin>>n>>X; map<long long,long long> mp; long long ans=0; for(int i=0;i<n;i++){ long long v; cin>>v; if(mp.count(X-v)) ans += mp[X-v]; mp[v]++; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, X = data[0], data[1]\ncnt = {}\nans = 0\nfor v in data[2:]:\n    ans += cnt.get(X - v, 0)\n    cnt[v] = cnt.get(v, 0) + 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(602);
      const sets = [[8, [2, 7, 5, 1]], [10, [5, 5, 5, 5]], [100, [1, 2, 3]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(20, 800);
        const X = rng.int(10, 200);
        sets.push([X, Array.from({ length: n }, () => rng.int(1, 200))]);
      }
      return sets.map(([X, arr]) => {
        const mp = new Map();
        let ans = 0n;
        for (const v of arr) {
          ans += BigInt(mp.get(X - v) || 0);
          mp.set(v, (mp.get(v) || 0) + 1);
        }
        return { input: `${arr.length} ${X}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'TP03',
    title: 'Đếm đoạn con dương có tổng bằng X (Subarray Sums I)',
    topic_slug: 'hai-con-tro',
    difficulty: 2,
    week: 3,
    is_required: true,
    tags: ['Cửa sổ trượt', 'Hai con trỏ'],
    source_name: 'CSES Problem Set – Subarray Sums I (1660)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1660',
    statement_md: `Cho mảng gồm $n$ số **nguyên dương** $a_1, \\dots, a_n$ và số nguyên dương $X$. Hãy đếm xem có bao nhiêu đoạn con liên tiếp có tổng đúng bằng $X$.`,
    input_format: 'Dòng 1: $n, X$. Dòng 2: $n$ số nguyên dương $a_1, \\dots, a_n$.',
    output_format: 'Số đoạn con liên tiếp có tổng bằng $X$.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ a_i, X ≤ 10^9',
    samples: [{ input: '5 7\n2 4 1 2 7', output: '3', explanation: 'Các đoạn [2,4,1], [4,1,2] và [7].' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long X; cin>>n>>X; vector<long long> a(n); for(auto &v:a) cin>>v; long long s=0, ans=0; int l=0; for(int r=0;r<n;r++){ s+=a[r]; while(l<=r && s>X) s-=a[l++]; if(s==X) ans++; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, X = data[0], data[1]\na = data[2:]\ns = l = ans = 0\nfor r, v in enumerate(a):\n    s += v\n    while l <= r and s > X:\n        s -= a[l]\n        l += 1\n    if s == X:\n        ans += 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(603);
      const sets = [[7, [2, 4, 1, 2, 7]], [5, [1, 1, 1, 1, 1]], [3, [1, 1, 1, 1, 1]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(20, 800);
        const X = rng.int(10, 100);
        sets.push([X, Array.from({ length: n }, () => rng.int(1, 25))]);
      }
      return sets.map(([X, a]) => {
        let s = 0, l = 0, ans = 0;
        for (let r = 0; r < a.length; r++) {
          s += a[r];
          while (l <= r && s > X) s -= a[l++];
          if (s === X) ans++;
        }
        return { input: `${a.length} ${X}\n${a.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'TP04',
    title: 'Đoạn đọc sách dài nhất trong thời gian T (Books)',
    topic_slug: 'hai-con-tro',
    difficulty: 3,
    week: 3,
    is_required: true,
    tags: ['Cửa sổ trượt'],
    source_name: 'Codeforces Round 171 (Div. 2) – Problem B: Books',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/279/B',
    statement_md: `Trên kệ có $n$ cuốn sách xếp liên tiếp, cuốn thứ $i$ cần $a_i$ phút để đọc xong. Học sinh có $t$ phút rảnh và muốn chọn một **đoạn sách liên tiếp** dài nhất sao cho tổng thời gian đọc không vượt quá $t$.`,
    input_format: 'Dòng 1: $n, t$. Dòng 2: $n$ số nguyên dương $a_1, \\dots, a_n$.',
    output_format: 'Số cuốn sách liên tiếp nhiều nhất đọc được.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ t ≤ 10^9; 1 ≤ a_i ≤ 10^4',
    samples: [{ input: '4 5\n3 1 2 1', output: '3', explanation: 'Chọn 3 cuốn cuối [1, 2, 1] tốn 4 ≤ 5 phút.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long t; cin>>n>>t; vector<long long> a(n); for(auto &x:a) cin>>x; long long s=0; int l=0, best=0; for(int r=0;r<n;r++){ s+=a[r]; while(s>t) s-=a[l++]; best=max(best, r-l+1); } cout<<best<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, t = data[0], data[1]\na = data[2:]\ns = l = best = 0\nfor r, v in enumerate(a):\n    s += v\n    while s > t:\n        s -= a[l]\n        l += 1\n    if r - l + 1 > best:\n        best = r - l + 1\nprint(best)\n`,
    genTests() {
      const rng = makeRng(604);
      const sets = [[5, [3, 1, 2, 1]], [1, [5, 6, 7]], [100, [10, 20, 30]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(20, 800);
        const lim = rng.int(50, 5000);
        sets.push([lim, Array.from({ length: n }, () => rng.int(1, 500))]);
      }
      return sets.map(([lim, a]) => {
        let s = 0, l = 0, best = 0;
        for (let r = 0; r < a.length; r++) {
          s += a[r];
          while (s > lim) s -= a[l++];
          if (r - l + 1 > best) best = r - l + 1;
        }
        return { input: `${a.length} ${lim}\n${a.join(' ')}\n`, output: `${best}\n` };
      });
    },
  },
  {
    code: 'TP05',
    title: 'Danh sách bài hát không trùng lặp dài nhất (Playlist)',
    topic_slug: 'hai-con-tro',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Cửa sổ trượt', 'Map'],
    source_name: 'CSES Problem Set – Playlist (1141)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1141',
    statement_md: `Cho danh sách phát gồm $n$ bài hát với mã định danh $k_1, k_2, \\dots, k_n$. Hãy tìm độ dài của **đoạn liên tiếp dài nhất** gồm toàn các bài hát khác nhau đôi một.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $k_1, \\dots, k_n$.',
    output_format: 'Độ dài đoạn con không trùng lặp dài nhất.',
    constraints_text: '1 ≤ n ≤ 2·10^5; 1 ≤ k_i ≤ 10^9',
    samples: [{ input: '8\n1 2 1 3 2 7 4 2', output: '5', explanation: 'Đoạn [1, 3, 2, 7, 4] có 5 bài phân biệt.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; map<int,int> last; int l=0, ans=0; for(int r=0;r<n;r++){ int x; cin>>x; if(last.count(x)) l=max(l, last[x]+1); last[x]=r; ans=max(ans, r-l+1); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nlast = {}\nl = ans = 0\nfor r, x in enumerate(data[1:]):\n    if x in last and last[x] >= l:\n        l = last[x] + 1\n    last[x] = r\n    if r - l + 1 > ans:\n        ans = r - l + 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(605);
      const sets = [[1, 2, 1, 3, 2, 7, 4, 2], [5, 5, 5, 5], [1, 2, 3, 4, 5]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(20, 1000);
        sets.push(Array.from({ length: n }, () => rng.int(1, 400)));
      }
      return sets.map((a) => {
        const last = new Map();
        let l = 0, ans = 0;
        a.forEach((x, r) => {
          if (last.has(x) && last.get(x) >= l) l = last.get(x) + 1;
          last.set(x, r);
          if (r - l + 1 > ans) ans = r - l + 1;
        });
        return { input: `${a.length}\n${a.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'TP06',
    title: 'Đếm bộ ba có tổng bằng X (Sum of Three Values)',
    topic_slug: 'hai-con-tro',
    difficulty: 4,
    week: 3,
    is_required: false,
    tags: ['Hai con trỏ', 'Sắp xếp O(N^2)'],
    source_name: 'CSES Problem Set – Sum of Three Values (1641) (kiểm tra tồn tại)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1641',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $a_1, \\dots, a_n$ và số nguyên dương $X$. Hãy kiểm tra xem có tồn tại ba vị trí phân biệt $i < j < k$ sao cho $a_i + a_j + a_k = X$ hay không.`,
    input_format: 'Dòng 1: $n, X$. Dòng 2: $n$ số nguyên dương $a_1, \\dots, a_n$.',
    output_format: 'In ra `YES` nếu tồn tại ít nhất một bộ ba như vậy, ngược lại in `NO`.',
    constraints_text: '1 ≤ n ≤ 3000; 1 ≤ a_i, X ≤ 10^9',
    samples: [{ input: '4 8\n2 7 5 1', output: 'YES', explanation: 'Bộ ba 2 + 5 + 1 = 8.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long X; cin>>n>>X; vector<long long> a(n); for(auto &v:a) cin>>v; sort(a.begin(),a.end()); for(int i=0;i<n;i++){ int l=i+1, r=n-1; while(l<r){ long long s=a[i]+a[l]+a[r]; if(s==X){ cout<<"YES\\n"; return 0; } if(s<X) l++; else r--; } } cout<<"NO\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, X = data[0], data[1]\na = sorted(data[2:])\nfor i in range(n - 2):\n    if a[i] + a[i+1] + a[i+2] > X:\n        break\n    if a[i] + a[-2] + a[-1] < X:\n        continue\n    l, r = i + 1, n - 1\n    target = X - a[i]\n    while l < r:\n        s = a[l] + a[r]\n        if s == target:\n            print("YES")\n            sys.exit(0)\n        if s < target:\n            l += 1\n        else:\n            r -= 1\nprint("NO")\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(606);
      const solve = (X, arr) => {
        const a = [...arr].sort((x, y) => x - y);
        for (let i = 0; i < a.length - 2; i++) {
          let l = i + 1, r = a.length - 1;
          while (l < r) {
            const s = a[i] + a[l] + a[r];
            if (s === X) return 'YES';
            if (s < X) l++; else r--;
          }
        }
        return 'NO';
      };
      const sets = [[8, [2, 7, 5, 1]], [10, [1, 2]], [15, [5, 5, 5]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 1200 : rng.int(10, 300);
        const arr = Array.from({ length: n }, () => rng.int(1, 1000000));
        const X = t % 2 === 0 ? arr[0] + arr[Math.floor(n / 2)] + arr[n - 1] : rng.int(1, 3000000);
        sets.push([X, arr]);
      }
      return sets.map(([X, arr]) => ({
        input: `${arr.length} ${X}\n${arr.join(' ')}\n`,
        output: `${solve(X, arr)}\n`,
      }));
    },
  },
  {
    code: 'TP07',
    title: 'Đếm đoạn con có tối đa K giá trị phân biệt',
    topic_slug: 'hai-con-tro',
    difficulty: 4,
    week: 3,
    is_required: true,
    tags: ['Cửa sổ trượt', 'Đếm tần suất'],
    source_name: 'CSES Problem Set – Subarray Distinct Values (2428)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2428',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, \\dots, x_n$ và số nguyên dương $k$. Hãy đếm tổng số đoạn con liên tiếp chứa **nhiều nhất $k$ giá trị phân biệt**.`,
    input_format: 'Dòng 1: $n, k$. Dòng 2: $n$ số nguyên dương $x_1, \\dots, x_n$.',
    output_format: 'Một số nguyên là tổng số đoạn con thỏa mãn.',
    constraints_text: '1 ≤ k ≤ n ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '5 2\n1 2 3 1 1', output: '10' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,k; cin>>n>>k; vector<int> a(n); for(int &x:a) cin>>x; map<int,int> cnt; int l=0, distinct=0; long long ans=0; for(int r=0;r<n;r++){ if(++cnt[a[r]]==1) distinct++; while(distinct>k){ if(--cnt[a[l++]]==0) distinct--; } ans += (r-l+1); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, k = data[0], data[1]\na = data[2:]\ncnt = {}\nl = distinct = ans = 0\nfor r, x in enumerate(a):\n    c = cnt.get(x, 0) + 1\n    cnt[x] = c\n    if c == 1:\n        distinct += 1\n    while distinct > k:\n        xl = a[l]\n        cnt[xl] -= 1\n        if cnt[xl] == 0:\n            distinct -= 1\n        l += 1\n    ans += r - l + 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(607);
      const sets = [[2, [1, 2, 3, 1, 1]], [1, [5, 5, 5, 5]], [5, [1, 2, 3, 4, 5]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(15, 800);
        const k = rng.int(1, Math.min(n, 50));
        sets.push([k, Array.from({ length: n }, () => rng.int(1, 80))]);
      }
      return sets.map(([k, a]) => {
        const mp = new Map();
        let l = 0, dist = 0, ans = 0n;
        for (let r = 0; r < a.length; r++) {
          const prev = mp.get(a[r]) || 0;
          mp.set(a[r], prev + 1);
          if (prev === 0) dist++;
          while (dist > k) {
            const c = mp.get(a[l]) - 1;
            mp.set(a[l], c);
            if (c === 0) dist--;
            l++;
          }
          ans += BigInt(r - l + 1);
        }
        return { input: `${a.length} ${k}\n${a.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'TP08',
    title: 'Tổng trung vị trên cửa sổ trượt độ dài K (Sliding Window Cost)',
    topic_slug: 'hai-con-tro',
    difficulty: 5,
    week: 4,
    is_required: false,
    tags: ['Cửa sổ trượt', 'Hai Heap / Multiset'],
    source_name: 'CSES Problem Set – Sliding Window Cost (1077)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1077',
    statement_md: `Cho mảng gồm $n$ số nguyên dương và kích thước cửa sổ $k$. Với mỗi đoạn con liên tiếp độ dài $k$ từ trái sang phải, hãy tính **chi phí tối thiểu** để biến mọi phần tử trong cửa sổ thành bằng nhau (mỗi bước tăng/giảm 1 đơn vị tốn chi phí 1).`,
    input_format: 'Dòng 1: $n, k$. Dòng 2: $n$ số nguyên dương $x_1, \\dots, x_n$.',
    output_format: 'In trên một dòng $n - k + 1$ số nguyên là chi phí của từng cửa sổ.',
    constraints_text: '1 ≤ k ≤ n ≤ 10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '8 3\n2 4 3 5 8 1 2 1', output: '2 2 5 7 7 1' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,k; cin>>n>>k; vector<long long> a(n); for(auto &x:a) cin>>x; multiset<long long> lo, hi; long long sLo=0, sHi=0; auto balance=[&](){ while((int)lo.size() > (k+1)/2){ auto it=prev(lo.end()); sHi+=*it; sLo-=*it; hi.insert(*it); lo.erase(it); } while((int)lo.size() < (k+1)/2 && !hi.empty()){ auto it=hi.begin(); sLo+=*it; sHi-=*it; lo.insert(*it); hi.erase(it); } }; auto add=[&](long long v){ if(lo.empty() || v<=*prev(lo.end())){ lo.insert(v); sLo+=v; } else { hi.insert(v); sHi+=v; } balance(); }; auto rem=[&](long long v){ auto it=lo.find(v); if(it!=lo.end()){ sLo-=v; lo.erase(it); } else { it=hi.find(v); sHi-=v; hi.erase(it); } balance(); }; for(int i=0;i<n;i++){ add(a[i]); if(i>=k) rem(a[i-k]); if(i>=k-1){ long long med=*prev(lo.end()); long long cost = med*(long long)lo.size() - sLo + sHi - med*(long long)hi.size(); cout<<(i==k-1?"":" ")<<cost; } } cout<<"\\n"; }`,
    solution_py: `import sys, heapq\ndata = list(map(int, sys.stdin.read().split()))\nn, k = data[0], data[1]\na = data[2:]\nlo, hi = [], []\ns_lo = s_hi = 0\nsz_lo = sz_hi = 0\ndel_lo, del_hi = {}, {}\ndef prune_lo():\n    while lo and del_lo.get(-lo[0], 0) > 0:\n        v = -heapq.heappop(lo)\n        del_lo[v] -= 1\ndef prune_hi():\n    while hi and del_hi.get(hi[0], 0) > 0:\n        v = heapq.heappop(hi)\n        del_hi[v] -= 1\ndef balance():\n    global s_lo, s_hi, sz_lo, sz_hi\n    need = (k + 1) // 2\n    while sz_lo > need:\n        prune_lo()\n        v = -heapq.heappop(lo)\n        sz_lo -= 1; s_lo -= v\n        heapq.heappush(hi, v)\n        sz_hi += 1; s_hi += v\n    while sz_lo < need and sz_hi > 0:\n        prune_hi()\n        v = heapq.heappop(hi)\n        sz_hi -= 1; s_hi -= v\n        heapq.heappush(lo, -v)\n        sz_lo += 1; s_lo += v\n    prune_lo(); prune_hi()\nout = []\nfor i, v in enumerate(a):\n    prune_lo()\n    if not lo or v <= -lo[0]:\n        heapq.heappush(lo, -v); sz_lo += 1; s_lo += v\n    else:\n        heapq.heappush(hi, v); sz_hi += 1; s_hi += v\n    balance()\n    if i >= k:\n        old = a[i - k]\n        prune_lo()\n        if lo and old <= -lo[0]:\n            del_lo[old] = del_lo.get(old, 0) + 1\n            sz_lo -= 1; s_lo -= old\n        else:\n            del_hi[old] = del_hi.get(old, 0) + 1\n            sz_hi -= 1; s_hi -= old\n        balance()\n    if i >= k - 1:\n        prune_lo()\n        med = -lo[0]\n        out.append(str(med * sz_lo - s_lo + s_hi - med * sz_hi))\nprint(" ".join(out))\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(608);
      const sets = [[3, [2, 4, 3, 5, 8, 1, 2, 1]], [1, [5, 10, 15]], [4, [7, 7, 7, 7]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 3000 : rng.int(10, 300);
        const k = rng.int(1, Math.min(n, 40));
        sets.push([k, Array.from({ length: n }, () => rng.int(1, 100000))]);
      }
      return sets.map(([k, a]) => {
        const res = [];
        for (let i = 0; i <= a.length - k; i++) {
          const win = a.slice(i, i + k).sort((x, y) => x - y);
          const med = win[Math.floor((k - 1) / 2)];
          let cost = 0n;
          for (const v of win) cost += BigInt(Math.abs(v - med));
          res.push(cost.toString());
        }
        return { input: `${a.length} ${k}\n${a.join(' ')}\n`, output: res.join(' ') + '\n' };
      });
    },
  },

  // ================= TOPIC 7: MẢNG CỘNG DỒN & MẢNG HIỆU =================
  {
    code: 'PS01',
    title: 'Truy vấn tổng đoạn tĩnh (Static Range Sum Queries)',
    topic_slug: 'mang-cong-don',
    difficulty: 1,
    week: 3,
    is_required: true,
    tags: ['Mảng cộng dồn 1D'],
    source_name: 'CSES Problem Set – Static Range Sum Queries (1646)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1646',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, \\dots, x_n$ và $q$ truy vấn. Mỗi truy vấn cho hai chỉ số $a, b$ ($1 \\le a \\le b \\le n$), hãy tính tổng $x_a + x_{a+1} + \\dots + x_b$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ số nguyên dương. $q$ dòng tiếp theo mỗi dòng chứa $a, b$.',
    output_format: 'Gồm $q$ dòng là tổng của từng đoạn truy vấn.',
    constraints_text: '1 ≤ n, q ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '8 4\n3 2 4 5 1 1 5 3\n2 4\n5 6\n1 8\n3 3', output: '11\n2\n24\n4' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<long long> p(n+1,0); for(int i=1;i<=n;i++){ long long x; cin>>x; p[i]=p[i-1]+x; } while(q--){ int a,b; cin>>a>>b; cout<<p[b]-p[a-1]<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\np = [0] * (n + 1)\nfor i in range(n):\n    p[i+1] = p[i] + data[2+i]\nout = []\nidx = 2 + n\nfor _ in range(q):\n    a = data[idx]; b = data[idx+1]; idx += 2\n    out.append(str(p[b] - p[a-1]))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(701);
      const sets = [[[3, 2, 4, 5, 1, 1, 5, 3], [[2, 4], [5, 6], [1, 8], [3, 3]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 25000 : rng.int(10, 500);
        const q = t === 10 ? 25000 : rng.int(10, 500);
        const arr = Array.from({ length: n }, () => rng.int(1, 1000000000));
        const qs = Array.from({ length: q }, () => {
          const l = rng.int(1, n), r = rng.int(1, n);
          return l <= r ? [l, r] : [r, l];
        });
        sets.push([arr, qs]);
      }
      return sets.map(([arr, qs]) => {
        const p = [0n];
        for (const x of arr) p.push(p[p.length - 1] + BigInt(x));
        return {
          input: `${arr.length} ${qs.length}\n${arr.join(' ')}\n` + qs.map(([l, r]) => `${l} ${r}`).join('\n') + '\n',
          output: qs.map(([l, r]) => (p[r] - p[l - 1]).toString()).join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'PS02',
    title: 'Truy vấn XOR trên đoạn (Range Xor Queries)',
    topic_slug: 'mang-cong-don',
    difficulty: 2,
    week: 3,
    is_required: true,
    tags: ['Prefix XOR'],
    source_name: 'CSES Problem Set – Range Xor Queries (1650)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1650',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, \\dots, x_n$ và $q$ truy vấn $[a, b]$. Hãy tính tổng XOR $x_a \\oplus x_{a+1} \\oplus \\dots \\oplus x_b$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ số nguyên. $q$ dòng sau mỗi dòng chứa hai chỉ số $a, b$.',
    output_format: 'Gồm $q$ dòng tương ứng kết quả XOR của từng truy vấn.',
    constraints_text: '1 ≤ n, q ≤ 2·10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '8 4\n3 2 4 5 1 1 5 3\n2 4\n5 6\n1 8\n3 3', output: '3\n0\n6\n4' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<int> px(n+1,0); for(int i=1;i<=n;i++){ int x; cin>>x; px[i]=px[i-1]^x; } while(q--){ int a,b; cin>>a>>b; cout<<(px[b]^px[a-1])<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\npx = [0] * (n + 1)\nfor i in range(n):\n    px[i+1] = px[i] ^ data[2+i]\nout = []\nidx = 2 + n\nfor _ in range(q):\n    a = data[idx]; b = data[idx+1]; idx += 2\n    out.append(str(px[b] ^ px[a-1]))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(702);
      const sets = [[[3, 2, 4, 5, 1, 1, 5, 3], [[2, 4], [5, 6], [1, 8], [3, 3]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 25000 : rng.int(10, 500);
        const q = t === 10 ? 25000 : rng.int(10, 500);
        const arr = Array.from({ length: n }, () => rng.int(1, 1000000000));
        const qs = Array.from({ length: q }, () => {
          const l = rng.int(1, n), r = rng.int(1, n);
          return l <= r ? [l, r] : [r, l];
        });
        sets.push([arr, qs]);
      }
      return sets.map(([arr, qs]) => {
        const px = new Int32Array(arr.length + 1);
        for (let i = 0; i < arr.length; i++) px[i + 1] = px[i] ^ arr[i];
        return {
          input: `${arr.length} ${qs.length}\n${arr.join(' ')}\n` + qs.map(([l, r]) => `${l} ${r}`).join('\n') + '\n',
          output: qs.map(([l, r]) => ((px[r] ^ px[l - 1]) >>> 0).toString()).join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'PS03',
    title: 'Mảng hiệu: Cộng đoạn hàng loạt',
    topic_slug: 'mang-cong-don',
    difficulty: 2,
    week: 3,
    is_required: true,
    tags: ['Mảng hiệu (Difference Array)'],
    source_name: 'Codeforces Round 179 (Div. 1) – Greg and Array (bản cơ bản)',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/295/A',
    statement_md: `Cho mảng $n$ phần tử ban đầu đều bằng $0$. Có $q$ thao tác cập nhật, mỗi thao tác gồm ba số nguyên $l, r, v$: cộng thêm $v$ vào tất cả các phần tử từ vị trí $l$ đến $r$ ($1 \\le l \\le r \\le n$). Hãy in ra mảng cuối cùng sau khi thực hiện hết $q$ thao tác.`,
    input_format: 'Dòng 1: $n, q$. $q$ dòng sau mỗi dòng chứa ba số nguyên $l, r, v$.',
    output_format: 'Một dòng gồm $n$ số nguyên cách nhau bởi dấu cách.',
    constraints_text: '1 ≤ n, q ≤ 2·10^5; -10^9 ≤ v ≤ 10^9',
    samples: [{ input: '5 3\n1 3 2\n2 5 3\n3 4 -1', output: '2 5 4 2 3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<long long> d(n+2,0); while(q--){ int l,r; long long v; cin>>l>>r>>v; d[l]+=v; d[r+1]-=v; } long long cur=0; for(int i=1;i<=n;i++){ cur+=d[i]; cout<<(i>1?" ":"")<<cur; } cout<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\nd = [0] * (n + 2)\nidx = 2\nfor _ in range(q):\n    l = data[idx]; r = data[idx+1]; v = data[idx+2]; idx += 3\n    d[l] += v\n    d[r+1] -= v\nout = []\ncur = 0\nfor i in range(1, n + 1):\n    cur += d[i]\n    out.append(str(cur))\nprint(" ".join(out))\n`,
    genTests() {
      const rng = makeRng(703);
      const sets = [[5, [[1, 3, 2], [2, 5, 3], [3, 4, -1]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 25000 : rng.int(10, 500);
        const q = t === 10 ? 25000 : rng.int(10, 500);
        const ops = Array.from({ length: q }, () => {
          const l = rng.int(1, n), r = rng.int(1, n);
          return [Math.min(l, r), Math.max(l, r), rng.int(-100000, 100000)];
        });
        sets.push([n, ops]);
      }
      return sets.map(([n, ops]) => {
        const d = Array(n + 2).fill(0n);
        for (const [l, r, v] of ops) {
          d[l] += BigInt(v);
          d[r + 1] -= BigInt(v);
        }
        const out = [];
        let cur = 0n;
        for (let i = 1; i <= n; i++) {
          cur += d[i];
          out.push(cur.toString());
        }
        return {
          input: `${n} ${ops.length}\n` + ops.map((o) => o.join(' ')).join('\n') + '\n',
          output: out.join(' ') + '\n',
        };
      });
    },
  },
  {
    code: 'PS04',
    title: 'Đếm đoạn con có tổng bằng X (có cả số âm - Subarray Sums II)',
    topic_slug: 'mang-cong-don',
    difficulty: 3,
    week: 3,
    is_required: true,
    tags: ['Prefix Sum', 'Map'],
    source_name: 'CSES Problem Set – Subarray Sums II (1661)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1661',
    statement_md: `Cho mảng gồm $n$ số nguyên $a_1, \\dots, a_n$ (**có thể âm, bằng 0 hoặc dương**) và số nguyên $X$. Đếm số đoạn con liên tiếp có tổng đúng bằng $X$.`,
    input_format: 'Dòng 1: $n, X$. Dòng 2: $n$ số nguyên $a_1, \\dots, a_n$.',
    output_format: 'Số lượng đoạn con có tổng bằng $X$.',
    constraints_text: '1 ≤ n ≤ 2·10^5; -10^9 ≤ a_i, X ≤ 10^9',
    samples: [{ input: '5 7\n2 -1 3 5 -2', output: '2', explanation: 'Các đoạn [2, -1, 3, 5, -2] và [2, -1, 3, 5, -2] / [3, 5, -1...] → [2,-1,3,5,-2] và [-1,3,5].' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long X; cin>>n>>X; map<long long,long long> cnt; cnt[0]=1; long long pref=0, ans=0; for(int i=0;i<n;i++){ long long v; cin>>v; pref+=v; if(cnt.count(pref-X)) ans+=cnt[pref-X]; cnt[pref]++; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, X = data[0], data[1]\ncnt = {0: 1}\npref = ans = 0\nfor v in data[2:]:\n    pref += v\n    ans += cnt.get(pref - X, 0)\n    cnt[pref] = cnt.get(pref, 0) + 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(704);
      const sets = [[7, [2, -1, 3, 5, -2]], [0, [0, 0, 0, 0]], [-5, [-2, -3, 0, -5]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(20, 800);
        const X = rng.int(-50, 50);
        sets.push([X, Array.from({ length: n }, () => rng.int(-20, 20))]);
      }
      return sets.map(([X, a]) => {
        const mp = new Map([[0n, 1n]]);
        let pref = 0n, ans = 0n;
        const bX = BigInt(X);
        for (const v of a) {
          pref += BigInt(v);
          ans += mp.get(pref - bX) || 0n;
          mp.set(pref, (mp.get(pref) || 0n) + 1n);
        }
        return { input: `${a.length} ${X}\n${a.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'PS05',
    title: 'Đếm đoạn con có tổng chia hết cho N',
    topic_slug: 'mang-cong-don',
    difficulty: 3,
    week: 3,
    is_required: true,
    tags: ['Prefix Sum', 'Đồng dư'],
    source_name: 'CSES Problem Set – Subarray Divisibility (1662)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1662',
    statement_md: `Cho mảng gồm $n$ số nguyên $a_1, \\dots, a_n$ (có thể âm hoặc dương). Hãy đếm số đoạn con liên tiếp mà tổng các phần tử trong đoạn **chia hết cho $n$**.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên $a_1, \\dots, a_n$.',
    output_format: 'Số lượng đoạn con có tổng chia hết cho $n$.',
    constraints_text: '1 ≤ n ≤ 2·10^5; -10^9 ≤ a_i ≤ 10^9',
    samples: [{ input: '5\n3 1 2 7 4', output: '1', explanation: 'Chỉ có đoạn [1, 2, 7] có tổng 10 chia hết cho 5.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<long long> cnt(n,0); cnt[0]=1; long long pref=0, ans=0; for(int i=0;i<n;i++){ long long x; cin>>x; pref = ((pref + x) % n + n) % n; ans += cnt[pref]++; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\ncnt = [0] * n\ncnt[0] = 1\npref = ans = 0\nfor x in data[1:]:\n    pref = (pref + x) % n\n    ans += cnt[pref]\n    cnt[pref] += 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(705);
      const sets = [[3, 1, 2, 7, 4], [0, 0, 0], [-5, -5, -5]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(10, 800);
        sets.push(Array.from({ length: n }, () => rng.int(-1000000000, 1000000000)));
      }
      return sets.map((a) => {
        const n = BigInt(a.length);
        const cnt = Array(a.length).fill(0n);
        cnt[0] = 1n;
        let pref = 0n, ans = 0n;
        for (const x of a) {
          pref = ((pref + BigInt(x)) % n + n) % n;
          const idx = Number(pref);
          ans += cnt[idx];
          cnt[idx] += 1n;
        }
        return { input: `${a.length}\n${a.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'PS06',
    title: 'Truy vấn đếm cây trong rừng 2D (Forest Queries)',
    topic_slug: 'mang-cong-don',
    difficulty: 3,
    week: 3,
    is_required: true,
    tags: ['Prefix Sum 2D'],
    source_name: 'CSES Problem Set – Forest Queries (1652)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1652',
    statement_md: `Khu rừng dạng lưới vuông $n \\times n$, mỗi ô là đất trống \`.\` hoặc có một cây \`*\`. Cho $q$ truy vấn hình chữ nhật $(y_1, x_1, y_2, x_2)$, hãy đếm số cây nằm trong hình chữ nhật đó.`,
    input_format: 'Dòng 1: $n, q$. $n$ dòng tiếp theo mô tả lưới. $q$ dòng cuối mỗi dòng 4 số nguyên $y_1, x_1, y_2, x_2$ ($1 \\le y_1 \\le y_2 \\le n$, $1 \\le x_1 \\le x_2 \\le n$).',
    output_format: 'Gồm $q$ dòng là số cây trong từng hình chữ nhật.',
    constraints_text: '1 ≤ n ≤ 1000; 1 ≤ q ≤ 10^5',
    samples: [{ input: '4 3\n.*..\n*.**\n**..\n****\n2 2 3 4\n3 1 3 1\n1 1 2 2', output: '3\n1\n2' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<vector<int>> p(n+1, vector<int>(n+1,0)); for(int i=1;i<=n;i++){ string s; cin>>s; for(int j=1;j<=n;j++) p[i][j]=(s[j-1]=='*') + p[i-1][j] + p[i][j-1] - p[i-1][j-1]; } while(q--){ int y1,x1,y2,x2; cin>>y1>>x1>>y2>>x2; cout<<p[y2][x2]-p[y1-1][x2]-p[y2][x1-1]+p[y1-1][x1-1]<<"\\n"; } }`,
    solution_py: `import sys\ndata = sys.stdin.read().split()\nn, q = int(data[0]), int(data[1])\np = [[0]*(n+1) for _ in range(n+1)]\nfor i in range(1, n+1):\n    s = data[1+i]\n    row = p[i]; prev = p[i-1]\n    for j in range(1, n+1):\n        row[j] = (1 if s[j-1] == '*' else 0) + prev[j] + row[j-1] - prev[j-1]\nout = []\nidx = 2 + n\nfor _ in range(q):\n    y1 = int(data[idx]); x1 = int(data[idx+1]); y2 = int(data[idx+2]); x2 = int(data[idx+3]); idx += 4\n    out.append(str(p[y2][x2] - p[y1-1][x2] - p[y2][x1-1] + p[y1-1][x1-1]))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(706);
      const sets = [[['.*..', '*.**', '**..', '****'], [[2, 2, 3, 4], [3, 1, 3, 1], [1, 1, 2, 2]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 250 : rng.int(4, 40);
        const q = t === 10 ? 15000 : rng.int(10, 200);
        const grid = Array.from({ length: n }, () => rng.str(n, '.*'));
        const qs = Array.from({ length: q }, () => {
          const r1 = rng.int(1, n), r2 = rng.int(1, n);
          const c1 = rng.int(1, n), c2 = rng.int(1, n);
          return [Math.min(r1, r2), Math.min(c1, c2), Math.max(r1, r2), Math.max(c1, c2)];
        });
        sets.push([grid, qs]);
      }
      return sets.map(([grid, qs]) => {
        const n = grid.length;
        const p = Array.from({ length: n + 1 }, () => new Int32Array(n + 1));
        for (let i = 1; i <= n; i++)
          for (let j = 1; j <= n; j++)
            p[i][j] = (grid[i - 1][j - 1] === '*' ? 1 : 0) + p[i - 1][j] + p[i][j - 1] - p[i - 1][j - 1];
        return {
          input: `${n} ${qs.length}\n${grid.join('\n')}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n',
          output: qs.map(([y1, x1, y2, x2]) => String(p[y2][x2] - p[y1 - 1][x2] - p[y2][x1 - 1] + p[y1 - 1][x1 - 1])).join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'PS07',
    title: 'Nhiệt độ pha cà phê (Karen and Coffee)',
    topic_slug: 'mang-cong-don',
    difficulty: 4,
    week: 3,
    is_required: false,
    tags: ['Mảng hiệu', 'Mảng cộng dồn'],
    source_name: 'Codeforces Round 419 (Div. 2) – Problem B: Karen and Coffee',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/816/B',
    statement_md: `Có $n$ công thức pha cà phê, công thức thứ $i$ khuyên dùng nhiệt độ thuộc đoạn $[l_i, r_i]$. Một nhiệt độ nguyên $T$ được coi là **đạt chuẩn** nếu có **ít nhất $k$ công thức** chứa $T$. Cho $q$ truy vấn $[a, b]$, hãy đếm xem trong đoạn $[a, b]$ có bao nhiêu nhiệt độ nguyên đạt chuẩn.`,
    input_format: 'Dòng 1: $n, k, q$. $n$ dòng tiếp theo chứa $l_i, r_i$. $q$ dòng cuối chứa $a, b$.',
    output_format: 'Gồm $q$ dòng tương ứng kết quả từng truy vấn.',
    constraints_text: '1 ≤ k ≤ n ≤ 2·10^5; 1 ≤ q ≤ 2·10^5; 1 ≤ l_i ≤ r_i ≤ 200000; 1 ≤ a ≤ b ≤ 200000',
    samples: [{ input: '3 2 4\n91 94\n92 97\n97 99\n92 94\n93 97\n95 96\n90 100', output: '3\n3\n0\n4' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst int M = 200005;\nint diff[M], pref[M];\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,k,q; cin>>n>>k>>q; while(n--){ int l,r; cin>>l>>r; diff[l]++; diff[r+1]--; } int cur=0; for(int i=1;i<M;i++){ cur+=diff[i]; pref[i]=pref[i-1]+(cur>=k); } while(q--){ int a,b; cin>>a>>b; cout<<pref[b]-pref[a-1]<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, k, q = data[0], data[1], data[2]\nM = 200002\ndiff = [0] * (M + 1)\nidx = 3\nfor _ in range(n):\n    diff[data[idx]] += 1\n    diff[data[idx+1] + 1] -= 1\n    idx += 2\npref = [0] * M\ncur = 0\nfor i in range(1, M):\n    cur += diff[i]\n    pref[i] = pref[i-1] + (1 if cur >= k else 0)\nout = []\nfor _ in range(q):\n    a = data[idx]; b = data[idx+1]; idx += 2\n    out.append(str(pref[b] - pref[a-1]))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(707);
      const sets = [[2, [[91, 94], [92, 97], [97, 99]], [[92, 94], [93, 97], [95, 96], [90, 100]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 15000 : rng.int(10, 400);
        const k = rng.int(1, Math.max(1, Math.floor(n / 4)));
        const q = t === 10 ? 15000 : rng.int(10, 400);
        const recs = Array.from({ length: n }, () => {
          const a = rng.int(1, 200000), b = rng.int(1, 200000);
          return [Math.min(a, b), Math.max(a, b)];
        });
        const qs = Array.from({ length: q }, () => {
          const a = rng.int(1, 200000), b = rng.int(1, 200000);
          return [Math.min(a, b), Math.max(a, b)];
        });
        sets.push([k, recs, qs]);
      }
      return sets.map(([k, recs, qs]) => {
        const M = 200002;
        const diff = new Int32Array(M + 1);
        for (const [l, r] of recs) { diff[l]++; diff[r + 1]--; }
        const pref = new Int32Array(M);
        let cur = 0;
        for (let i = 1; i < M; i++) {
          cur += diff[i];
          pref[i] = pref[i - 1] + (cur >= k ? 1 : 0);
        }
        return {
          input: `${recs.length} ${k} ${qs.length}\n` + recs.map((r) => r.join(' ')).join('\n') + '\n' + qs.map((q) => q.join(' ')).join('\n') + '\n',
          output: qs.map(([a, b]) => String(pref[b] - pref[a - 1])).join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'PS08',
    title: 'Đoạn con dài nhất trên [A, B] có tổng lớn nhất (Maximum Subarray Sum II)',
    topic_slug: 'mang-cong-don',
    difficulty: 5,
    week: 4,
    is_required: false,
    tags: ['Prefix Sum', 'Deque / Multiset'],
    source_name: 'CSES Problem Set – Maximum Subarray Sum II (1644)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1644',
    statement_md: `Cho mảng gồm $n$ số nguyên và hai số nguyên $a, b$ ($1 \\le a \\le b \\le n$). Hãy tìm tổng lớn nhất của một đoạn con liên tiếp có độ dài nằm trong khoảng $[a, b]$.`,
    input_format: 'Dòng 1: $n, a, b$. Dòng 2: $n$ số nguyên $x_1, \\dots, x_n$.',
    output_format: 'Tổng lớn nhất của đoạn con có độ dài từ $a$ đến $b$.',
    constraints_text: '1 ≤ a ≤ b ≤ n ≤ 2·10^5; -10^9 ≤ x_i ≤ 10^9',
    samples: [{ input: '8 1 2\n-1 3 -2 5 3 -5 2 2', output: '8', explanation: 'Đoạn [5, 3] độ dài 2 có tổng bằng 8.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,a,b; cin>>n>>a>>b; vector<long long> p(n+1,0); for(int i=1;i<=n;i++){ long long x; cin>>x; p[i]=p[i-1]+x; } deque<int> dq; long long ans = -4e18; for(int i=a;i<=n;i++){ int addIdx = i - a; while(!dq.empty() && p[dq.back()] >= p[addIdx]) dq.pop_back(); dq.push_back(addIdx); while(!dq.empty() && dq.front() < i - b) dq.pop_front(); ans = max(ans, p[i] - p[dq.front()]); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\nfrom collections import deque\ndata = list(map(int, sys.stdin.read().split()))\nn, a, b = data[0], data[1], data[2]\np = [0] * (n + 1)\nfor i in range(n):\n    p[i+1] = p[i] + data[3+i]\ndq = deque()\nans = -10**19\nfor i in range(a, n + 1):\n    idx = i - a\n    while dq and p[dq[-1]] >= p[idx]:\n        dq.pop()\n    dq.append(idx)\n    while dq and dq[0] < i - b:\n        dq.popleft()\n    val = p[i] - p[dq[0]]\n    if val > ans:\n        ans = val\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(708);
      const sets = [[1, 2, [-1, 3, -2, 5, 3, -5, 2, 2]], [3, 3, [-5, -2, -1, -4]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 30000 : rng.int(10, 600);
        const a = rng.int(1, n), b = rng.int(a, n);
        sets.push([a, b, Array.from({ length: n }, () => rng.int(-1000000, 1000000))]);
      }
      return sets.map(([a, b, arr]) => {
        const p = [0n];
        for (const v of arr) p.push(p[p.length - 1] + BigInt(v));
        const dq = [];
        let head = 0;
        let ans = -(10n ** 20n);
        for (let i = a; i <= arr.length; i++) {
          const idx = i - a;
          while (dq.length > head && p[dq[dq.length - 1]] >= p[idx]) dq.pop();
          dq.push(idx);
          while (dq.length > head && dq[head] < i - b) head++;
          const val = p[i] - p[dq[head]];
          if (val > ans) ans = val;
        }
        return { input: `${arr.length} ${a} ${b}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },

  // ================= TOPIC 8: ĐỆ QUY & QUAY LUI =================
  {
    code: 'BT01',
    title: 'Tháp Hà Nội (Tower of Hanoi)',
    topic_slug: 'de-quy-quay-lui',
    difficulty: 1,
    week: 4,
    is_required: true,
    tags: ['Đệ quy'],
    source_name: 'CSES Problem Set – Tower of Hanoi (2165)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2165',
    statement_md: `Bài toán Tháp Hà Nội gồm $3$ cọc (đánh số $1, 2, 3$) và $n$ đĩa kích thước khác nhau ban đầu nằm ở cọc $1$. Mỗi bước chỉ được chuyển 1 đĩa trên cùng sang cọc khác sao cho không có đĩa lớn nằm trên đĩa nhỏ. Hãy in ra số bước ít nhất và trình tự chuyển tất cả $n$ đĩa sang cọc $3$.`,
    input_format: 'Một số nguyên dương $n$ ($1 \\le n \\le 14$).',
    output_format: 'Dòng 1: tổng số bước $k$. $k$ dòng tiếp theo mỗi dòng hai số nguyên $a, b$ mô tả chuyển đĩa từ cọc $a$ sang cọc $b$.',
    constraints_text: '1 ≤ n ≤ 14',
    samples: [{ input: '2', output: '3\n1 2\n1 3\n2 3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nvoid go(int n,int a,int b,int c){ if(!n) return; go(n-1,a,c,b); cout<<a<<" "<<c<<"\\n"; go(n-1,b,a,c); }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; cout<<((1<<n)-1)<<"\\n"; go(n,1,2,3); }`,
    solution_py: `import sys\nn = int(sys.stdin.read().strip())\nout = [str((1 << n) - 1)]\ndef go(k, a, b, c):\n    if k == 0: return\n    go(k - 1, a, c, b)\n    out.append(f"{a} {c}")\n    go(k - 1, b, a, c)\ngo(n, 1, 2, 3)\nprint("\\n".join(out))\n`,
    genTests() {
      const ns = [2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
      return ns.map((n) => {
        const lines = [String((1 << n) - 1)];
        const go = (k, a, b, c) => {
          if (!k) return;
          go(k - 1, a, c, b);
          lines.push(`${a} ${c}`);
          go(k - 1, b, a, c);
        };
        go(n, 1, 2, 3);
        return { input: `${n}\n`, output: lines.join('\n') + '\n' };
      });
    },
  },
  {
    code: 'BT02',
    title: 'Mã Gray nhị phân (Gray Code)',
    topic_slug: 'de-quy-quay-lui',
    difficulty: 2,
    week: 4,
    is_required: true,
    tags: ['Đệ quy', 'Bitwise'],
    source_name: 'CSES Problem Set – Gray Code (2205)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2205',
    statement_md: `Cho số nguyên dương $n$. Hãy in ra danh sách $2^n$ xâu nhị phân độ dài $n$ chuẩn theo công thức Mã Gray phản xạ $G(i) = i \\oplus (i \\gg 1)$ với $i = 0, 1, \\dots, 2^n - 1$ (hai xâu liên tiếp khác nhau đúng 1 bit).`,
    input_format: 'Một số nguyên dương $n$ ($1 \\le n \\le 15$).',
    output_format: 'Gồm $2^n$ dòng, dòng thứ $i$ là biểu diễn nhị phân $n$ bit của $i \\oplus \\lfloor i/2 \\rfloor$.',
    constraints_text: '1 ≤ n ≤ 15',
    samples: [{ input: '2', output: '00\n01\n11\n10' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; for(int i=0;i<(1<<n);i++){ int g = i ^ (i>>1); for(int b=n-1;b>=0;b--) cout<<((g>>b)&1); cout<<"\\n"; } }`,
    solution_py: `n = int(input())\nout = [format(i ^ (i >> 1), f"0{n}b") for i in range(1 << n)]\nprint("\\n".join(out))\n`,
    genTests() {
      const ns = [2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13];
      return ns.map((n) => {
        const lines = [];
        for (let i = 0; i < 1 << n; i++) lines.push((i ^ (i >> 1)).toString(2).padStart(n, '0'));
        return { input: `${n}\n`, output: lines.join('\n') + '\n' };
      });
    },
  },
  {
    code: 'BT03',
    title: 'Sinh mọi xâu hoán vị phân biệt (Creating Strings)',
    topic_slug: 'de-quy-quay-lui',
    difficulty: 2,
    week: 4,
    is_required: true,
    tags: ['Quay lui', 'next_permutation'],
    source_name: 'CSES Problem Set – Creating Strings (1622)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1622',
    statement_md: `Cho xâu ký tự $S$ độ dài $n$ ($1 \\le n \\le 8$). Hãy sinh tất cả các xâu khác nhau có thể tạo ra bằng cách hoán vị các ký tự của $S$ theo thứ tự từ điển tăng dần.`,
    input_format: 'Một dòng chứa xâu $S$ gồm chữ cái `a`–`z`.',
    output_format: 'Dòng 1: số lượng xâu $k$. $k$ dòng tiếp theo là các xâu theo thứ tự từ điển.',
    constraints_text: '1 ≤ |S| ≤ 8',
    samples: [{ input: 'aabac', output: '20\naaabc\naaacb\naabac\naabca\naacab\naacba\nabaac\nabaca\nabcaa\nacaab\nacaba\nacbaa\nbaaac\nbaaca\nbacaa\nbcaaa\ncaaab\ncaaba\ncabaa\ncbaaa' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); string s; cin>>s; sort(s.begin(),s.end()); vector<string> v; do { v.push_back(s); } while(next_permutation(s.begin(),s.end())); cout<<v.size()<<"\\n"; for(auto &x:v) cout<<x<<"\\n"; }`,
    solution_py: `import itertools\ns = sorted(input().strip())\nres = sorted(set("".join(p) for p in itertools.permutations(s)))\nprint(len(res))\nprint("\\n".join(res))\n`,
    genTests() {
      const strs = ['aabac', 'a', 'ab', 'aba', 'zzzz', 'abc', 'aabb', 'abcd', 'aabbc', 'phong', 'dien', 'tin26'.replace(/[0-9]/g, 'a')];
      const permuteUnique = (str) => {
        const chars = str.split('').sort();
        const used = Array(chars.length).fill(false);
        const out = [];
        const cur = [];
        const bt = () => {
          if (cur.length === chars.length) { out.push(cur.join('')); return; }
          for (let i = 0; i < chars.length; i++) {
            if (used[i]) continue;
            if (i > 0 && chars[i] === chars[i - 1] && !used[i - 1]) continue;
            used[i] = true;
            cur.push(chars[i]);
            bt();
            cur.pop();
            used[i] = false;
          }
        };
        bt();
        return out;
      };
      return strs.map((s) => {
        const list = permuteUnique(s);
        return { input: `${s}\n`, output: `${list.length}\n${list.join('\n')}\n` };
      });
    },
  },
  {
    code: 'BT04',
    title: 'Chia táo cân bằng (Apple Division)',
    topic_slug: 'de-quy-quay-lui',
    difficulty: 2,
    week: 4,
    is_required: true,
    tags: ['Quay lui', 'Duyệt tập con 2^N'],
    source_name: 'CSES Problem Set – Apple Division (1623)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1623',
    statement_md: `Có $n$ quả táo với khối lượng $p_1, p_2, \\dots, p_n$. Bạn cần chia các quả táo thành **hai nhóm** sao cho độ chênh lệch tổng khối lượng giữa hai nhóm là **nhỏ nhất có thể**.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên dương $p_1, \\dots, p_n$.',
    output_format: 'Độ chênh lệch khối lượng nhỏ nhất giữa hai nhóm.',
    constraints_text: '1 ≤ n ≤ 20; 1 ≤ p_i ≤ 10^9',
    samples: [{ input: '5\n3 2 7 4 1', output: '1', explanation: 'Nhóm {2, 3, 4} nặng 9 và nhóm {7, 1} nặng 8 → chênh lệch 1.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int n; cin>>n; vector<long long> p(n); long long tot=0; for(auto &x:p){ cin>>x; tot+=x; } long long ans=tot; for(int m=0;m<(1<<n);m++){ long long s=0; for(int i=0;i<n;i++) if((m>>i)&1) s+=p[i]; ans=min(ans, abs(tot - 2*s)); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]; p = data[1:]\ntot = sum(p)\nans = tot\ndef dfs(i, s):\n    global ans\n    if i == n:\n        d = abs(tot - 2 * s)\n        if d < ans: ans = d\n        return\n    dfs(i + 1, s + p[i])\n    dfs(i + 1, s)\ndfs(0, 0)\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(804);
      const sets = [[3, 2, 7, 4, 1], [10], [5, 5], [1000000000, 1000000000, 1000000000]];
      for (let t = 0; t < 8; t++) {
        const n = t === 7 ? 18 : rng.int(4, 16);
        sets.push(Array.from({ length: n }, () => rng.int(1, 1000000000)));
      }
      return sets.map((p) => {
        let tot = 0n;
        for (const x of p) tot += BigInt(x);
        let ans = tot;
        const n = p.length;
        for (let m = 0; m < 1 << n; m++) {
          let s = 0n;
          for (let i = 0; i < n; i++) if ((m >> i) & 1) s += BigInt(p[i]);
          const diff = tot >= 2n * s ? tot - 2n * s : 2n * s - tot;
          if (diff < ans) ans = diff;
        }
        return { input: `${n}\n${p.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'BT05',
    title: 'Sinh tổ hợp chập K của N phần tử',
    topic_slug: 'de-quy-quay-lui',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Quay lui', 'Tổ hợp'],
    source_name: 'Bài tự biên soạn, lấy cảm hứng từ dạng Sinh tổ hợp đề cương HSG Tin học',
    source_platform: 'THPT Phong Điền',
    source_url: '',
    statement_md: `Cho hai số nguyên dương $n, k$ ($1 \\le k \\le n \\le 15$). Hãy liệt kê tất cả các tổ hợp chập $k$ của tập $\\{1, 2, \\dots, n\\}$ theo thứ tự từ điển tăng dần.`,
    input_format: 'Một dòng chứa hai số nguyên $n, k$.',
    output_format: 'Mỗi dòng in một tổ hợp gồm $k$ số nguyên tăng dần cách nhau bởi dấu cách.',
    constraints_text: '1 ≤ k ≤ n ≤ 15',
    samples: [{ input: '4 2', output: '1 2\n1 3\n1 4\n2 3\n2 4\n3 4' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint n,k,a[20];\nvoid bt(int idx,int start){ if(idx==k){ for(int i=0;i<k;i++) cout<<(i?" ":"")<<a[i]; cout<<"\\n"; return; } for(int v=start; v<=n-(k-idx)+1; v++){ a[idx]=v; bt(idx+1, v+1); } }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); cin>>n>>k; bt(0,1); }`,
    solution_py: `import itertools\nn, k = map(int, input().split())\nprint("\\n".join(" ".join(map(str, c)) for c in itertools.combinations(range(1, n + 1), k)))\n`,
    genTests() {
      const pairs = [[4, 2], [1, 1], [5, 3], [6, 1], [6, 6], [7, 4], [8, 3], [9, 4], [10, 5], [12, 4], [13, 5], [14, 6]];
      return pairs.map(([n, k]) => {
        const res = [];
        const cur = [];
        const bt = (start) => {
          if (cur.length === k) { res.push(cur.join(' ')); return; }
          for (let v = start; v <= n - (k - cur.length) + 1; v++) {
            cur.push(v);
            bt(v + 1);
            cur.pop();
          }
        };
        bt(1);
        return { input: `${n} ${k}\n`, output: res.join('\n') + '\n' };
      });
    },
  },
  {
    code: 'BT06',
    title: 'Đặt 8 Quân hậu trên bàn cờ có ô cấm',
    topic_slug: 'de-quy-quay-lui',
    difficulty: 3,
    week: 4,
    is_required: true,
    tags: ['Quay lui', 'N-Queens'],
    source_name: 'CSES Problem Set – Chessboard and Queens (1624)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1624',
    statement_md: `Cho bàn cờ vua $8 \\times 8$, mỗi ô là ô tự do \`.\` hoặc ô bị cấm \`*\`. Hãy đếm số cách đặt $8$ quân hậu lên các ô tự do sao cho không có hai quân hậu nào ăn nhau (cùng hàng, cùng cột hoặc cùng đường chéo).`,
    input_format: '8 dòng, mỗi dòng 8 ký tự `.` hoặc `*`.',
    output_format: 'Số cách đặt hợp lệ.',
    constraints_text: 'Kích thước cố định 8 × 8',
    samples: [{ input: '........\n........\n..*.....\n........\n........\n.....**.\n...*....\n........', output: '65' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nstring g[8]; bool col[8], d1[16], d2[16]; int ans=0;\nvoid bt(int r){ if(r==8){ ans++; return; } for(int c=0;c<8;c++){ if(g[r][c]=='*'||col[c]||d1[r-c+8]||d2[r+c]) continue; col[c]=d1[r-c+8]=d2[r+c]=true; bt(r+1); col[c]=d1[r-c+8]=d2[r+c]=false; } }\nint main(){ for(int i=0;i<8;i++) cin>>g[i]; bt(0); cout<<ans<<"\\n"; }`,
    solution_py: `g = [input().strip() for _ in range(8)]\ncol = [False]*8\nd1 = [False]*16\nd2 = [False]*16\nans = 0\ndef bt(r):\n    global ans\n    if r == 8:\n        ans += 1\n        return\n    for c in range(8):\n        if g[r][c] == '*' or col[c] or d1[r - c + 8] or d2[r + c]:\n            continue\n        col[c] = d1[r - c + 8] = d2[r + c] = True\n        bt(r + 1)\n        col[c] = d1[r - c + 8] = d2[r + c] = False\nbt(0)\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(806);
      const boards = [
        ['........', '........', '..*.....', '........', '........', '.....**.', '...*....', '........'],
        Array(8).fill('........'),
        Array(8).fill('********'),
      ];
      for (let t = 0; t < 9; t++) {
        boards.push(Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => (rng.next() < 0.18 ? '*' : '.')).join('')));
      }
      return boards.map((g) => {
        const col = Array(8).fill(false), d1 = Array(16).fill(false), d2 = Array(16).fill(false);
        let ans = 0;
        const bt = (r) => {
          if (r === 8) { ans++; return; }
          for (let c = 0; c < 8; c++) {
            if (g[r][c] === '*' || col[c] || d1[r - c + 8] || d2[r + c]) continue;
            col[c] = d1[r - c + 8] = d2[r + c] = true;
            bt(r + 1);
            col[c] = d1[r - c + 8] = d2[r + c] = false;
          }
        };
        bt(0);
        return { input: g.join('\n') + '\n', output: `${ans}\n` };
      });
    },
  },
  {
    code: 'BT07',
    title: 'Giải bảng Sudoku 9×9',
    topic_slug: 'de-quy-quay-lui',
    difficulty: 4,
    week: 4,
    is_required: false,
    tags: ['Quay lui', 'Sudoku', 'Cắt nhánh'],
    source_name: 'LeetCode 37 / POJ 2676 – Sudoku Solver',
    source_platform: 'POJ / Kinh điển',
    source_url: 'http://poj.org/problem?id=2676',
    statement_md: `Cho bảng Sudoku $9 \\times 9$ trong đó các chữ số \`1\`–\`9\` là ô đã điền sẵn và \`0\` là ô trống. Dữ liệu đảm bảo có **duy nhất một nghiệm**. Hãy điền đầy đủ bảng sao cho mỗi hàng, mỗi cột và mỗi ô vuông con $3 \\times 3$ đều chứa đủ các số từ $1$ đến $9$.`,
    input_format: '9 dòng, mỗi dòng gồm 9 số nguyên cách nhau bởi dấu cách (0 biểu thị ô trống).',
    output_format: '9 dòng, mỗi dòng 9 số nguyên cách nhau bởi dấu cách của bảng Sudoku hoàn chỉnh.',
    constraints_text: 'Bảng 9 × 9 có nghiệm duy nhất',
    samples: [{
      input: '5 3 0 0 7 0 0 0 0\n6 0 0 1 9 5 0 0 0\n0 9 8 0 0 0 0 6 0\n8 0 0 0 6 0 0 0 3\n4 0 0 8 0 3 0 0 1\n7 0 0 0 2 0 0 0 6\n0 6 0 0 0 0 2 8 0\n0 0 0 4 1 9 0 0 5\n0 0 0 0 8 0 0 7 9',
      output: '5 3 4 6 7 8 9 1 2\n6 7 2 1 9 5 3 4 8\n1 9 8 3 4 2 5 6 7\n8 5 9 7 6 1 4 2 3\n4 2 6 8 5 3 7 9 1\n7 1 3 9 2 4 8 5 6\n9 6 1 5 3 7 2 8 4\n2 8 7 4 1 9 6 3 5\n3 4 5 2 8 6 1 7 9',
    }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint g[9][9], rowM[9], colM[9], boxM[9];\nvector<pair<int,int>> emp;\nbool dfs(int idx){\n  if(idx==(int)emp.size()) return true;\n  auto [r,c] = emp[idx]; int b=(r/3)*3+c/3;\n  int used = rowM[r]|colM[c]|boxM[b];\n  for(int d=1;d<=9;d++) if(!(used&(1<<d))){\n    g[r][c]=d; rowM[r]|=1<<d; colM[c]|=1<<d; boxM[b]|=1<<d;\n    if(dfs(idx+1)) return true;\n    g[r][c]=0; rowM[r]^=1<<d; colM[c]^=1<<d; boxM[b]^=1<<d;\n  }\n  return false;\n}\nint main(){ for(int i=0;i<9;i++) for(int j=0;j<9;j++){ cin>>g[i][j]; if(!g[i][j]) emp.push_back({i,j}); else { int d=g[i][j]; rowM[i]|=1<<d; colM[j]|=1<<d; boxM[(i/3)*3+j/3]|=1<<d; } } dfs(0); for(int i=0;i<9;i++) for(int j=0;j<9;j++) cout<<g[i][j]<<(j==8?"\\n":" "); }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\ng = [data[i*9:(i+1)*9] for i in range(9)]\nrowM = [0]*9; colM = [0]*9; boxM = [0]*9\nemp = []\nfor r in range(9):\n    for c in range(9):\n        d = g[r][c]\n        if d == 0:\n            emp.append((r, c))\n        else:\n            bit = 1 << d\n            rowM[r] |= bit; colM[c] |= bit; boxM[(r//3)*3 + c//3] |= bit\ndef dfs(idx):\n    if idx == len(emp): return True\n    r, c = emp[idx]\n    b = (r//3)*3 + c//3\n    used = rowM[r] | colM[c] | boxM[b]\n    for d in range(1, 10):\n        bit = 1 << d\n        if not (used & bit):\n            g[r][c] = d\n            rowM[r] |= bit; colM[c] |= bit; boxM[b] |= bit\n            if dfs(idx + 1): return True\n            g[r][c] = 0\n            rowM[r] ^= bit; colM[c] ^= bit; boxM[b] ^= bit\n    return False\ndfs(0)\nprint("\\n".join(" ".join(map(str, row)) for row in g))\n`,
    genTests() {
      const baseSolved = [
        [5,3,4,6,7,8,9,1,2],
        [6,7,2,1,9,5,3,4,8],
        [1,9,8,3,4,2,5,6,7],
        [8,5,9,7,6,1,4,2,3],
        [4,2,6,8,5,3,7,9,1],
        [7,1,3,9,2,4,8,5,6],
        [9,6,1,5,3,7,2,8,4],
        [2,8,7,4,1,9,6,3,5],
        [3,4,5,2,8,6,1,7,9],
      ];
      const rng = makeRng(807);
      const countSolutions = (puzzle) => {
        const g = puzzle.map((r) => [...r]);
        const rM = Array(9).fill(0), cM = Array(9).fill(0), bM = Array(9).fill(0), emp = [];
        for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
          if (!g[r][c]) emp.push([r, c]);
          else { const bit = 1 << g[r][c]; rM[r] |= bit; cM[c] |= bit; bM[Math.floor(r / 3) * 3 + Math.floor(c / 3)] |= bit; }
        }
        let cnt = 0;
        const bt = (idx) => {
          if (cnt > 1) return;
          if (idx === emp.length) { cnt++; return; }
          const [r, c] = emp[idx];
          const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
          const u = rM[r] | cM[c] | bM[b];
          for (let d = 1; d <= 9; d++) if (!(u & (1 << d))) {
            const bit = 1 << d;
            rM[r] |= bit; cM[c] |= bit; bM[b] |= bit;
            bt(idx + 1);
            rM[r] ^= bit; cM[c] ^= bit; bM[b] ^= bit;
          }
        };
        bt(0);
        return cnt;
      };

      const tests = [];
      for (let t = 0; t < 10; t++) {
        const perm = t === 0 ? [0,1,2,3,4,5,6,7,8,9] : [0, ...rng.shuffle([1,2,3,4,5,6,7,8,9])];
        const solved = baseSolved.map((row) => row.map((v) => perm[v]));
        const puz = solved.map((r) => [...r]);
        const cells = rng.shuffle(Array.from({ length: 81 }, (_, i) => [Math.floor(i / 9), i % 9]));
        let removed = 0;
        for (const [r, c] of cells) {
          if (removed >= 42) break;
          const backup = puz[r][c];
          puz[r][c] = 0;
          if (countSolutions(puz) !== 1) puz[r][c] = backup;
          else removed++;
        }
        tests.push({
          input: puz.map((r) => r.join(' ')).join('\n') + '\n',
          output: solved.map((r) => r.join(' ')).join('\n') + '\n',
        });
      }
      return tests;
    },
  },
  {
    code: 'BT08',
    title: 'Đếm tập con có tổng bằng X với N ≤ 40 (Meet in the Middle)',
    topic_slug: 'de-quy-quay-lui',
    difficulty: 5,
    week: 4,
    is_required: false,
    tags: ['Meet in the Middle', 'Chia đôi tập'],
    source_name: 'CSES Problem Set – Meet in the Middle (1628)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1628',
    statement_md: `Cho mảng gồm $n$ số nguyên dương ($n \\le 36$) và tổng mục tiêu $X$. Hãy đếm xem có bao nhiêu cách chọn một tập con các phần tử có tổng đúng bằng $X$.`,
    input_format: 'Dòng 1: $n, X$. Dòng 2: $n$ số nguyên dương $t_1, \\dots, t_n$.',
    output_format: 'Số cách chọn tập con có tổng bằng $X$.',
    constraints_text: '1 ≤ n ≤ 36; 1 ≤ X, t_i ≤ 10^9',
    samples: [{ input: '4 5\n1 2 3 2', output: '3', explanation: 'Ba tập con là {2, 3} (vị trí 2,3), {3, 2} (vị trí 3,4) và {1, 2, 2}.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long X; cin>>n>>X; vector<long long> a(n); for(auto &v:a) cin>>v; auto gen=[&](int l,int r){ vector<long long> s={0}; for(int i=l;i<r;i++){ int sz=s.size(); for(int j=0;j<sz;j++) if(s[j]+a[i]<=X) s.push_back(s[j]+a[i]); } sort(s.begin(),s.end()); return s; }; auto L=gen(0,n/2), R=gen(n/2,n); long long ans=0; for(auto v:L){ auto [it1,it2]=equal_range(R.begin(),R.end(),X-v); ans += (it2-it1); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys, bisect\ndata = list(map(int, sys.stdin.read().split()))\nn, X = data[0], data[1]\na = data[2:]\ndef gen(arr):\n    s = [0]\n    for v in arr:\n        s += [x + v for x in s if x + v <= X]\n    s.sort()\n    return s\nL = gen(a[:n//2])\nR = gen(a[n//2:])\nans = 0\nfor v in L:\n    need = X - v\n    ans += bisect.bisect_right(R, need) - bisect.bisect_left(R, need)\nprint(ans)\n`,
    time_limit_ms: 2500,
    genTests() {
      const rng = makeRng(808);
      const sets = [[5, [1, 2, 3, 2]], [10, [10]], [6, [2, 2, 2, 2]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 32 : rng.int(8, 24);
        const arr = Array.from({ length: n }, () => rng.int(1, 50));
        const X = rng.int(20, 250);
        sets.push([X, arr]);
      }
      return sets.map(([X, a]) => {
        const gen = (sub) => {
          let s = [0];
          for (const v of sub) {
            const len = s.length;
            for (let i = 0; i < len; i++) if (s[i] + v <= X) s.push(s[i] + v);
          }
          return s;
        };
        const L = gen(a.slice(0, Math.floor(a.length / 2)));
        const R = gen(a.slice(Math.floor(a.length / 2)));
        const mp = new Map();
        for (const v of R) mp.set(v, (mp.get(v) || 0) + 1);
        let ans = 0n;
        for (const v of L) ans += BigInt(mp.get(X - v) || 0);
        return { input: `${a.length} ${X}\n${a.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
];
