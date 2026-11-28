const { makeRng, MOD, modPow, gcdBig } = require('./rng');

// Precompute factorials up to 2,000,005 once for Combinatorics seed generation
const MAXF = 2000005;
const FACT = new BigInt64Array(MAXF);
const INVF = new BigInt64Array(MAXF);
FACT[0] = 1n;
for (let i = 1; i < MAXF; i++) FACT[i] = (FACT[i - 1] * BigInt(i)) % MOD;
INVF[MAXF - 1] = modPow(FACT[MAXF - 1], MOD - 2n, MOD);
for (let i = MAXF - 2; i >= 0; i--) INVF[i] = (INVF[i + 1] * BigInt(i + 1)) % MOD;
function nCrMod(n, r) {
  if (r < 0 || r > n) return 0n;
  return (((FACT[n] * INVF[r]) % MOD) * INVF[n - r]) % MOD;
}

// =========================================================================
// TOPICS 15 & 16 (8 + 10 = 18 problems -> Total = 136 problems!)
// =========================================================================
module.exports = [
  // ================= TOPIC 15: HÌNH HỌC, TỔ HỢP & XÁC SUẤT =================
  {
    code: 'GEO01',
    title: 'Vị trí tương đối của Điểm với Đường thẳng có hướng',
    topic_slug: 'hinh-hoc-to-hop-xac-suat',
    difficulty: 1,
    week: 2,
    is_required: true,
    tags: ['Hình học', 'Tích có hướng'],
    source_name: 'CSES Problem Set – Point Location Test (2189)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2189',
    statement_md: `Cho $t$ truy vấn, mỗi truy vấn gồm 3 điểm $P_1(x_1, y_1)$, $P_2(x_2, y_2)$ và $P_3(x_3, y_3)$. Khi nhìn dọc theo tia từ $P_1$ đến $P_2$, điểm $P_3$ nằm bên trái (\`LEFT\`), bên phải (\`RIGHT\`) hay nằm trên đường thẳng (\`TOUCH\`)?`,
    input_format: 'Dòng 1: $t$. $t$ dòng sau mỗi dòng chứa 6 số nguyên $x_1, y_1, x_2, y_2, x_3, y_3$.',
    output_format: 'Gồm $t$ dòng in `LEFT`, `RIGHT` hoặc `TOUCH`.',
    constraints_text: '1 ≤ t ≤ 5·10^4; -10^9 ≤ x_i, y_i ≤ 10^9',
    samples: [{ input: '3\n1 1 5 3 2 3\n1 1 5 3 4 1\n1 1 5 3 3 2', output: 'LEFT\nRIGHT\nTOUCH' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int t; cin>>t; while(t--){ long long x1,y1,x2,y2,x3,y3; cin>>x1>>y1>>x2>>y2>>x3>>y3; long long c=(x2-x1)*(y3-y1)-(y2-y1)*(x3-x1); if(c>0) cout<<"LEFT\\n"; else if(c<0) cout<<"RIGHT\\n"; else cout<<"TOUCH\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nt = data[0]\nout = []\nidx = 1\nfor _ in range(t):\n    x1,y1,x2,y2,x3,y3 = data[idx:idx+6]; idx += 6\n    c = (x2-x1)*(y3-y1) - (y2-y1)*(x3-x1)\n    out.append("LEFT" if c > 0 else ("RIGHT" if c < 0 else "TOUCH"))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1501);
      const sets = [[[1, 1, 5, 3, 2, 3], [1, 1, 5, 3, 4, 1], [1, 1, 5, 3, 3, 2]]];
      for (let t = 0; t < 11; t++) {
        const cnt = t === 10 ? 10000 : rng.int(15, 300);
        sets.push(Array.from({ length: cnt }, () => Array.from({ length: 6 }, () => rng.int(-1000000, 1000000))));
      }
      return sets.map((qs) => ({
        input: `${qs.length}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n',
        output: qs.map(([x1, y1, x2, y2, x3, y3]) => {
          const c = BigInt(x2 - x1) * BigInt(y3 - y1) - BigInt(y2 - y1) * BigInt(x3 - x1);
          return c > 0n ? 'LEFT' : c < 0n ? 'RIGHT' : 'TOUCH';
        }).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'GEO02',
    title: 'Chia táo cho trẻ em (Stars and Bars)',
    topic_slug: 'hinh-hoc-to-hop-xac-suat',
    difficulty: 2,
    week: 2,
    is_required: true,
    tags: ['Tổ hợp', 'Chia kẹo Euler'],
    source_name: 'CSES Problem Set – Distributing Apples (1716)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1716',
    statement_md: `Có $n$ em nhỏ và $m$ quả táo giống hệt nhau. Đếm số cách chia hết $m$ quả táo cho $n$ em (có em có thể nhận 0 quả) chia lấy dư cho $10^9 + 7$.`,
    input_format: 'Hai số nguyên dương $n, m$.',
    output_format: 'Số cách chia dư cho $10^9 + 7$.',
    constraints_text: '1 ≤ n, m ≤ 10^6',
    samples: [{ input: '3 2', output: '6', explanation: 'C(3+2-1, 2) = C(4,2) = 6 cách.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst long long MOD=1e9+7;\nlong long pw(long long a,long long b){ long long r=1; while(b){ if(b&1) r=r*a%MOD; a=a*a%MOD; b>>=1; } return r; }\nint main(){ int n,m; cin>>n>>m; int N=n+m-1; vector<long long> f(N+1,1); for(int i=1;i<=N;i++) f[i]=f[i-1]*i%MOD; cout<<f[N]*pw(f[m],MOD-2)%MOD*pw(f[n-1],MOD-2)%MOD<<"\\n"; }`,
    solution_py: `MOD = 10**9 + 7\nn, m = map(int, input().split())\nN = n + m - 1\nf = 1\nfor i in range(1, N + 1):\n    f = f * i % MOD\n    if i == m: fm = f\n    if i == n - 1: fn = f\nif m == 0: fm = 1\nif n - 1 == 0: fn = 1\nprint(f * pow(fm, MOD - 2, MOD) % MOD * pow(fn, MOD - 2, MOD) % MOD)\n`,
    genTests() {
      const pairs = [[3, 2], [1, 1], [1, 100], [100, 1], [5, 5], [10, 20], [500, 500], [10000, 20000], [100000, 100000], [500000, 500000], [999999, 1000000], [1000000, 1000000]];
      return pairs.map(([n, m]) => ({ input: `${n} ${m}\n`, output: `${nCrMod(n + m - 1, m)}\n` }));
    },
  },
  {
    code: 'GEO03',
    title: 'Hai lần diện tích Đa giác đơn (Công thức Shoelace)',
    topic_slug: 'hinh-hoc-to-hop-xac-suat',
    difficulty: 2,
    week: 2,
    is_required: true,
    tags: ['Hình học', 'Shoelace'],
    source_name: 'CSES Problem Set – Polygon Area (2191)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2191',
    statement_md: `Cho đa giác đơn gồm $n$ đỉnh $(x_1, y_1), \\dots, (x_n, y_n)$ liệt kê theo thứ tự đi dọc biên. Để kết quả luôn là số nguyên, hãy in ra **$2 \\times \\text{Diện tích}$** của đa giác.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau chứa tọa độ nguyên $x_i, y_i$.',
    output_format: 'Một số nguyên dương bằng $2S$.',
    constraints_text: '3 ≤ n ≤ 1000; |x_i|, |y_i| ≤ 10^9',
    samples: [{ input: '4\n1 1\n4 2\n3 5\n1 4', output: '16' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int n; cin>>n; vector<long long> x(n), y(n); for(int i=0;i<n;i++) cin>>x[i]>>y[i]; long long s=0; for(int i=0;i<n;i++){ int j=(i+1)%n; s += x[i]*y[j] - x[j]*y[i]; } cout<<llabs(s)<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\npts = [(data[2*i+1], data[2*i+2]) for i in range(n)]\ns = sum(pts[i][0]*pts[(i+1)%n][1] - pts[(i+1)%n][0]*pts[i][1] for i in range(n))\nprint(abs(s))\n`,
    genTests() {
      const rng = makeRng(1503);
      const polys = [[[1, 1], [4, 2], [3, 5], [1, 4]], [[0, 0], [10, 0], [0, 10]], [[0, 0], [1000000000, 0], [1000000000, 1000000000], [0, 1000000000]]];
      for (let t = 0; t < 9; t++) {
        const n = rng.int(4, 200);
        const angles = Array.from({ length: n }, () => rng.next() * Math.PI * 2).sort((a, b) => a - b);
        polys.push(angles.map((ang) => [Math.round(Math.cos(ang) * rng.int(100, 100000)), Math.round(Math.sin(ang) * rng.int(100, 100000))]));
      }
      return polys.map((pts) => {
        let s = 0n;
        for (let i = 0; i < pts.length; i++) {
          const j = (i + 1) % pts.length;
          s += BigInt(pts[i][0]) * BigInt(pts[j][1]) - BigInt(pts[j][0]) * BigInt(pts[i][1]);
        }
        if (s < 0n) s = -s;
        return { input: `${pts.length}\n` + pts.map(([x, y]) => `${x} ${y}`).join('\n') + '\n', output: `${s}\n` };
      });
    },
  },
  {
    code: 'GEO04',
    title: 'Đếm số dãy ngoặc đúng độ dài N (Số Catalan)',
    topic_slug: 'hinh-hoc-to-hop-xac-suat',
    difficulty: 3,
    week: 2,
    is_required: true,
    tags: ['Số Catalan', 'Tổ hợp'],
    source_name: 'CSES Problem Set – Bracket Sequences I (2064)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2064',
    statement_md: `Cho số nguyên dương $n$. Hãy đếm số dãy ngoặc tròn \`()\` hợp lệ có độ dài đúng bằng $n$ (chia lấy dư cho $10^9 + 7$). Lưu ý nếu $n$ lẻ thì không có dãy nào hợp lệ.`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'Số dãy ngoặc hợp lệ mod $10^9 + 7$.',
    constraints_text: '1 ≤ n ≤ 10^6',
    samples: [{ input: '6', output: '5', explanation: '((())), (()()), (())(), ()(()), ()()().' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst long long MOD=1e9+7;\nlong long pw(long long a,long long b){ long long r=1; while(b){ if(b&1) r=r*a%MOD; a=a*a%MOD; b>>=1; } return r; }\nint main(){ int n; cin>>n; if(n%2){ cout<<0<<"\\n"; return 0; } int k=n/2; vector<long long> f(2*k+1,1); for(int i=1;i<=2*k;i++) f[i]=f[i-1]*i%MOD; cout<<f[2*k]*pw(f[k],MOD-2)%MOD*pw(f[k+1],MOD-2)%MOD<<"\\n"; }`,
    solution_py: `MOD = 10**9 + 7\nn = int(input())\nif n % 2 == 1:\n    print(0)\nelse:\n    k = n // 2\n    f = 1\n    for i in range(1, 2 * k + 1):\n        f = f * i % MOD\n        if i == k: fk = f\n        if i == k + 1: fk1 = f\n    print(f * pow(fk, MOD - 2, MOD) % MOD * pow(fk1, MOD - 2, MOD) % MOD)\n`,
    genTests() {
      const ns = [6, 1, 2, 3, 4, 8, 10, 20, 100, 99999, 500000, 1000000];
      return ns.map((n) => {
        if (n % 2 === 1) return { input: `${n}\n`, output: '0\n' };
        const k = n / 2;
        const ans = (nCrMod(2 * k, k) * modPow(k + 1, MOD - 2n, MOD)) % MOD;
        return { input: `${n}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'GEO05',
    title: 'Đếm hoán vị mất thứ tự (Derangements - Christmas Party)',
    topic_slug: 'hinh-hoc-to-hop-xac-suat',
    difficulty: 3,
    week: 2,
    is_required: true,
    tags: ['Tổ hợp', 'Bao hàm - Loại trừ'],
    source_name: 'CSES Problem Set – Christmas Party (1717)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1717',
    statement_md: `Trong bữa tiệc có $n$ bạn nhỏ, mỗi bạn mang theo 1 món quà. Đếm số cách phát lại $n$ món quà sao cho **không bạn nào nhận lại đúng món quà của chính mình**, chia dư cho $10^9 + 7$.`,
    input_format: 'Một số nguyên dương $n$.',
    output_format: 'Số hoán vị mất thứ tự $D_n \\bmod (10^9 + 7)$.',
    constraints_text: '1 ≤ n ≤ 10^6',
    samples: [{ input: '4', output: '9' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nconst long long MOD=1e9+7;\nint main(){ int n; cin>>n; if(n==1){ cout<<0<<"\\n"; return 0; } long long d1=0, d2=1; for(int i=3;i<=n;i++){ long long d=(i-1)*(d1+d2)%MOD; d1=d2; d2=d; } cout<<d2<<"\\n"; }`,
    solution_py: `MOD = 10**9 + 7\nn = int(input())\nif n == 1:\n    print(0)\nelse:\n    d1, d2 = 0, 1\n    for i in range(3, n + 1):\n        d1, d2 = d2, (i - 1) * (d1 + d2) % MOD\n    print(d2)\n`,
    genTests() {
      const ns = [4, 1, 2, 3, 5, 6, 10, 50, 1000, 50000, 500000, 1000000];
      const maxN = 1000000;
      const d = new BigInt64Array(maxN + 1);
      d[1] = 0n; d[2] = 1n;
      for (let i = 3; i <= maxN; i++) d[i] = (BigInt(i - 1) * (d[i - 1] + d[i - 2])) % MOD;
      return ns.map((n) => ({ input: `${n}\n`, output: `${d[n]}\n` }));
    },
  },
  {
    code: 'GEO06',
    title: 'Kiểm tra hai đoạn thẳng cắt nhau (Line Segment Intersection)',
    topic_slug: 'hinh-hoc-to-hop-xac-suat',
    difficulty: 4,
    week: 8,
    is_required: true,
    tags: ['Hình học', 'Giao đoạn thẳng'],
    source_name: 'CSES Problem Set – Line Segment Intersection (2190)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2190',
    statement_md: `Cho $t$ truy vấn, mỗi truy vấn gồm hai đoạn thẳng $AB$ và $CD$. Kiểm tra xem hai đoạn thẳng có ít nhất một điểm chung (kể cả chạm tại đầu mút) hay không.`,
    input_format: 'Dòng 1: $t$. $t$ dòng sau chứa 8 số nguyên $x_1, y_1, x_2, y_2, x_3, y_3, x_4, y_4$.',
    output_format: 'Gồm $t$ dòng in `YES` hoặc `NO`.',
    constraints_text: '1 ≤ t ≤ 5·10^4; -10^9 ≤ tọa độ ≤ 10^9',
    samples: [{ input: '3\n1 1 5 3 1 2 4 3\n1 1 5 3 1 1 4 3\n1 1 5 3 2 3 4 1', output: 'NO\nYES\nYES' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nstruct P{ long long x,y; };\nint sgn(long long v){ return (v>0)-(v<0); }\nlong long cr(P a,P b,P c){ return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x); }\nbool onSeg(P a,P b,P p){ return cr(a,b,p)==0 && min(a.x,b.x)<=p.x && p.x<=max(a.x,b.x) && min(a.y,b.y)<=p.y && p.y<=max(a.y,b.y); }\nbool inter(P a,P b,P c,P d){\n  if(onSeg(a,b,c)||onSeg(a,b,d)||onSeg(c,d,a)||onSeg(c,d,b)) return true;\n  return sgn(cr(a,b,c))*sgn(cr(a,b,d))<0 && sgn(cr(c,d,a))*sgn(cr(c,d,b))<0;\n}\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int t; cin>>t; while(t--){ P a,b,c,d; cin>>a.x>>a.y>>b.x>>b.y>>c.x>>c.y>>d.x>>d.y; cout<<(inter(a,b,c,d)?"YES\\n":"NO\\n"); } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nt = data[0]\ndef cr(ax,ay,bx,by,cx,cy):\n    return (bx-ax)*(cy-ay) - (by-ay)*(cx-ax)\ndef sgn(v):\n    return 1 if v > 0 else (-1 if v < 0 else 0)\ndef on_seg(ax,ay,bx,by,px,py):\n    return cr(ax,ay,bx,by,px,py)==0 and min(ax,bx)<=px<=max(ax,bx) and min(ay,by)<=py<=max(ay,by)\nout = []\nidx = 1\nfor _ in range(t):\n    x1,y1,x2,y2,x3,y3,x4,y4 = data[idx:idx+8]; idx += 8\n    if on_seg(x1,y1,x2,y2,x3,y3) or on_seg(x1,y1,x2,y2,x4,y4) or on_seg(x3,y3,x4,y4,x1,y1) or on_seg(x3,y3,x4,y4,x2,y2):\n        out.append("YES")\n    elif sgn(cr(x1,y1,x2,y2,x3,y3))*sgn(cr(x1,y1,x2,y2,x4,y4)) < 0 and sgn(cr(x3,y3,x4,y4,x1,y1))*sgn(cr(x3,y3,x4,y4,x2,y2)) < 0:\n        out.append("YES")\n    else:\n        out.append("NO")\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1506);
      const cr = (ax, ay, bx, by, cx, cy) => BigInt(bx - ax) * BigInt(cy - ay) - BigInt(by - ay) * BigInt(cx - ax);
      const sgn = (v) => (v > 0n ? 1 : v < 0n ? -1 : 0);
      const onSeg = (ax, ay, bx, by, px, py) =>
        cr(ax, ay, bx, by, px, py) === 0n &&
        Math.min(ax, bx) <= px && px <= Math.max(ax, bx) &&
        Math.min(ay, by) <= py && py <= Math.max(ay, by);
      const check = ([x1, y1, x2, y2, x3, y3, x4, y4]) => {
        if (onSeg(x1, y1, x2, y2, x3, y3) || onSeg(x1, y1, x2, y2, x4, y4) || onSeg(x3, y3, x4, y4, x1, y1) || onSeg(x3, y3, x4, y4, x2, y2)) return 'YES';
        return sgn(cr(x1, y1, x2, y2, x3, y3)) * sgn(cr(x1, y1, x2, y2, x4, y4)) < 0 && sgn(cr(x3, y3, x4, y4, x1, y1)) * sgn(cr(x3, y3, x4, y4, x2, y2)) < 0 ? 'YES' : 'NO';
      };
      const sets = [[[1, 1, 5, 3, 1, 2, 4, 3], [1, 1, 5, 3, 1, 1, 4, 3], [1, 1, 5, 3, 2, 3, 4, 1]], [[0, 0, 2, 2, 3, 3, 5, 5], [0, 0, 4, 4, 2, 2, 6, 6]]];
      for (let t = 0; t < 10; t++) {
        const cnt = t === 9 ? 6000 : rng.int(15, 250);
        sets.push(Array.from({ length: cnt }, () => Array.from({ length: 8 }, () => rng.int(-50, 50))));
      }
      return sets.map((qs) => ({
        input: `${qs.length}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n',
        output: qs.map(check).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'GEO07',
    title: 'Xác suất tung đồng xu có trọng số (AtCoder DP I - Coins)',
    topic_slug: 'hinh-hoc-to-hop-xac-suat',
    difficulty: 4,
    week: 5,
    is_required: false,
    tags: ['Xác suất', 'Quy hoạch động'],
    source_name: 'AtCoder Educational DP Contest – Problem I: Coins',
    source_platform: 'AtCoder',
    source_url: 'https://atcoder.jp/contests/dp/tasks/dp_i',
    checker_type: 'float_1e6',
    statement_md: `Cho $n$ đồng xu ($n$ là số nguyên dương **lẻ**). Đồng xu thứ $i$ xuất hiện mặt ngửa với xác suất $p_i$ và mặt sấp với xác suất $1 - p_i$. Tung đồng thời cả $n$ đồng xu, tính xác suất để **số mặt ngửa nhiều hơn số mặt sấp** (sai số tuyệt đối/tương đối không quá $10^{-6}$).`,
    input_format: 'Dòng 1: số lẻ $n$. Dòng 2: $n$ số thực $p_1, \\dots, p_n$ ($0 < p_i < 1$).',
    output_format: 'Xác suất tìm được (in ít nhất 9 chữ số thập phân).',
    constraints_text: '1 ≤ n ≤ 1500 (n lẻ)',
    samples: [{ input: '3\n0.30 0.60 0.80', output: '0.6120000000' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int n; cin>>n; vector<double> dp(n+1,0.0); dp[0]=1.0; for(int i=1;i<=n;i++){ double p; cin>>p; for(int j=i;j>=1;j--) dp[j]=dp[j]*(1.0-p)+dp[j-1]*p; dp[0]*=(1.0-p); } double ans=0; for(int j=(n+1)/2;j<=n;j++) ans+=dp[j]; cout<<fixed<<setprecision(10)<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = sys.stdin.read().split()\nn = int(data[0])\ndp = [0.0] * (n + 1)\ndp[0] = 1.0\nfor i in range(1, n + 1):\n    p = float(data[i])\n    q = 1.0 - p\n    for j in range(i, 0, -1):\n        dp[j] = dp[j] * q + dp[j-1] * p\n    dp[0] *= q\nprint(f"{sum(dp[(n+1)//2:]):.10f}")\n`,
    genTests() {
      const rng = makeRng(1507);
      const sets = [['0.30', '0.60', '0.80'], ['0.50'], ['0.42', '0.01', '0.42', '0.99', '0.42']];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 799 : rng.int(3, 60) * 2 + 1;
        sets.push(Array.from({ length: n }, () => (rng.int(1, 99) / 100).toFixed(2)));
      }
      return sets.map((ps) => {
        const n = ps.length;
        const dp = new Float64Array(n + 1);
        dp[0] = 1.0;
        for (let i = 1; i <= n; i++) {
          const p = parseFloat(ps[i - 1]);
          for (let j = i; j >= 1; j--) dp[j] = dp[j] * (1 - p) + dp[j - 1] * p;
          dp[0] *= 1 - p;
        }
        let ans = 0;
        for (let j = (n + 1) / 2; j <= n; j++) ans += dp[j];
        return { input: `${n}\n${ps.join(' ')}\n`, output: `${ans.toFixed(10)}\n` };
      });
    },
  },
  {
    code: 'GEO08',
    title: 'Đếm số điểm trên Bao lồi (Convex Hull - Monotone Chain)',
    topic_slug: 'hinh-hoc-to-hop-xac-suat',
    difficulty: 5,
    week: 8,
    is_required: false,
    tags: ['Bao lồi (Convex Hull)', 'Hình học'],
    source_name: 'CSES Problem Set – Convex Hull (2195) (số đỉnh trên biên bao lồi)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2195',
    statement_md: `Cho tập gồm $n$ điểm nguyên phân biệt trên mặt phẳng Oxy (không tất cả thẳng hàng). Hãy tìm **số lượng điểm trong tập đã cho nằm trên biên của bao lồi** (kể cả các điểm thẳng hàng nằm trên cạnh của bao lồi).`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau chứa tọa độ $x_i, y_i$.',
    output_format: 'Một số nguyên là tổng số điểm nằm trên biên bao lồi.',
    constraints_text: '3 ≤ n ≤ 10^5; -10^9 ≤ x_i, y_i ≤ 10^9',
    samples: [{ input: '6\n2 1\n2 5\n3 3\n4 3\n4 4\n6 3', output: '4', explanation: '4 đỉnh trên biên bao lồi là (2,1), (2,5), (4,4), (6,3).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nstruct P{ long long x,y; bool operator<(const P& o)const{ return x!=o.x?x<o.x:y<o.y; } bool operator==(const P& o)const{ return x==o.x&&y==o.y; } };\nlong long cr(P a,P b,P c){ return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x); }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<P> p(n); for(auto &pt:p) cin>>pt.x>>pt.y; sort(p.begin(),p.end()); vector<P> lo, up; for(auto pt:p){ while(lo.size()>=2 && cr(lo[lo.size()-2], lo.back(), pt) < 0) lo.pop_back(); lo.push_back(pt); } for(int i=n-1;i>=0;i--){ auto pt=p[i]; while(up.size()>=2 && cr(up[up.size()-2], up.back(), pt) < 0) up.pop_back(); up.push_back(pt); } vector<P> all=lo; all.insert(all.end(), up.begin(), up.end()); sort(all.begin(),all.end()); all.erase(unique(all.begin(),all.end()), all.end()); cout<<all.size()<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\npts = sorted((data[2*i+1], data[2*i+2]) for i in range(n))\ndef cr(a, b, c):\n    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])\nlo = []\nfor pt in pts:\n    while len(lo) >= 2 and cr(lo[-2], lo[-1], pt) < 0:\n        lo.pop()\n    lo.append(pt)\nup = []\nfor pt in reversed(pts):\n    while len(up) >= 2 and cr(up[-2], up[-1], pt) < 0:\n        up.pop()\n    up.append(pt)\nprint(len(set(lo + up)))\n`,
    genTests() {
      const rng = makeRng(1508);
      const sets = [[[2, 1], [2, 5], [3, 3], [4, 3], [4, 4], [6, 3]], [[0, 0], [2, 0], [4, 0], [0, 4], [4, 4], [2, 2]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 15000 : rng.int(10, 400);
        const mp = new Set();
        const pts = [];
        while (pts.length < n) {
          const x = rng.int(-5000, 5000), y = rng.int(-5000, 5000);
          const k = `${x},${y}`;
          if (!mp.has(k)) { mp.add(k); pts.push([x, y]); }
        }
        sets.push(pts);
      }
      return sets.map((ptsRaw) => {
        const pts = [...ptsRaw].sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
        const cr = (a, b, c) => BigInt(b[0] - a[0]) * BigInt(c[1] - a[1]) - BigInt(b[1] - a[1]) * BigInt(c[0] - a[0]);
        const lo = [], up = [];
        for (const pt of pts) {
          while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pt) < 0n) lo.pop();
          lo.push(pt);
        }
        for (let i = pts.length - 1; i >= 0; i--) {
          const pt = pts[i];
          while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pt) < 0n) up.pop();
          up.push(pt);
        }
        const uniq = new Set([...lo, ...up].map((p) => `${p[0]},${p[1]}`));
        return { input: `${ptsRaw.length}\n` + ptsRaw.map(([x, y]) => `${x} ${y}`).join('\n') + '\n', output: `${uniq.size}\n` };
      });
    },
  },

  // ================= TOPIC 16: ĐỀ THI TỔNG HỢP (HSG TỈNH / VOI / THT / ICPC) =================
  {
    code: 'HSG01',
    title: '[HSG Tỉnh - File I/O] Đếm số chính phương trên đoạn [L, R]',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 1,
    week: 8,
    is_required: true,
    io_mode: 'file',
    input_file: 'CPHUONG.INP',
    output_file: 'CPHUONG.OUT',
    scoring_mode: 'subtask',
    subtasks: [
      { id: 1, points: 50, description: 'R ≤ 10^6' },
      { id: 2, points: 50, description: 'R ≤ 10^18' },
    ],
    tags: ['Đề HSG Tỉnh', 'File INP/OUT', 'Số học'],
    source_name: 'Mô phỏng Đề thi HSG Tin học cấp Tỉnh Thừa Thiên Huế (Câu 1 – Số chính phương)',
    source_platform: 'HSG Tỉnh',
    source_url: 'https://oj.vnoj.org/',
    statement_md: `*(Bài tập đọc từ file \`CPHUONG.INP\` và ghi ra file \`CPHUONG.OUT\` chuẩn thể thức thi HSG Tỉnh)*\n\nCho hai số nguyên dương $L, R$ ($1 \\le L \\le R \\le 10^{18}$). Hãy đếm xem trong đoạn $[L, R]$ có bao nhiêu **số chính phương** (số có dạng $k^2$ với $k$ nguyên dương).`,
    input_format: 'Đọc từ file `CPHUONG.INP`: một dòng chứa hai số nguyên dương $L, R$.',
    output_format: 'Ghi ra file `CPHUONG.OUT`: số lượng số chính phương thuộc $[L, R]$.',
    constraints_text: 'Subtask 1 (50%): R ≤ 10^6 | Subtask 2 (50%): 1 ≤ L ≤ R ≤ 10^18',
    samples: [{ input: '4 17', output: '3', explanation: 'Các số chính phương là 4, 9, 16.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nlong long isqrt_ll(long long n){ if(n<=0) return 0; long long x=sqrtl((long double)n); while((x+1)*(x+1)<=n) x++; while(x*x>n) x--; return x; }\nint main(){ freopen("CPHUONG.INP","r",stdin); freopen("CPHUONG.OUT","w",stdout); long long L,R; cin>>L>>R; cout<<isqrt_ll(R)-isqrt_ll(L-1)<<"\\n"; }`,
    solution_py: `import math\nwith open("CPHUONG.INP", "r") as fi:\n    L, R = map(int, fi.read().split())\nans = math.isqrt(R) - math.isqrt(L - 1)\nwith open("CPHUONG.OUT", "w") as fo:\n    fo.write(str(ans) + "\\n")\n`,
    genTests() {
      const isqrt = (n) => {
        if (n <= 0n) return 0n;
        let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
        while (true) {
          const y = (x + n / x) >> 1n;
          if (y >= x) return x;
          x = y;
        }
      };
      const cases = [
        ['4', '17', 1], ['1', '1', 1], ['2', '3', 1], ['1', '1000000', 1], ['100', '10000', 1], ['999999', '1000000', 1],
        ['1', '1000000000000000000', 2], ['999999999999999999', '1000000000000000000', 2],
        ['1000000000000', '9999999999999999', 2], ['123456789', '987654321012345', 2],
        ['40000000000000000', '90000000000000000', 2], ['2', '999999999999999999', 2],
      ];
      return cases.map(([l, r, st]) => ({
        subtask_id: st,
        points: 100 / cases.length,
        input: `${l} ${r}\n`,
        output: `${isqrt(BigInt(r)) - isqrt(BigInt(l) - 1n)}\n`,
      }));
    },
  },
  {
    code: 'HSG02',
    title: '[Tin Học Trẻ] Ghép số lớn nhất chia hết cho 3',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 2,
    week: 8,
    is_required: true,
    tags: ['Tin học trẻ', 'Tham lam', 'Số học'],
    source_name: 'Lấy cảm hứng từ Đề thi Tin học trẻ cấp Tỉnh / Khu vực (Bảng B/C)',
    source_platform: 'Tin học trẻ',
    source_url: 'https://oj.vnoj.org/',
    statement_md: `Cho $n$ chữ số $d_1, d_2, \\dots, d_n$ ($0 \\le d_i \\le 9$), biết rằng trong đó có **ít nhất một chữ số $0$**. Hãy chọn ra một tập con các chữ số rồi sắp xếp lại để tạo thành **số nguyên không âm lớn nhất chia hết cho $30$** (không in chữ số $0$ vô nghĩa ở đầu, trừ số $0$).`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ chữ số $d_1, \\dots, d_n$ (có ít nhất 1 chữ số 0).',
    output_format: 'Số nguyên lớn nhất chia hết cho 30 tạo được.',
    constraints_text: '1 ≤ n ≤ 10^5',
    samples: [{ input: '5\n0 4 3 1 2', output: '4320', explanation: 'Bỏ chữ số 1 để tổng 4+3+2+0 = 9 chia hết cho 3 và tận cùng là 0.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; int cnt[10]={}, sum=0; for(int i=0;i<n;i++){ int d; cin>>d; cnt[d]++; sum+=d; } auto rem1=[&](int r){ for(int d=r;d<=9;d+=3) if(cnt[d]){ cnt[d]--; return true; } return false; }; int m=sum%3; if(m==1){ if(!rem1(1)){ rem1(2); rem1(2); } } else if(m==2){ if(!rem1(2)){ rem1(1); rem1(1); } } string res=""; for(int d=9;d>=0;d--) res.append(cnt[d], char('0'+d)); if(res.empty() || res[0]=='0') cout<<"0\\n"; else cout<<res<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\ncnt = [0]*10\nfor d in data[1:]:\n    cnt[d] += 1\ns = sum(d * cnt[d] for d in range(10))\ndef rem(r):\n    for d in range(r, 10, 3):\n        if cnt[d] > 0:\n            cnt[d] -= 1\n            return True\n    return False\nm = s % 3\nif m == 1:\n    if not rem(1): rem(2); rem(2)\nelif m == 2:\n    if not rem(2): rem(1); rem(1)\nres = "".join(str(d) * cnt[d] for d in range(9, -1, -1))\nprint("0" if not res or res[0] == '0' else res)\n`,
    genTests() {
      const rng = makeRng(1602);
      const sets = [[0, 4, 3, 1, 2], [0], [0, 0, 1], [0, 2, 2, 2], [0, 9, 8, 7, 6]];
      for (let t = 0; t < 7; t++) {
        const n = t === 6 ? 25000 : rng.int(10, 400);
        const arr = [0, ...Array.from({ length: n - 1 }, () => rng.int(0, 9))];
        sets.push(rng.shuffle(arr));
      }
      return sets.map((arr) => {
        const cnt = Array(10).fill(0);
        let s = 0;
        for (const d of arr) { cnt[d]++; s += d; }
        const rem = (r) => { for (let d = r; d <= 9; d += 3) if (cnt[d] > 0) { cnt[d]--; return true; } return false; };
        if (s % 3 === 1) { if (!rem(1)) { rem(2); rem(2); } }
        else if (s % 3 === 2) { if (!rem(2)) { rem(1); rem(1); } }
        let res = '';
        for (let d = 9; d >= 0; d--) res += String(d).repeat(cnt[d]);
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: (!res || res[0] === '0' ? '0' : res) + '\n' };
      });
    },
  },
  {
    code: 'HSG03',
    title: '[HSG Tỉnh Hà Nội - File I/O] Mua quà lưu niệm (Subtask)',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 2,
    week: 8,
    is_required: true,
    io_mode: 'file',
    input_file: 'MUAQUA.INP',
    output_file: 'MUAQUA.OUT',
    scoring_mode: 'subtask',
    subtasks: [
      { id: 1, points: 40, description: 'N ≤ 2000' },
      { id: 2, points: 60, description: 'N ≤ 2·10^5' },
    ],
    tags: ['Đề HSG Tỉnh', 'File INP/OUT', 'Hai con trỏ'],
    source_name: 'Mô phỏng Đề thi HSG Tin học cấp Thành phố Hà Nội (Bài toán Chọn cặp quà)',
    source_platform: 'HSG Tỉnh',
    source_url: 'https://oj.vnoj.org/',
    statement_md: `*(Đọc từ file \`MUAQUA.INP\`, ghi ra file \`MUAQUA.OUT\`)*\n\nCửa hàng có $n$ món quà lưu niệm với giá $a_1, a_2, \\dots, a_n$. Bạn muốn mua **đúng 2 món quà khác nhau** sao cho tổng giá tiền không vượt quá $S$ và đạt **giá trị lớn nhất có thể** (in \`-1\` nếu không có cặp nào $\\le S$).`,
    input_format: 'File `MUAQUA.INP`: Dòng 1 chứa $n, S$. Dòng 2 chứa $n$ số nguyên dương $a_1, \\dots, a_n$.',
    output_format: 'File `MUAQUA.OUT`: Tổng tiền lớn nhất không quá $S$, hoặc `-1`.',
    constraints_text: 'Subtask 1 (40%): N ≤ 2000 | Subtask 2 (60%): 2 ≤ N ≤ 2·10^5; 1 ≤ a_i, S ≤ 10^9',
    samples: [{ input: '5 15\n4 9 12 7 5', output: '14', explanation: 'Chọn hai món giá 9 và 5 có tổng 14 ≤ 15.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ freopen("MUAQUA.INP","r",stdin); freopen("MUAQUA.OUT","w",stdout); ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long S; cin>>n>>S; vector<long long> a(n); for(auto &x:a) cin>>x; sort(a.begin(),a.end()); int l=0,r=n-1; long long ans=-1; while(l<r){ long long s=a[l]+a[r]; if(s<=S){ ans=max(ans,s); l++; } else r--; } cout<<ans<<"\\n"; }`,
    solution_py: `with open("MUAQUA.INP", "r") as fi:\n    data = list(map(int, fi.read().split()))\nn, S = data[0], data[1]\na = sorted(data[2:])\nl, r, ans = 0, n - 1, -1\nwhile l < r:\n    s = a[l] + a[r]\n    if s <= S:\n        if s > ans: ans = s\n        l += 1\n    else:\n        r -= 1\nwith open("MUAQUA.OUT", "w") as fo:\n    fo.write(str(ans) + "\\n")\n`,
    genTests() {
      const rng = makeRng(1603);
      const sets = [
        [15, [4, 9, 12, 7, 5], 1], [5, [4, 4], 1], [10, [5, 5], 1],
      ];
      for (let t = 0; t < 9; t++) {
        const st = t < 3 ? 1 : 2;
        const n = st === 1 ? rng.int(10, 500) : (t === 8 ? 35000 : rng.int(5000, 15000));
        const S = rng.int(50, 1000000);
        sets.push([S, Array.from({ length: n }, () => rng.int(1, 1000000)), st]);
      }
      return sets.map(([S, arr, st]) => {
        const a = [...arr].sort((x, y) => x - y);
        let l = 0, r = a.length - 1, ans = -1;
        while (l < r) {
          const s = a[l] + a[r];
          if (s <= S) { if (s > ans) ans = s; l++; } else r--;
        }
        return { subtask_id: st, input: `${arr.length} ${S}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'HSG04',
    title: '[ICPC Vietnam National] Đếm tam giác vuông cân nguyên',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 3,
    week: 8,
    is_required: true,
    tags: ['ICPC Vietnam', 'Đếm tổ hợp', 'Map'],
    source_name: 'Lấy cảm hứng từ ICPC Vietnam National Programming Contest – Đếm góc vuông song song trục tọa độ',
    source_platform: 'ICPC Vietnam',
    source_url: 'https://oj.vnoj.org/problems/?search=icpc',
    statement_md: `Cho $n$ điểm nguyên phân biệt $(x_i, y_i)$ trên mặt phẳng tọa độ. Hãy đếm số **tam giác vuông** có đỉnh góc vuông tại một trong $n$ điểm đã cho và hai cạnh góc vuông lần lượt **song song với trục Ox và trục Oy**.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng hai số nguyên $x_i, y_i$.',
    output_format: 'Số lượng tam giác vuông thỏa mãn.',
    constraints_text: '3 ≤ n ≤ 10^5; -10^9 ≤ x_i, y_i ≤ 10^9',
    samples: [{ input: '4\n0 0\n0 2\n3 0\n3 2', output: '4', explanation: '4 đỉnh hình chữ nhật tạo thành 4 tam giác vuông góc tại 4 đỉnh.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<pair<int,int>> p(n); unordered_map<int,long long> cx, cy; for(auto &[x,y]:p){ cin>>x>>y; cx[x]++; cy[y]++; } long long ans=0; for(auto &[x,y]:p) ans += (cx[x]-1)*(cy[y]-1); cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\npts = [(data[2*i+1], data[2*i+2]) for i in range(n)]\ncx, cy = {}, {}\nfor x, y in pts:\n    cx[x] = cx.get(x, 0) + 1\n    cy[y] = cy.get(y, 0) + 1\nprint(sum((cx[x] - 1) * (cy[y] - 1) for x, y in pts))\n`,
    genTests() {
      const rng = makeRng(1604);
      const sets = [[[0, 0], [0, 2], [3, 0], [3, 2]], [[0, 0], [1, 1], [2, 2]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 25000 : rng.int(10, 500);
        const seen = new Set();
        const pts = [];
        while (pts.length < n) {
          const x = rng.int(1, 200), y = rng.int(1, 200);
          const k = `${x},${y}`;
          if (!seen.has(k)) { seen.add(k); pts.push([x, y]); }
        }
        sets.push(pts);
      }
      return sets.map((pts) => {
        const cx = new Map(), cy = new Map();
        for (const [x, y] of pts) { cx.set(x, (cx.get(x) || 0) + 1); cy.set(y, (cy.get(y) || 0) + 1); }
        let ans = 0n;
        for (const [x, y] of pts) ans += BigInt(cx.get(x) - 1) * BigInt(cy.get(y) - 1);
        return { input: `${pts.length}\n` + pts.map(([x, y]) => `${x} ${y}`).join('\n') + '\n', output: `${ans}\n` };
      });
    },
  },
  {
    code: 'HSG05',
    title: '[HSG Tỉnh Nghệ An - File I/O] Trạm phát sóng Wi-Fi tối ưu',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 3,
    week: 8,
    is_required: true,
    io_mode: 'file',
    input_file: 'WIFI.INP',
    output_file: 'WIFI.OUT',
    scoring_mode: 'subtask',
    subtasks: [
      { id: 1, points: 50, description: 'N ≤ 1000' },
      { id: 2, points: 50, description: 'N ≤ 10^5' },
    ],
    tags: ['Đề HSG Tỉnh', 'File INP/OUT', 'Chặt nhị phân'],
    source_name: 'Mô phỏng Đề thi HSG Tin học cấp Tỉnh Nghệ An (Chặt nhị phân bán kính phủ sóng)',
    source_platform: 'HSG Tỉnh',
    source_url: 'https://oj.vnoj.org/',
    statement_md: `*(Đọc từ file \`WIFI.INP\`, ghi ra file \`WIFI.OUT\`)*\n\nDọc con đường thẳng có $n$ ngôi nhà tại tọa độ nguyên $x_1, \\dots, x_n$. Nhà mạng lắp đặt tối đa $k$ trạm phát sóng; mỗi trạm đặt tại tọa độ thực hoặc nguyên có bán kính phủ $R$ sẽ phủ được đoạn độ dài $2R$ (tức hai ngôi nhà cách nhau $\\le 2R$ được phủ bởi 1 trạm). Để kết quả luôn nguyên, hãy tìm **giá trị nguyên nhỏ nhất của đường kính phủ $D = 2R$** sao cho $k$ trạm phủ kín toàn bộ $n$ ngôi nhà.`,
    input_format: 'File `WIFI.INP`: Dòng 1 chứa $n, k$. Dòng 2 chứa $n$ tọa độ nguyên $x_1, \\dots, x_n$.',
    output_format: 'File `WIFI.OUT`: Giá trị nguyên không âm nhỏ nhất của $D = 2R$.',
    constraints_text: 'Subtask 1 (50%): N ≤ 1000 | Subtask 2 (50%): 1 ≤ K ≤ N ≤ 10^5; 0 ≤ x_i ≤ 10^9',
    samples: [{ input: '5 2\n1 3 4 9 12', output: '3', explanation: 'Với D = 3: trạm 1 phủ [1, 4], trạm 2 phủ [9, 12].' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ freopen("WIFI.INP","r",stdin); freopen("WIFI.OUT","w",stdout); ios::sync_with_stdio(false); cin.tie(nullptr); int n,k; cin>>n>>k; vector<long long> x(n); for(auto &v:x) cin>>v; sort(x.begin(),x.end()); long long lo=0, hi=x.back()-x.front(), ans=hi; while(lo<=hi){ long long mid=lo+(hi-lo)/2, cov=-1; int cnt=0; for(auto v:x) if(v>cov){ cnt++; cov=v+mid; } if(cnt<=k){ ans=mid; hi=mid-1; } else lo=mid+1; } cout<<ans<<"\\n"; }`,
    solution_py: `with open("WIFI.INP", "r") as fi:\n    data = list(map(int, fi.read().split()))\nn, k = data[0], data[1]\nx = sorted(data[2:])\nlo, hi = 0, x[-1] - x[0]\nans = hi\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    cnt, cov = 0, -1\n    for v in x:\n        if v > cov:\n            cnt += 1\n            cov = v + mid\n    if cnt <= k:\n        ans = mid\n        hi = mid - 1\n    else:\n        lo = mid + 1\nwith open("WIFI.OUT", "w") as fo:\n    fo.write(str(ans) + "\\n")\n`,
    genTests() {
      const rng = makeRng(1605);
      const sets = [[2, [1, 3, 4, 9, 12], 1], [5, [1, 10, 20, 30, 40], 1]];
      for (let t = 0; t < 10; t++) {
        const st = t < 4 ? 1 : 2;
        const n = st === 1 ? rng.int(10, 500) : (t === 9 ? 25000 : rng.int(2000, 10000));
        const k = rng.int(1, n);
        sets.push([k, Array.from({ length: n }, () => rng.int(0, 1000000000)), st]);
      }
      return sets.map(([k, arr, st]) => {
        const x = [...arr].sort((a, b) => a - b);
        let lo = 0, hi = x[x.length - 1] - x[0], ans = hi;
        while (lo <= hi) {
          const mid = Math.floor((lo + hi) / 2);
          let cnt = 0, cov = -1;
          for (const v of x) if (v > cov) { cnt++; cov = v + mid; }
          if (cnt <= k) { ans = mid; hi = mid - 1; } else lo = mid + 1;
        }
        return { subtask_id: st, input: `${arr.length} ${k}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'HSG06',
    title: '[HSG TP.HCM - File I/O] Mua sách hiệu sách (Book Shop Knapsack)',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 3,
    week: 8,
    is_required: true,
    io_mode: 'file',
    input_file: 'SACH.INP',
    output_file: 'SACH.OUT',
    tags: ['Đề HSG Tỉnh', 'File INP/OUT', 'Quy hoạch động'],
    source_name: 'CSES Book Shop (1158) – Chuyển thể định dạng thi HSG TP.HCM',
    source_platform: 'CSES / HSG Tỉnh',
    source_url: 'https://cses.fi/problemset/task/1158',
    statement_md: `*(Đọc từ file \`SACH.INP\`, ghi ra file \`SACH.OUT\`)*\n\nHiệu sách có $n$ cuốn sách, cuốn thứ $i$ có giá $h_i$ và gồm $s_i$ trang. Với tổng tiền tối đa $X$, mỗi cuốn chỉ mua tối đa 1 bản, hãy tìm **tổng số trang sách nhiều nhất** mua được.`,
    input_format: 'File `SACH.INP`: Dòng 1 chứa $n, X$. Dòng 2 chứa $n$ giá sách $h_i$. Dòng 3 chứa $n$ số trang $s_i$.',
    output_format: 'File `SACH.OUT`: Số trang sách tối đa mua được.',
    constraints_text: '1 ≤ n ≤ 500; 1 ≤ X ≤ 3·10^4; 1 ≤ h_i, s_i ≤ 1000',
    samples: [{ input: '4 10\n4 8 5 3\n5 12 8 1', output: '13', explanation: 'Mua cuốn 1 (giá 4, 5 trang) và cuốn 3 (giá 5, 8 trang) → 13 trang.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ freopen("SACH.INP","r",stdin); freopen("SACH.OUT","w",stdout); ios::sync_with_stdio(false); cin.tie(nullptr); int n,X; cin>>n>>X; vector<int> h(n), s(n), dp(X+1,0); for(int &x:h) cin>>x; for(int &x:s) cin>>x; for(int i=0;i<n;i++) for(int j=X;j>=h[i];j--) dp[j]=max(dp[j], dp[j-h[i]]+s[i]); cout<<dp[X]<<"\\n"; }`,
    solution_py: `with open("SACH.INP", "r") as fi:\n    data = list(map(int, fi.read().split()))\nn, X = data[0], data[1]\nh = data[2:2+n]\ns = data[2+n:2+2*n]\ndp = [0] * (X + 1)\nfor w, v in zip(h, s):\n    for j in range(X, w - 1, -1):\n        nv = dp[j - w] + v\n        if nv > dp[j]: dp[j] = nv\nwith open("SACH.OUT", "w") as fo:\n    fo.write(str(dp[X]) + "\\n")\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(1606);
      const sets = [[10, [4, 8, 5, 3], [5, 12, 8, 1]], [5, [10], [100]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 250 : rng.int(10, 100);
        const X = t === 9 ? 15000 : rng.int(100, 3000);
        sets.push([X, Array.from({ length: n }, () => rng.int(1, 500)), Array.from({ length: n }, () => rng.int(1, 1000))]);
      }
      return sets.map(([X, h, s]) => {
        const dp = new Int32Array(X + 1);
        for (let i = 0; i < h.length; i++)
          for (let j = X; j >= h[i]; j--) if (dp[j - h[i]] + s[i] > dp[j]) dp[j] = dp[j - h[i]] + s[i];
        return { input: `${h.length} ${X}\n${h.join(' ')}\n${s.join(' ')}\n`, output: `${dp[X]}\n` };
      });
    },
  },
  {
    code: 'HSG07',
    title: '[VOI Mock] Vé giảm giá một nửa trên đường bay (Flight Discount)',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 4,
    week: 8,
    is_required: true,
    scoring_mode: 'subtask',
    subtasks: [
      { id: 1, points: 40, description: 'N ≤ 500, M ≤ 2000' },
      { id: 2, points: 60, description: 'N ≤ 5·10^4, M ≤ 10^5' },
    ],
    tags: ['VOI', 'Dijkstra trạng thái'],
    source_name: 'CSES Problem Set – Flight Discount (1195) (Đồ thị trạng thái chuẩn VOI)',
    source_platform: 'CSES / VOI',
    source_url: 'https://cses.fi/problemset/task/1195',
    statement_md: `Có $n$ thành phố và $m$ chuyến bay một chiều từ $a$ đến $b$ giá $c$. Bạn có đúng **1 phiếu giảm giá** cho phép giảm nửa giá một chuyến bay bất kỳ từ $c$ xuống $\\lfloor c / 2 \\rfloor$. Hãy tìm tổng chi phí nhỏ nhất để đi từ thành phố $1$ đến thành phố $n$.`,
    input_format: 'Dòng 1: $n, m$. $m$ dòng sau chứa $a, b, c$ (đảm bảo luôn có đường đi từ 1 tới $n$).',
    output_format: 'Chi phí nhỏ nhất từ $1$ đến $n$.',
    constraints_text: 'Subtask 1 (40%): N ≤ 500 | Subtask 2 (60%): 2 ≤ N ≤ 5·10^4; 1 ≤ M ≤ 10^5; 1 ≤ c ≤ 10^9',
    samples: [{ input: '3 4\n1 2 3\n2 3 1\n1 3 7\n2 1 5', output: '2', explanation: 'Bay 1 → 2 dùng phiếu giảm ⌊3/2⌋ = 1, rồi 2 → 3 giá 1 → tổng 2.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<vector<pair<int,long long>>> adj(n+1); while(m--){ int u,v; long long w; cin>>u>>v>>w; adj[u].push_back({v,w}); } const long long INF=4e18; vector<array<long long,2>> d(n+1, {INF,INF}); priority_queue<tuple<long long,int,int>, vector<tuple<long long,int,int>>, greater<>> pq; d[1][0]=0; pq.push({0,1,0}); while(!pq.empty()){ auto [du,u,used]=pq.top(); pq.pop(); if(du>d[u][used]) continue; for(auto [v,w]:adj[u]){ if(du+w < d[v][used]){ d[v][used]=du+w; pq.push({d[v][used],v,used}); } if(!used && du+w/2 < d[v][1]){ d[v][1]=du+w/2; pq.push({d[v][1],v,1}); } } } cout<<min(d[n][0], d[n][1])<<"\\n"; }`,
    solution_py: `import sys, heapq\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\nadj = [[] for _ in range(n + 1)]\nidx = 2\nfor _ in range(m):\n    u = data[idx]; v = data[idx+1]; w = data[idx+2]; idx += 3\n    adj[u].append((v, w))\nINF = 10**19\nd0 = [INF] * (n + 1)\nd1 = [INF] * (n + 1)\nd0[1] = 0\npq = [(0, 1, 0)]\nwhile pq:\n    du, u, used = heapq.heappop(pq)\n    if used == 0:\n        if du > d0[u]: continue\n        for v, w in adj[u]:\n            if du + w < d0[v]:\n                d0[v] = du + w\n                heapq.heappush(pq, (d0[v], v, 0))\n            if du + (w >> 1) < d1[v]:\n                d1[v] = du + (w >> 1)\n                heapq.heappush(pq, (d1[v], v, 1))\n    else:\n        if du > d1[u]: continue\n        for v, w in adj[u]:\n            if du + w < d1[v]:\n                d1[v] = du + w\n                heapq.heappush(pq, (d1[v], v, 1))\nprint(min(d0[n], d1[n]))\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(1607);
      const sets = [[3, [[1, 2, 3], [2, 3, 1], [1, 3, 7], [2, 1, 5]], 1]];
      for (let t = 0; t < 11; t++) {
        const st = t < 4 ? 1 : 2;
        const n = st === 1 ? rng.int(10, 200) : (t === 10 ? 12000 : rng.int(1000, 4000));
        const edges = [];
        for (let i = 2; i <= n; i++) edges.push([rng.int(1, i - 1), i, rng.int(1, 1000000)]);
        const extra = st === 1 ? 300 : 8000;
        for (let i = 0; i < extra; i++) edges.push([rng.int(1, n), rng.int(1, n), rng.int(1, 1000000)]);
        sets.push([n, edges, st]);
      }
      return sets.map(([n, edges, st]) => {
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v, w] of edges) adj[u].push([v, BigInt(w)]);
        const INF = 10n ** 20n;
        const d0 = Array(n + 1).fill(INF), d1 = Array(n + 1).fill(INF);
        d0[1] = 0n;
        const heap = [[0n, 1, 0]];
        const push = (item) => {
          heap.push(item); let i = heap.length - 1;
          while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
        };
        const pop = () => {
          const top = heap[0], last = heap.pop();
          if (heap.length) {
            heap[0] = last; let i = 0;
            while (true) {
              let l = 2 * i + 1, r = 2 * i + 2, s = i;
              if (l < heap.length && heap[l][0] < heap[s][0]) s = l;
              if (r < heap.length && heap[r][0] < heap[s][0]) s = r;
              if (s === i) break;
              [heap[i], heap[s]] = [heap[s], heap[i]]; i = s;
            }
          }
          return top;
        };
        while (heap.length) {
          const [du, u, used] = pop();
          if (used === 0) {
            if (du > d0[u]) continue;
            for (const [v, w] of adj[u]) {
              if (du + w < d0[v]) { d0[v] = du + w; push([d0[v], v, 0]); }
              if (du + w / 2n < d1[v]) { d1[v] = du + w / 2n; push([d1[v], v, 1]); }
            }
          } else {
            if (du > d1[u]) continue;
            for (const [v, w] of adj[u]) if (du + w < d1[v]) { d1[v] = du + w; push([d1[v], v, 1]); }
          }
        }
        const ans = d0[n] < d1[n] ? d0[n] : d1[n];
        return { subtask_id: st, input: `${n} ${edges.length}\n` + edges.map((e) => e.join(' ')).join('\n') + '\n', output: `${ans}\n` };
      });
    },
  },
  {
    code: 'HSG08',
    title: '[VOI Mock] Dự án thu lợi nhuận lớn nhất (DP + Chặt nhị phân - Projects)',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 4,
    week: 8,
    is_required: true,
    tags: ['VOI', 'Quy hoạch động', 'Binary Search'],
    source_name: 'CSES Problem Set – Projects (1140)',
    source_platform: 'CSES / VOI',
    source_url: 'https://cses.fi/problemset/task/1140',
    statement_md: `Có $n$ dự án, dự án thứ $i$ diễn ra từ ngày $a_i$ đến hết ngày $b_i$ và mang lại tiền thưởng $p_i$. Trong một ngày bạn chỉ được làm tối đa 1 dự án (tức nếu chọn dự án $[a_1, b_1]$ thì dự án tiếp theo phải có $a_2 > b_1$). Tìm **tổng tiền thưởng lớn nhất** đạt được.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng chứa ba số nguyên dương $a_i, b_i, p_i$ ($a_i \\le b_i$).',
    output_format: 'Tổng tiền thưởng lớn nhất.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ a_i ≤ b_i ≤ 10^9; 1 ≤ p_i ≤ 10^9',
    samples: [{ input: '4\n2 4 4\n3 6 6\n6 8 2\n5 7 3', output: '7', explanation: 'Chọn dự án (2,4,4) và (5,7,3) được tổng 7.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<tuple<int,int,long long>> v(n); for(auto &[b,a,p]:v) cin>>a>>b>>p; sort(v.begin(),v.end()); vector<int> ends(n); for(int i=0;i<n;i++) ends[i]=get<0>(v[i]); vector<long long> dp(n+1,0); for(int i=1;i<=n;i++){ auto [b,a,p]=v[i-1]; int j=lower_bound(ends.begin(),ends.begin()+i-1, a)-ends.begin(); dp[i]=max(dp[i-1], dp[j]+p); } cout<<dp[n]<<"\\n"; }`,
    solution_py: `import sys, bisect\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nv = sorted((data[3*i+2], data[3*i+1], data[3*i+3]) for i in range(n))\nends = [x[0] for x in v]\ndp = [0] * (n + 1)\nfor i in range(1, n + 1):\n    b, a, p = v[i - 1]\n    j = bisect.bisect_left(ends, a, 0, i - 1)\n    nv = dp[j] + p\n    dp[i] = nv if nv > dp[i - 1] else dp[i - 1]\nprint(dp[n])\n`,
    genTests() {
      const rng = makeRng(1608);
      const sets = [[[2, 4, 4], [3, 6, 6], [6, 8, 2], [5, 7, 3]], [[1, 5, 10], [5, 8, 20]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 25000 : rng.int(10, 600);
        sets.push(Array.from({ length: n }, () => {
          const a = rng.int(1, 10000);
          return [a, a + rng.int(0, 500), rng.int(1, 1000000000)];
        }));
      }
      return sets.map((raw) => {
        const v = [...raw].sort((x, y) => x[1] - y[1]);
        const ends = v.map((x) => x[1]);
        const dp = Array(v.length + 1).fill(0n);
        for (let i = 1; i <= v.length; i++) {
          const [a, , p] = v[i - 1];
          let l = 0, r = i - 1;
          while (l < r) { const m = (l + r) >> 1; if (ends[m] < a) l = m + 1; else r = m; }
          const cand = dp[l] + BigInt(p);
          dp[i] = cand > dp[i - 1] ? cand : dp[i - 1];
        }
        return { input: `${raw.length}\n` + raw.map((x) => x.join(' ')).join('\n') + '\n', output: `${dp[v.length]}\n` };
      });
    },
  },
  {
    code: 'HSG09',
    title: '[VOI Mock] Truy vấn tổng cây con (Euler Tour + BIT - Subtree Queries)',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 5,
    week: 8,
    is_required: false,
    tags: ['VOI', 'Euler Tour', 'BIT trên cây'],
    source_name: 'CSES Problem Set – Subtree Queries (1137)',
    source_platform: 'CSES / VOI',
    source_url: 'https://cses.fi/problemset/task/1137',
    statement_md: `Cho cây gồm $n$ đỉnh có gốc tại đỉnh $1$, đỉnh $i$ mang giá trị ban đầu $v_i$. Xử lý $q$ truy vấn:\n- \`1 s x\`: đổi giá trị đỉnh $s$ thành $x$.\n- \`2 s\`: tính tổng giá trị tất cả các đỉnh trong cây con gốc $s$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ giá trị $v_1, \\dots, v_n$. $n - 1$ dòng tiếp theo chứa cạnh $a, b$. $q$ dòng cuối chứa truy vấn.',
    output_format: 'In kết quả mọi truy vấn loại 2.',
    constraints_text: '1 ≤ n, q ≤ 10^5; 1 ≤ v_i, x ≤ 10^9',
    samples: [{ input: '5 3\n4 2 5 2 1\n1 2\n1 3\n3 4\n3 5\n2 3\n1 5 3\n2 3', output: '8\n10' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<long long> val(n+1); for(int i=1;i<=n;i++) cin>>val[i]; vector<vector<int>> adj(n+1); for(int i=0;i<n-1;i++){ int u,v; cin>>u>>v; adj[u].push_back(v); adj[v].push_back(u); } vector<int> tin(n+1,0), tout(n+1,0), st={1}, par(n+1,0); int timer=0; while(!st.empty()){ int u=st.back(); if(!tin[u]){ tin[u]=++timer; for(int v:adj[u]) if(v!=par[u]){ par[v]=u; st.push_back(v); } } else { tout[u]=timer; st.pop_back(); } } vector<long long> bit(n+1,0); auto add=[&](int i,long long d){ for(;i<=n;i+=i&-i) bit[i]+=d; }; auto sum=[&](int i){ long long s=0; for(;i>0;i-=i&-i) s+=bit[i]; return s; }; for(int i=1;i<=n;i++) add(tin[i], val[i]); while(q--){ int t,s; cin>>t>>s; if(t==1){ long long x; cin>>x; add(tin[s], x-val[s]); val[s]=x; } else cout<<sum(tout[s])-sum(tin[s]-1)<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\nval = [0] + data[2:2+n]\nadj = [[] for _ in range(n + 1)]\nidx = 2 + n\nfor _ in range(n - 1):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v); adj[v].append(u)\ntin = [0]*(n+1); tout = [0]*(n+1); par = [0]*(n+1)\nst = [1]\ntimer = 0\nwhile st:\n    u = st[-1]\n    if tin[u] == 0:\n        timer += 1; tin[u] = timer\n        for v in adj[u]:\n            if v != par[u]:\n                par[v] = u\n                st.append(v)\n    else:\n        tout[u] = timer\n        st.pop()\nbit = [0]*(n+1)\ndef add(i, d):\n    while i <= n:\n        bit[i] += d\n        i += i & -i\ndef qry(i):\n    s = 0\n    while i > 0:\n        s += bit[i]\n        i -= i & -i\n    return s\nfor i in range(1, n + 1):\n    add(tin[i], val[i])\nout = []\nfor _ in range(q):\n    t = data[idx]; s = data[idx+1]\n    if t == 1:\n        x = data[idx+2]; idx += 3\n        add(tin[s], x - val[s]); val[s] = x\n    else:\n        idx += 2\n        out.append(str(qry(tout[s]) - qry(tin[s] - 1)))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1609);
      const sets = [[[4, 2, 5, 2, 1], [[1, 2], [1, 3], [3, 4], [3, 5]], [[2, 3], [1, 5, 3], [2, 3]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 15000 : rng.int(5, 300);
        const q = t === 10 ? 15000 : rng.int(10, 300);
        const vals = Array.from({ length: n }, () => rng.int(1, 100000));
        const edges = [];
        for (let i = 2; i <= n; i++) edges.push([rng.int(1, i - 1), i]);
        const qs = Array.from({ length: q }, (_, i) => (i % 2 === 0 && i < q - 1 ? [1, rng.int(1, n), rng.int(1, 100000)] : [2, rng.int(1, n)]));
        sets.push([vals, edges, qs]);
      }
      return sets.map(([valsRaw, edges, qs]) => {
        const n = valsRaw.length;
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
        const tin = new Int32Array(n + 1), tout = new Int32Array(n + 1), par = new Int32Array(n + 1);
        const st = [1];
        let timer = 0;
        while (st.length) {
          const u = st[st.length - 1];
          if (!tin[u]) {
            tin[u] = ++timer;
            for (const v of adj[u]) if (v !== par[u]) { par[v] = u; st.push(v); }
          } else { tout[u] = timer; st.pop(); }
        }
        const val = [0n, ...valsRaw.map(BigInt)];
        const bit = Array(n + 1).fill(0n);
        const add = (i, d) => { for (; i <= n; i += i & -i) bit[i] += d; };
        const sum = (i) => { let s = 0n; for (; i > 0; i -= i & -i) s += bit[i]; return s; };
        for (let i = 1; i <= n; i++) add(tin[i], val[i]);
        const out = [];
        for (const q of qs) {
          if (q[0] === 1) { const nx = BigInt(q[2]); add(tin[q[1]], nx - val[q[1]]); val[q[1]] = nx; }
          else out.push((sum(tout[q[1]]) - sum(tin[q[1]] - 1)).toString());
        }
        return {
          input: `${n} ${qs.length}\n${valsRaw.join(' ')}\n` + edges.map((e) => e.join(' ')).join('\n') + '\n' + qs.map((q) => q.join(' ')).join('\n') + '\n',
          output: out.join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'HSG10',
    title: '[VOI / ICPC] Tìm đoạn con có trung bình cộng ≥ K (Chặt nhị phân số thực)',
    topic_slug: 'de-thi-tong-hop',
    difficulty: 5,
    week: 8,
    is_required: false,
    io_mode: 'file',
    input_file: 'TBCONG.INP',
    output_file: 'TBCONG.OUT',
    scoring_mode: 'subtask',
    subtasks: [
      { id: 1, points: 40, description: 'N ≤ 2000' },
      { id: 2, points: 60, description: 'N ≤ 10^5' },
    ],
    tags: ['VOI', 'File INP/OUT', 'Prefix Sum + Binary Search'],
    source_name: 'Đề thi chọn HSG / VNOJ AVGSEG – Đoạn con trung bình cộng ≥ K dài nhất',
    source_platform: 'VNOJ / VOI',
    source_url: 'https://oj.vnoj.org/',
    statement_md: `*(Đọc từ file \`TBCONG.INP\`, ghi ra file \`TBCONG.OUT\`)*\n\nCho dãy $n$ số nguyên $a_1, \\dots, a_n$ và số nguyên $K$. Hãy tìm **độ dài lớn nhất** của một đoạn con liên tiếp có trung bình cộng các phần tử $\\ge K$ (nếu không tồn tại đoạn con nào có trung bình cộng $\\ge K$, in ra \`0\`).`,
    input_format: 'File `TBCONG.INP`: Dòng 1 chứa $n, K$. Dòng 2 chứa $n$ số nguyên $a_1, \\dots, a_n$.',
    output_format: 'File `TBCONG.OUT`: Độ dài đoạn con dài nhất có trung bình cộng ≥ K.',
    constraints_text: 'Subtask 1 (40%): N ≤ 2000 | Subtask 2 (60%): 1 ≤ N ≤ 10^5; -10^9 ≤ a_i, K ≤ 10^9',
    samples: [{ input: '5 4\n1 5 3 6 2', output: '3', explanation: 'Đoạn [5, 3, 6] độ dài 3 có trung bình cộng 14/3 = 4.67 ≥ 4.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ freopen("TBCONG.INP","r",stdin); freopen("TBCONG.OUT","w",stdout); ios::sync_with_stdio(false); cin.tie(nullptr); int n; long long K; cin>>n>>K; vector<long long> p(n+1,0); for(int i=1;i<=n;i++){ long long x; cin>>x; p[i]=p[i-1]+(x-K); } vector<int> st; for(int i=0;i<=n;i++) if(st.empty() || p[i]<p[st.back()]) st.push_back(i); int ans=0; for(int r=n;r>=1;r--){ while(!st.empty() && p[r]>=p[st.back()]){ ans=max(ans, r-st.back()); st.pop_back(); } } cout<<ans<<"\\n"; }`,
    solution_py: `with open("TBCONG.INP", "r") as fi:\n    data = list(map(int, fi.read().split()))\nn, K = data[0], data[1]\np = [0] * (n + 1)\nfor i in range(n):\n    p[i+1] = p[i] + (data[2+i] - K)\nst = []\nfor i in range(n + 1):\n    if not st or p[i] < p[st[-1]]:\n        st.append(i)\nans = 0\nfor r in range(n, 0, -1):\n    while st and p[r] >= p[st[-1]]:\n        d = r - st.pop()\n        if d > ans: ans = d\nwith open("TBCONG.OUT", "w") as fo:\n    fo.write(str(ans) + "\\n")\n`,
    genTests() {
      const rng = makeRng(1610);
      const sets = [[4, [1, 5, 3, 6, 2], 1], [10, [1, 2, 3], 1], [5, [5, 5, 5, 5], 1]];
      for (let t = 0; t < 9; t++) {
        const st = t < 3 ? 1 : 2;
        const n = st === 1 ? rng.int(10, 500) : (t === 8 ? 30000 : rng.int(2000, 10000));
        const K = rng.int(-100, 100);
        sets.push([K, Array.from({ length: n }, () => rng.int(-200, 200)), st]);
      }
      return sets.map(([K, arr, stId]) => {
        const n = arr.length;
        const p = [0n];
        const bK = BigInt(K);
        for (const x of arr) p.push(p[p.length - 1] + BigInt(x) - bK);
        const st = [];
        for (let i = 0; i <= n; i++) if (!st.length || p[i] < p[st[st.length - 1]]) st.push(i);
        let ans = 0;
        for (let r = n; r >= 1; r--) {
          while (st.length && p[r] >= p[st[st.length - 1]]) {
            const d = r - st.pop();
            if (d > ans) ans = d;
          }
        }
        return { subtask_id: stId, input: `${n} ${K}\n${arr.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
];
