const { makeRng } = require('./rng');

// Helper: generate random connected tree on 1..n
function genRandomTree(rng, n) {
  const edges = [];
  for (let i = 2; i <= n; i++) {
    edges.push([rng.int(1, i - 1), i]);
  }
  return edges;
}

// =========================================================================
// TOPICS 12, 13, 14 (10 + 8 + 8 = 26 problems)
// =========================================================================
module.exports = [
  // ================= TOPIC 12: ĐỒ THỊ (10 BÀI) =================
  {
    code: 'GRPH01',
    title: 'Đếm số phòng trong tòa nhà (Counting Rooms)',
    topic_slug: 'do-thi',
    difficulty: 1,
    week: 6,
    is_required: true,
    tags: ['DFS/BFS trên lưới'],
    source_name: 'CSES Problem Set – Counting Rooms (1192)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1192',
    statement_md: `Bản đồ tòa nhà kích thước $n \\times m$ gồm các ô sàn \`.\` và tường \`#\`. Hai ô sàn kề cạnh (trên, dưới, trái, phải) thuộc cùng một phòng. Hãy đếm tổng số phòng của tòa nhà.`,
    input_format: 'Dòng 1: $n, m$. $n$ dòng tiếp theo mô tả lưới.',
    output_format: 'Số phòng trong tòa nhà.',
    constraints_text: '1 ≤ n, m ≤ 500',
    samples: [{ input: '5 8\n########\n#..#...#\n####.#.#\n#..#...#\n########', output: '3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<string> g(n); for(auto &s:g) cin>>s; int ans=0, dr[4]={-1,1,0,0}, dc[4]={0,0,-1,1}; for(int i=0;i<n;i++) for(int j=0;j<m;j++) if(g[i][j]=='.'){ ans++; queue<pair<int,int>> q; q.push({i,j}); g[i][j]='#'; while(!q.empty()){ auto [r,c]=q.front(); q.pop(); for(int d=0;d<4;d++){ int nr=r+dr[d], nc=c+dc[d]; if(0<=nr&&nr<n&&0<=nc&&nc<m&&g[nr][nc]=='.'){ g[nr][nc]='#'; q.push({nr,nc}); } } } } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\nfrom collections import deque\ndata = sys.stdin.read().split()\nn, m = int(data[0]), int(data[1])\ng = [list(data[2+i]) for i in range(n)]\nans = 0\nfor i in range(n):\n    for j in range(m):\n        if g[i][j] == '.':\n            ans += 1\n            g[i][j] = '#'\n            q = deque([(i, j)])\n            while q:\n                r, c = q.popleft()\n                for nr, nc in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)):\n                    if 0 <= nr < n and 0 <= nc < m and g[nr][nc] == '.':\n                        g[nr][nc] = '#'\n                        q.append((nr, nc))\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(1201);
      const grids = [['########', '#..#...#', '####.#.#', '#..#...#', '########'], ['.'], ['#']];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 180 : rng.int(5, 40), m = t === 8 ? 180 : rng.int(5, 40);
        grids.push(Array.from({ length: n }, () => rng.str(m, '.#')));
      }
      return grids.map((raw) => {
        const g = raw.map((r) => r.split(''));
        const n = g.length, m = g[0].length;
        let ans = 0;
        const dr = [-1, 1, 0, 0], dc = [0, 0, -1, 1];
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (g[i][j] === '.') {
          ans++; g[i][j] = '#';
          const q = [[i, j]];
          for (let h = 0; h < q.length; h++) {
            const [r, c] = q[h];
            for (let d = 0; d < 4; d++) {
              const nr = r + dr[d], nc = c + dc[d];
              if (nr >= 0 && nr < n && nc >= 0 && nc < m && g[nr][nc] === '.') { g[nr][nc] = '#'; q.push([nr, nc]); }
            }
          }
        }
        return { input: `${n} ${m}\n${raw.join('\n')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'GRPH02',
    title: 'Nối các thành phần liên thông (Building Roads)',
    topic_slug: 'do-thi',
    difficulty: 2,
    week: 6,
    is_required: true,
    tags: ['DFS', 'Thành phần liên thông'],
    source_name: 'CSES Problem Set – Building Roads (1666) (tính số đường cần xây)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1666',
    statement_md: `Đất nước có $n$ thành phố và $m$ con đường hai chiều. Hãy tìm **số con đường mới ít nhất** cần xây thêm để mọi cặp thành phố bất kỳ đều có thể đi lại được với nhau.`,
    input_format: 'Dòng 1: $n, m$. $m$ dòng sau mỗi dòng hai số nguyên $u, v$ ($1 \\le u, v \\le n$).',
    output_format: 'Một số nguyên là số con đường ít nhất cần xây thêm.',
    constraints_text: '1 ≤ n ≤ 10^5; 0 ≤ m ≤ 2·10^5',
    samples: [{ input: '4 2\n1 2\n3 4', output: '1', explanation: 'Có 2 thành phần {1,2} và {3,4}, cần nối 1 con đường.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<int> p(n+1); iota(p.begin(),p.end(),0); function<int(int)> f=[&](int x){ return p[x]==x?x:p[x]=f(p[x]); }; int comp=n; while(m--){ int u,v; cin>>u>>v; u=f(u); v=f(v); if(u!=v){ p[u]=v; comp--; } } cout<<comp-1<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\np = list(range(n + 1))\ndef find(x):\n    while p[x] != x:\n        p[x] = p[p[x]]\n        x = p[x]\n    return x\ncomp = n\nidx = 2\nfor _ in range(m):\n    u = find(data[idx]); v = find(data[idx+1]); idx += 2\n    if u != v:\n        p[u] = v\n        comp -= 1\nprint(comp - 1)\n`,
    genTests() {
      const rng = makeRng(1202);
      const sets = [[4, [[1, 2], [3, 4]]], [5, []], [3, [[1, 2], [2, 3], [1, 3]]]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 20000 : rng.int(10, 500);
        const m = t === 8 ? 20000 : rng.int(5, 600);
        sets.push([n, Array.from({ length: m }, () => [rng.int(1, n), rng.int(1, n)])]);
      }
      return sets.map(([n, edges]) => {
        const p = Array.from({ length: n + 1 }, (_, i) => i);
        const find = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
        let comp = n;
        for (const [u, v] of edges) { const ru = find(u), rv = find(v); if (ru !== rv) { p[ru] = rv; comp--; } }
        return { input: `${n} ${edges.length}\n` + edges.map(([u, v]) => `${u} ${v}`).join('\n') + '\n', output: `${comp - 1}\n` };
      });
    },
  },
  {
    code: 'GRPH03',
    title: 'Đường truyền tin ngắn nhất (Message Route - BFS)',
    topic_slug: 'do-thi',
    difficulty: 2,
    week: 6,
    is_required: true,
    tags: ['BFS ngắn nhất'],
    source_name: 'CSES Problem Set – Message Route (1667) (độ dài đường đi)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1667',
    statement_md: `Mạng máy tính gồm $n$ máy và $m$ kết nối hai chiều. Tìm **số lượng máy tính ít nhất** trên đường truyền từ máy $1$ tới máy $n$ (tính cả hai đầu mút). Nếu không thể truyền tin tới máy $n$, in ra \`IMPOSSIBLE\`.`,
    input_format: 'Dòng 1: $n, m$. $m$ dòng sau mỗi dòng chứa hai số nguyên $u, v$.',
    output_format: 'Số lượng máy tính trên đường đi ngắn nhất hoặc `IMPOSSIBLE`.',
    constraints_text: '2 ≤ n ≤ 10^5; 0 ≤ m ≤ 2·10^5',
    samples: [{ input: '5 5\n1 2\n1 3\n1 4\n2 3\n5 4', output: '3', explanation: 'Đường truyền 1 → 4 → 5 qua 3 máy.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<vector<int>> adj(n+1); while(m--){ int u,v; cin>>u>>v; adj[u].push_back(v); adj[v].push_back(u); } vector<int> d(n+1,-1); queue<int> q; d[1]=1; q.push(1); while(!q.empty()){ int u=q.front(); q.pop(); for(int v:adj[u]) if(d[v]==-1){ d[v]=d[u]+1; q.push(v); } } if(d[n]==-1) cout<<"IMPOSSIBLE\\n"; else cout<<d[n]<<"\\n"; }`,
    solution_py: `import sys\nfrom collections import deque\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\nadj = [[] for _ in range(n + 1)]\nidx = 2\nfor _ in range(m):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v); adj[v].append(u)\nd = [-1] * (n + 1)\nd[1] = 1\nq = deque([1])\nwhile q:\n    u = q.popleft()\n    for v in adj[u]:\n        if d[v] == -1:\n            d[v] = d[u] + 1\n            q.append(v)\nprint("IMPOSSIBLE" if d[n] == -1 else d[n])\n`,
    genTests() {
      const rng = makeRng(1203);
      const sets = [[5, [[1, 2], [1, 3], [1, 4], [2, 3], [5, 4]]], [4, [[1, 2], [2, 3]]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 20000 : rng.int(10, 500);
        const m = t === 9 ? 35000 : rng.int(10, 900);
        sets.push([n, Array.from({ length: m }, () => [rng.int(1, n), rng.int(1, n)])]);
      }
      return sets.map(([n, edges]) => {
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
        const d = new Int32Array(n + 1).fill(-1);
        d[1] = 1;
        const q = [1];
        for (let h = 0; h < q.length; h++) {
          const u = q[h];
          for (const v of adj[u]) if (d[v] === -1) { d[v] = d[u] + 1; q.push(v); }
        }
        return { input: `${n} ${edges.length}\n` + edges.map(([u, v]) => `${u} ${v}`).join('\n') + '\n', output: d[n] === -1 ? 'IMPOSSIBLE\n' : `${d[n]}\n` };
      });
    },
  },
  {
    code: 'GRPH04',
    title: 'Đường thoát mê cung ngắn nhất (Labyrinth)',
    topic_slug: 'do-thi',
    difficulty: 3,
    week: 6,
    is_required: true,
    tags: ['BFS trên lưới'],
    source_name: 'CSES Problem Set – Labyrinth (1193) (độ dài đường đi)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1193',
    statement_md: `Cho bản đồ mê cung $n \\times m$ gồm tường \`#\`, đường đi \`.\`, điểm xuất phát \`A\` và đích \`B\`. Mỗi bước di chuyển sang ô kề cạnh không phải tường. Hãy kiểm tra có đi được từ \`A\` đến \`B\` hay không và tìm **số bước ít nhất**.`,
    input_format: 'Dòng 1: $n, m$. $n$ dòng sau mô tả bản đồ có đúng 1 chữ `A` và 1 chữ `B`.',
    output_format: 'Nếu đi được in dòng 1 là `YES`, dòng 2 là số bước ít nhất; ngược lại in `NO`.',
    constraints_text: '1 ≤ n, m ≤ 500',
    samples: [{ input: '5 8\n########\n#.A#...#\n#.##.#B#\n#......#\n########', output: 'YES\n9' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<string> g(n); pair<int,int> S,T; for(int i=0;i<n;i++){ cin>>g[i]; for(int j=0;j<m;j++){ if(g[i][j]=='A') S={i,j}; if(g[i][j]=='B') T={i,j}; } } vector<vector<int>> d(n, vector<int>(m,-1)); queue<pair<int,int>> q; d[S.first][S.second]=0; q.push(S); int dr[4]={-1,1,0,0}, dc[4]={0,0,-1,1}; while(!q.empty()){ auto [r,c]=q.front(); q.pop(); for(int k=0;k<4;k++){ int nr=r+dr[k], nc=c+dc[k]; if(0<=nr&&nr<n&&0<=nc&&nc<m&&g[nr][nc]!='#'&&d[nr][nc]==-1){ d[nr][nc]=d[r][c]+1; q.push({nr,nc}); } } } if(d[T.first][T.second]==-1) cout<<"NO\\n"; else cout<<"YES\\n"<<d[T.first][T.second]<<"\\n"; }`,
    solution_py: `import sys\nfrom collections import deque\ndata = sys.stdin.read().split()\nn, m = int(data[0]), int(data[1])\ng = [list(data[2+i]) for i in range(n)]\nsr = sc = tr = tc = 0\nfor i in range(n):\n    for j in range(m):\n        if g[i][j] == 'A': sr, sc = i, j\n        elif g[i][j] == 'B': tr, tc = i, j\nd = [[-1]*m for _ in range(n)]\nd[sr][sc] = 0\nq = deque([(sr, sc)])\nwhile q:\n    r, c = q.popleft()\n    if r == tr and c == tc:\n        break\n    for nr, nc in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)):\n        if 0 <= nr < n and 0 <= nc < m and g[nr][nc] != '#' and d[nr][nc] == -1:\n            d[nr][nc] = d[r][c] + 1\n            q.append((nr, nc))\nif d[tr][tc] == -1:\n    print("NO")\nelse:\n    print("YES")\n    print(d[tr][tc])\n`,
    genTests() {
      const rng = makeRng(1204);
      const grids = [['########', '#.A#...#', '#.##.#B#', '#......#', '########'], ['A#B']];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 150 : rng.int(5, 35), m = t === 9 ? 150 : rng.int(5, 35);
        const g = Array.from({ length: n }, () => Array.from({ length: m }, () => (rng.next() < 0.28 ? '#' : '.')));
        g[0][0] = 'A'; g[n - 1][m - 1] = 'B';
        grids.push(g.map((r) => r.join('')));
      }
      return grids.map((raw) => {
        const n = raw.length, m = raw[0].length;
        let sr = 0, sc = 0, tr = 0, tc = 0;
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
          if (raw[i][j] === 'A') { sr = i; sc = j; }
          if (raw[i][j] === 'B') { tr = i; tc = j; }
        }
        const d = Array.from({ length: n }, () => new Int32Array(m).fill(-1));
        d[sr][sc] = 0;
        const q = [[sr, sc]];
        const dr = [-1, 1, 0, 0], dc = [0, 0, -1, 1];
        for (let h = 0; h < q.length; h++) {
          const [r, c] = q[h];
          for (let k = 0; k < 4; k++) {
            const nr = r + dr[k], nc = c + dc[k];
            if (nr >= 0 && nr < n && nc >= 0 && nc < m && raw[nr][nc] !== '#' && d[nr][nc] === -1) {
              d[nr][nc] = d[r][c] + 1;
              q.push([nr, nc]);
            }
          }
        }
        return {
          input: `${n} ${m}\n${raw.join('\n')}\n`,
          output: d[tr][tc] === -1 ? 'NO\n' : `YES\n${d[tr][tc]}\n`,
        };
      });
    },
  },
  {
    code: 'GRPH05',
    title: 'Chia hai đội bóng không xung đột (Đồ thị hai phía - Building Teams)',
    topic_slug: 'do-thi',
    difficulty: 3,
    week: 6,
    is_required: true,
    tags: ['Đồ thị 2 phía (Bipartite)'],
    source_name: 'CSES Problem Set – Building Teams (1668)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1668',
    statement_md: `Có $n$ học sinh và $m$ cặp bạn thân. Hãy kiểm tra xem có thể chia $n$ học sinh thành **2 đội** sao cho không có hai bạn thân nào nằm cùng một đội hay không.`,
    input_format: 'Dòng 1: $n, m$. $m$ dòng sau mỗi dòng chứa hai số nguyên $u, v$.',
    output_format: 'In `YES` nếu chia được thành đồ thị 2 phía, ngược lại in `NO`.',
    constraints_text: '1 ≤ n ≤ 10^5; 0 ≤ m ≤ 2·10^5',
    samples: [
      { input: '5 3\n1 2\n1 3\n4 5', output: 'YES' },
      { input: '3 3\n1 2\n2 3\n1 3', output: 'NO', explanation: 'Chu trình lẻ 3 đỉnh không thể tô 2 màu.' },
    ],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<vector<int>> adj(n+1); while(m--){ int u,v; cin>>u>>v; adj[u].push_back(v); adj[v].push_back(u); } vector<int> col(n+1,0); for(int i=1;i<=n;i++) if(!col[i]){ queue<int> q; col[i]=1; q.push(i); while(!q.empty()){ int u=q.front(); q.pop(); for(int v:adj[u]){ if(!col[v]){ col[v]=3-col[u]; q.push(v); } else if(col[v]==col[u]){ cout<<"NO\\n"; return 0; } } } } cout<<"YES\\n"; }`,
    solution_py: `import sys\nfrom collections import deque\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\nadj = [[] for _ in range(n + 1)]\nidx = 2\nfor _ in range(m):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v); adj[v].append(u)\ncol = [0] * (n + 1)\nfor i in range(1, n + 1):\n    if col[i] == 0:\n        col[i] = 1\n        q = deque([i])\n        while q:\n            u = q.popleft()\n            for v in adj[u]:\n                if col[v] == 0:\n                    col[v] = 3 - col[u]\n                    q.append(v)\n                elif col[v] == col[u]:\n                    print("NO")\n                    sys.exit(0)\nprint("YES")\n`,
    genTests() {
      const rng = makeRng(1205);
      const sets = [[5, [[1, 2], [1, 3], [4, 5]]], [3, [[1, 2], [2, 3], [1, 3]]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 20000 : rng.int(10, 400);
        const side = Array.from({ length: n + 1 }, () => rng.int(0, 1));
        const edges = [];
        const m = t === 9 ? 25000 : rng.int(10, 600);
        for (let i = 0; i < m; i++) {
          const u = rng.int(1, n), v = rng.int(1, n);
          if (u !== v && (t % 2 === 0 ? side[u] !== side[v] : true)) edges.push([u, v]);
        }
        sets.push([n, edges]);
      }
      return sets.map(([n, edges]) => {
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
        const col = new Int8Array(n + 1);
        let ok = true;
        for (let i = 1; i <= n && ok; i++) if (!col[i]) {
          col[i] = 1;
          const q = [i];
          for (let h = 0; h < q.length && ok; h++) {
            const u = q[h];
            for (const v of adj[u]) {
              if (!col[v]) { col[v] = 3 - col[u]; q.push(v); }
              else if (col[v] === col[u]) ok = false;
            }
          }
        }
        return { input: `${n} ${edges.length}\n` + edges.map(([u, v]) => `${u} ${v}`).join('\n') + '\n', output: ok ? 'YES\n' : 'NO\n' };
      });
    },
  },
  {
    code: 'GRPH06',
    title: 'Sắp xếp Tô-pô thứ tự môn học (Course Schedule)',
    topic_slug: 'do-thi',
    difficulty: 3,
    week: 6,
    is_required: true,
    tags: ['Topological Sort', 'Kahn BFS'],
    source_name: 'CSES Problem Set – Course Schedule (1679) (thứ tự từ điển nhỏ nhất)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1679',
    statement_md: `Chương trình đào tạo gồm $n$ môn học và $m$ điều kiện tiên quyết $u \\to v$ (phải học xong môn $u$ trước môn $v$). Hãy tìm **thứ tự học có thứ tự từ điển nhỏ nhất** hoàn thành đủ $n$ môn, hoặc in \`IMPOSSIBLE\` nếu có chu trình.`,
    input_format: 'Dòng 1: $n, m$. $m$ dòng sau mỗi dòng chứa hai số nguyên $u, v$.',
    output_format: 'Một dòng chứa hoán vị $n$ môn theo thứ tự từ điển nhỏ nhất, hoặc `IMPOSSIBLE`.',
    constraints_text: '1 ≤ n ≤ 10^5; 0 ≤ m ≤ 2·10^5',
    samples: [{ input: '5 3\n1 2\n3 1\n4 5', output: '3 1 2 4 5' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<vector<int>> adj(n+1); vector<int> deg(n+1,0); while(m--){ int u,v; cin>>u>>v; adj[u].push_back(v); deg[v]++; } priority_queue<int,vector<int>,greater<>> pq; for(int i=1;i<=n;i++) if(!deg[i]) pq.push(i); vector<int> res; while(!pq.empty()){ int u=pq.top(); pq.pop(); res.push_back(u); for(int v:adj[u]) if(--deg[v]==0) pq.push(v); } if((int)res.size()<n) cout<<"IMPOSSIBLE\\n"; else { for(int i=0;i<n;i++) cout<<(i?" ":"")<<res[i]; cout<<"\\n"; } }`,
    solution_py: `import sys, heapq\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\nadj = [[] for _ in range(n + 1)]\ndeg = [0] * (n + 1)\nidx = 2\nfor _ in range(m):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v)\n    deg[v] += 1\npq = [i for i in range(1, n + 1) if deg[i] == 0]\nheapq.heapify(pq)\nres = []\nwhile pq:\n    u = heapq.heappop(pq)\n    res.append(u)\n    for v in adj[u]:\n        deg[v] -= 1\n        if deg[v] == 0:\n            heapq.heappush(pq, v)\nprint("IMPOSSIBLE" if len(res) < n else " ".join(map(str, res)))\n`,
    genTests() {
      const rng = makeRng(1206);
      const sets = [[5, [[1, 2], [3, 1], [4, 5]]], [3, [[1, 2], [2, 3], [3, 1]]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 15000 : rng.int(10, 300);
        const perm = rng.shuffle(Array.from({ length: n }, (_, i) => i + 1));
        const edges = [];
        const m = t === 9 ? 20000 : rng.int(10, 500);
        for (let i = 0; i < m; i++) {
          const a = rng.int(0, n - 2), b = rng.int(a + 1, n - 1);
          edges.push([perm[a], perm[b]]);
        }
        if (t === 5) edges.push([perm[n - 1], perm[0]]);
        sets.push([n, edges]);
      }
      return sets.map(([n, edges]) => {
        const adj = Array.from({ length: n + 1 }, () => []);
        const deg = new Int32Array(n + 1);
        for (const [u, v] of edges) { adj[u].push(v); deg[v]++; }
        // Simple binary min-heap
        const heap = [];
        const push = (x) => {
          heap.push(x);
          let i = heap.length - 1;
          while (i > 0) { const p = (i - 1) >> 1; if (heap[p] <= heap[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
        };
        const pop = () => {
          const top = heap[0], last = heap.pop();
          if (heap.length) {
            heap[0] = last;
            let i = 0;
            while (true) {
              let l = 2 * i + 1, r = 2 * i + 2, s = i;
              if (l < heap.length && heap[l] < heap[s]) s = l;
              if (r < heap.length && heap[r] < heap[s]) s = r;
              if (s === i) break;
              [heap[i], heap[s]] = [heap[s], heap[i]];
              i = s;
            }
          }
          return top;
        };
        for (let i = 1; i <= n; i++) if (!deg[i]) push(i);
        const res = [];
        while (heap.length) {
          const u = pop();
          res.push(u);
          for (const v of adj[u]) if (--deg[v] === 0) push(v);
        }
        return { input: `${n} ${edges.length}\n` + edges.map(([u, v]) => `${u} ${v}`).join('\n') + '\n', output: res.length < n ? 'IMPOSSIBLE\n' : res.join(' ') + '\n' };
      });
    },
  },
  {
    code: 'GRPH07',
    title: 'Đường đi ngắn nhất một nguồn (Shortest Routes I - Dijkstra)',
    topic_slug: 'do-thi',
    difficulty: 3,
    week: 6,
    is_required: true,
    tags: ['Dijkstra'],
    source_name: 'CSES Problem Set – Shortest Routes I (1671)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1671',
    statement_md: `Có $n$ thành phố và $m$ chuyến bay một chiều từ $a$ đến $b$ với chi phí $c > 0$. Hãy tìm chi phí đường đi ngắn nhất từ thành phố $1$ tới tất cả các thành phố $1, 2, \\dots, n$ (dữ liệu đảm bảo từ $1$ đi tới được mọi thành phố).`,
    input_format: 'Dòng 1: $n, m$. $m$ dòng sau mỗi dòng chứa ba số nguyên dương $a, b, c$.',
    output_format: 'Một dòng gồm $n$ số nguyên là khoảng cách ngắn nhất từ $1$ đến $1 \\dots n$.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ m ≤ 2·10^5; 1 ≤ c ≤ 10^9',
    samples: [{ input: '3 4\n1 2 6\n1 3 2\n3 2 3\n1 3 4', output: '0 5 2' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<vector<pair<int,long long>>> adj(n+1); while(m--){ int u,v; long long w; cin>>u>>v>>w; adj[u].push_back({v,w}); } vector<long long> d(n+1, 4e18); priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq; d[1]=0; pq.push({0,1}); while(!pq.empty()){ auto [du,u]=pq.top(); pq.pop(); if(du>d[u]) continue; for(auto [v,w]:adj[u]) if(du+w<d[v]){ d[v]=du+w; pq.push({d[v],v}); } } for(int i=1;i<=n;i++) cout<<(i>1?" ":"")<<d[i]; cout<<"\\n"; }`,
    solution_py: `import sys, heapq\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\nadj = [[] for _ in range(n + 1)]\nidx = 2\nfor _ in range(m):\n    u = data[idx]; v = data[idx+1]; w = data[idx+2]; idx += 3\n    adj[u].append((v, w))\nd = [10**19] * (n + 1)\nd[1] = 0\npq = [(0, 1)]\nwhile pq:\n    du, u = heapq.heappop(pq)\n    if du > d[u]:\n        continue\n    for v, w in adj[u]:\n        nd = du + w\n        if nd < d[v]:\n            d[v] = nd\n            heapq.heappush(pq, (nd, v))\nprint(" ".join(str(d[i]) for i in range(1, n + 1)))\n`,
    genTests() {
      const rng = makeRng(1207);
      const sets = [[3, [[1, 2, 6], [1, 3, 2], [3, 2, 3], [1, 3, 4]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 12000 : rng.int(5, 300);
        const edges = [];
        for (let i = 2; i <= n; i++) edges.push([rng.int(1, i - 1), i, rng.int(1, 1000000)]);
        const extra = t === 10 ? 18000 : rng.int(5, 500);
        for (let i = 0; i < extra; i++) edges.push([rng.int(1, n), rng.int(1, n), rng.int(1, 1000000)]);
        sets.push([n, edges]);
      }
      return sets.map(([n, edges]) => {
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v, w] of edges) adj[u].push([v, BigInt(w)]);
        const d = Array(n + 1).fill(10n ** 20n);
        d[1] = 0n;
        const heap = [[0n, 1]];
        const push = (item) => {
          heap.push(item);
          let i = heap.length - 1;
          while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
        };
        const pop = () => {
          const top = heap[0], last = heap.pop();
          if (heap.length) {
            heap[0] = last;
            let i = 0;
            while (true) {
              let l = 2 * i + 1, r = 2 * i + 2, s = i;
              if (l < heap.length && heap[l][0] < heap[s][0]) s = l;
              if (r < heap.length && heap[r][0] < heap[s][0]) s = r;
              if (s === i) break;
              [heap[i], heap[s]] = [heap[s], heap[i]];
              i = s;
            }
          }
          return top;
        };
        while (heap.length) {
          const [du, u] = pop();
          if (du > d[u]) continue;
          for (const [v, w] of adj[u]) if (du + w < d[v]) { d[v] = du + w; push([d[v], v]); }
        }
        return {
          input: `${n} ${edges.length}\n` + edges.map(([u, v, w]) => `${u} ${v} ${w}`).join('\n') + '\n',
          output: d.slice(1).map(String).join(' ') + '\n',
        };
      });
    },
  },
  {
    code: 'GRPH08',
    title: 'Đường đi ngắn nhất mọi cặp đỉnh (Shortest Routes II - Floyd)',
    topic_slug: 'do-thi',
    difficulty: 4,
    week: 6,
    is_required: true,
    tags: ['Floyd-Warshall'],
    source_name: 'CSES Problem Set – Shortest Routes II (1672)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1672',
    statement_md: `Cho đồ thị vô hướng $n$ đỉnh, $m$ cạnh có trọng số dương và $q$ truy vấn $(a, b)$. Hãy tìm độ dài đường đi ngắn nhất giữa $a$ và $b$ cho từng truy vấn (in \`-1\` nếu không đi tới nhau được).`,
    input_format: 'Dòng 1: $n, m, q$. $m$ dòng sau chứa $u, v, c$. $q$ dòng cuối chứa $a, b$.',
    output_format: 'Gồm $q$ dòng là khoảng cách ngắn nhất giữa $a$ và $b$ (hoặc `-1`).',
    constraints_text: '1 ≤ n ≤ 250; 1 ≤ m ≤ n^2; 1 ≤ q ≤ 5·10^4; 1 ≤ c ≤ 10^9',
    samples: [{ input: '4 3 5\n1 2 5\n1 3 9\n2 3 3\n1 2\n2 1\n1 3\n1 4\n3 2', output: '5\n5\n8\n-1\n3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m,q; cin>>n>>m>>q; const long long INF=4e18; vector<vector<long long>> d(n+1, vector<long long>(n+1, INF)); for(int i=1;i<=n;i++) d[i][i]=0; while(m--){ int u,v; long long w; cin>>u>>v>>w; d[u][v]=min(d[u][v],w); d[v][u]=min(d[v][u],w); } for(int k=1;k<=n;k++) for(int i=1;i<=n;i++) for(int j=1;j<=n;j++) if(d[i][k]<INF && d[k][j]<INF) d[i][j]=min(d[i][j], d[i][k]+d[k][j]); while(q--){ int a,b; cin>>a>>b; cout<<(d[a][b]>=INF?-1:d[a][b])<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m, q = data[0], data[1], data[2]\nINF = 10**18\nd = [[INF]*(n+1) for _ in range(n+1)]\nfor i in range(1, n+1): d[i][i] = 0\nidx = 3\nfor _ in range(m):\n    u = data[idx]; v = data[idx+1]; w = data[idx+2]; idx += 3\n    if w < d[u][v]:\n        d[u][v] = d[v][u] = w\nfor k in range(1, n+1):\n    dk = d[k]\n    for i in range(1, n+1):\n        dik = d[i][k]\n        if dik == INF: continue\n        di = d[i]\n        for j in range(1, n+1):\n            nd = dik + dk[j]\n            if nd < di[j]: di[j] = nd\nout = []\nfor _ in range(q):\n    a = data[idx]; b = data[idx+1]; idx += 2\n    out.append("-1" if d[a][b] >= INF else str(d[a][b]))\nprint("\\n".join(out))\n`,
    time_limit_ms: 2500,
    genTests() {
      const rng = makeRng(1208);
      const sets = [[4, [[1, 2, 5], [1, 3, 9], [2, 3, 3]], [[1, 2], [2, 1], [1, 3], [1, 4], [3, 2]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 150 : rng.int(5, 45);
        const m = rng.int(n, n * 3);
        const q = t === 10 ? 10000 : rng.int(10, 200);
        const edges = Array.from({ length: m }, () => [rng.int(1, n), rng.int(1, n), rng.int(1, 1000000)]);
        const qs = Array.from({ length: q }, () => [rng.int(1, n), rng.int(1, n)]);
        sets.push([n, edges, qs]);
      }
      return sets.map(([n, edges, qs]) => {
        const INF = 1e17;
        const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (__, j) => (i === j ? 0 : INF)));
        for (const [u, v, w] of edges) if (u !== v && w < d[u][v]) d[u][v] = d[v][u] = w;
        for (let k = 1; k <= n; k++)
          for (let i = 1; i <= n; i++)
            for (let j = 1; j <= n; j++)
              if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
        return {
          input: `${n} ${edges.length} ${qs.length}\n` + edges.map((e) => e.join(' ')).join('\n') + '\n' + qs.map((q) => q.join(' ')).join('\n') + '\n',
          output: qs.map(([a, b]) => (d[a][b] >= INF / 2 ? '-1' : String(d[a][b]))).join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'GRPH09',
    title: 'Sửa đường tối thiểu (Cây khung nhỏ nhất Kruskal - Road Reparation)',
    topic_slug: 'do-thi',
    difficulty: 4,
    week: 6,
    is_required: true,
    tags: ['Kruskal', 'MST', 'DSU'],
    source_name: 'CSES Problem Set – Road Reparation (1675)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1675',
    statement_md: `Có $n$ thành phố và $m$ con đường hai chiều bị hỏng; con đường thứ $i$ nối $a_i, b_i$ cần chi phí sửa chữa $c_i$. Hãy tìm **tổng chi phí nhỏ nhất** để sửa một số con đường sao cho toàn bộ $n$ thành phố liên thông, hoặc in \`IMPOSSIBLE\`.`,
    input_format: 'Dòng 1: $n, m$. $m$ dòng sau mỗi dòng chứa ba số nguyên dương $a_i, b_i, c_i$.',
    output_format: 'Tổng chi phí cây khung nhỏ nhất hoặc `IMPOSSIBLE`.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ m ≤ 2·10^5; 1 ≤ c_i ≤ 10^9',
    samples: [{ input: '5 6\n1 2 3\n2 3 5\n2 4 2\n3 4 8\n5 1 7\n5 4 4', output: '14' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<tuple<long long,int,int>> ed(m); for(auto &[w,u,v]:ed) cin>>u>>v>>w; sort(ed.begin(),ed.end()); vector<int> p(n+1); iota(p.begin(),p.end(),0); function<int(int)> f=[&](int x){ return p[x]==x?x:p[x]=f(p[x]); }; long long cost=0; int comp=n; for(auto [w,u,v]:ed){ u=f(u); v=f(v); if(u!=v){ p[u]=v; cost+=w; comp--; } } if(comp>1) cout<<"IMPOSSIBLE\\n"; else cout<<cost<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\ned = [(data[3*i+4], data[3*i+2], data[3*i+3]) for i in range(m)]\ned.sort()\np = list(range(n + 1))\ndef find(x):\n    while p[x] != x:\n        p[x] = p[p[x]]\n        x = p[x]\n    return x\ncost = 0\ncomp = n\nfor w, u, v in ed:\n    ru, rv = find(u), find(v)\n    if ru != rv:\n        p[ru] = rv\n        cost += w\n        comp -= 1\nprint("IMPOSSIBLE" if comp > 1 else cost)\n`,
    genTests() {
      const rng = makeRng(1209);
      const sets = [[5, [[1, 2, 3], [2, 3, 5], [2, 4, 2], [3, 4, 8], [5, 1, 7], [5, 4, 4]]], [4, [[1, 2, 5], [3, 4, 6]]]];
      for (let t = 0; t < 10; t++) {
        const n = t === 9 ? 15000 : rng.int(10, 400);
        const edges = [];
        if (t !== 4) for (let i = 2; i <= n; i++) edges.push([rng.int(1, i - 1), i, rng.int(1, 1000000)]);
        const extra = t === 9 ? 25000 : rng.int(10, 600);
        for (let i = 0; i < extra; i++) edges.push([rng.int(1, n), rng.int(1, n), rng.int(1, 1000000)]);
        sets.push([n, edges]);
      }
      return sets.map(([n, edges]) => {
        const sorted = [...edges].sort((a, b) => a[2] - b[2]);
        const p = Array.from({ length: n + 1 }, (_, i) => i);
        const find = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
        let cost = 0n, comp = n;
        for (const [u, v, w] of sorted) {
          const ru = find(u), rv = find(v);
          if (ru !== rv) { p[ru] = rv; cost += BigInt(w); comp--; }
        }
        return { input: `${n} ${edges.length}\n` + edges.map((e) => e.join(' ')).join('\n') + '\n', output: comp > 1 ? 'IMPOSSIBLE\n' : `${cost}\n` };
      });
    },
  },
  {
    code: 'GRPH10',
    title: 'Xây đường động & Thành phần lớn nhất (DSU - Road Construction)',
    topic_slug: 'do-thi',
    difficulty: 5,
    week: 6,
    is_required: false,
    tags: ['Disjoint Set Union (DSU)'],
    source_name: 'CSES Problem Set – Road Construction (1676)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1676',
    statement_md: `Ban đầu có $n$ thành phố chưa có con đường nào. Lần lượt $m$ con đường được xây dựng. Sau mỗi con đường mới được thêm vào, hãy in ra **số thành phần liên thông hiện tại** và **kích thước thành phần liên thông lớn nhất**.`,
    input_format: 'Dòng 1: $n, m$. $m$ dòng sau mỗi dòng chứa hai số nguyên $a, b$.',
    output_format: 'Gồm $m$ dòng, mỗi dòng in hai số nguyên: số thành phần liên thông và kích thước lớn nhất.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ m ≤ 2·10^5',
    samples: [{ input: '5 3\n1 2\n1 3\n4 5', output: '4 2\n3 3\n2 3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<int> p(n+1), sz(n+1,1); iota(p.begin(),p.end(),0); function<int(int)> f=[&](int x){ return p[x]==x?x:p[x]=f(p[x]); }; int comp=n, mx=1; while(m--){ int u,v; cin>>u>>v; u=f(u); v=f(v); if(u!=v){ if(sz[u]<sz[v]) swap(u,v); p[v]=u; sz[u]+=sz[v]; mx=max(mx,sz[u]); comp--; } cout<<comp<<" "<<mx<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\np = list(range(n + 1))\nsz = [1] * (n + 1)\ndef find(x):\n    while p[x] != x:\n        p[x] = p[p[x]]\n        x = p[x]\n    return x\ncomp, mx = n, 1\nout = []\nidx = 2\nfor _ in range(m):\n    u = find(data[idx]); v = find(data[idx+1]); idx += 2\n    if u != v:\n        if sz[u] < sz[v]: u, v = v, u\n        p[v] = u\n        sz[u] += sz[v]\n        if sz[u] > mx: mx = sz[u]\n        comp -= 1\n    out.append(f"{comp} {mx}")\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1210);
      const sets = [[5, [[1, 2], [1, 3], [4, 5]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 20000 : rng.int(5, 400);
        const m = t === 10 ? 25000 : rng.int(5, 600);
        sets.push([n, Array.from({ length: m }, () => [rng.int(1, n), rng.int(1, n)])]);
      }
      return sets.map(([n, edges]) => {
        const p = Array.from({ length: n + 1 }, (_, i) => i), sz = new Int32Array(n + 1).fill(1);
        const find = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
        let comp = n, mx = 1;
        const out = edges.map(([a, b]) => {
          let u = find(a), v = find(b);
          if (u !== v) {
            if (sz[u] < sz[v]) [u, v] = [v, u];
            p[v] = u; sz[u] += sz[v];
            if (sz[u] > mx) mx = sz[u];
            comp--;
          }
          return `${comp} ${mx}`;
        });
        return { input: `${n} ${edges.length}\n` + edges.map((e) => e.join(' ')).join('\n') + '\n', output: out.join('\n') + '\n' };
      });
    },
  },

  // ================= TOPIC 13: CÂY (TREE, LCA, DP TRÊN CÂY) =================
  {
    code: 'TR01',
    title: 'Đếm số cấp dưới trực tiếp & gián tiếp (Subordinates)',
    topic_slug: 'cay-lca-dp',
    difficulty: 1,
    week: 7,
    is_required: true,
    tags: ['Duyệt cây DFS'],
    source_name: 'CSES Problem Set – Subordinates (1674)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1674',
    statement_md: `Công ty có $n$ nhân viên đánh số $1 \\dots n$, nhân viên $1$ là Tổng giám đốc. Với mỗi nhân viên $2 \\dots n$, biết sếp trực tiếp của họ. Hãy đếm tổng số cấp dưới (trong cây con) của từng nhân viên $1 \\dots n$.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n - 1$ số nguyên là sếp trực tiếp của nhân viên $2, 3, \\dots, n$.',
    output_format: 'Một dòng gồm $n$ số nguyên là số cấp dưới của nhân viên $1 \\dots n$.',
    constraints_text: '1 ≤ n ≤ 2·10^5',
    samples: [{ input: '5\n1 1 2 3', output: '4 1 1 0 0' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<vector<int>> ch(n+1); for(int i=2;i<=n;i++){ int p; cin>>p; ch[p].push_back(i); } vector<int> ord={1}, sz(n+1,0); for(size_t i=0;i<ord.size();i++) for(int v:ch[ord[i]]) ord.push_back(v); for(int i=n-1;i>=0;i--){ int u=ord[i]; for(int v:ch[u]) sz[u]+=sz[v]+1; } for(int i=1;i<=n;i++) cout<<(i>1?" ":"")<<sz[i]; cout<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\np = [0, 0] + data[1:]\ndeg = [0] * (n + 1)\nfor i in range(2, n + 1):\n    deg[p[i]] += 1\nq = [i for i in range(1, n + 1) if deg[i] == 0]\nsz = [0] * (n + 1)\nfor u in q:\n    pu = p[u]\n    if pu:\n        sz[pu] += sz[u] + 1\n        deg[pu] -= 1\n        if deg[pu] == 0:\n            q.append(pu)\nprint(" ".join(str(sz[i]) for i in range(1, n + 1)))\n`,
    genTests() {
      const rng = makeRng(1301);
      const sets = [[1, 1, 2, 3], [], [1, 2, 3, 4]];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 30000 : rng.int(5, 600);
        sets.push(Array.from({ length: n - 1 }, (_, i) => rng.int(1, i + 1)));
      }
      return sets.map((pars) => {
        const n = pars.length + 1;
        const sz = new Int32Array(n + 1);
        for (let i = n; i >= 2; i--) sz[pars[i - 2]] += sz[i] + 1;
        return { input: `${n}\n${pars.join(' ')}\n`, output: Array.from({ length: n }, (_, i) => sz[i + 1]).join(' ') + '\n' };
      });
    },
  },
  {
    code: 'TR02',
    title: 'Đường kính của Cây (Tree Diameter)',
    topic_slug: 'cay-lca-dp',
    difficulty: 2,
    week: 7,
    is_required: true,
    tags: ['Cây', '2 lần BFS'],
    source_name: 'CSES Problem Set – Tree Diameter (1131)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1131',
    statement_md: `Cho một cây gồm $n$ đỉnh và $n - 1$ cạnh không trọng số. **Đường kính của cây** là khoảng cách lớn nhất giữa hai đỉnh bất kỳ. Hãy tìm đường kính của cây.`,
    input_format: 'Dòng 1: $n$. $n - 1$ dòng sau mỗi dòng chứa hai đỉnh $u, v$.',
    output_format: 'Đường kính của cây.',
    constraints_text: '1 ≤ n ≤ 2·10^5',
    samples: [{ input: '5\n1 2\n1 3\n3 4\n3 5', output: '3', explanation: 'Đường đi dài nhất 2 → 1 → 3 → 4 có độ dài 3.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<vector<int>> adj(n+1); for(int i=0;i<n-1;i++){ int u,v; cin>>u>>v; adj[u].push_back(v); adj[v].push_back(u); } auto bfs=[&](int s){ vector<int> d(n+1,-1); queue<int> q; d[s]=0; q.push(s); int far=s; while(!q.empty()){ int u=q.front(); q.pop(); far=u; for(int v:adj[u]) if(d[v]==-1){ d[v]=d[u]+1; q.push(v); } } return pair<int,int>{far, d[far]}; }; auto [a,_]=bfs(1); cout<<bfs(a).second<<"\\n"; }`,
    solution_py: `import sys\nfrom collections import deque\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nadj = [[] for _ in range(n + 1)]\nidx = 1\nfor _ in range(n - 1):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v); adj[v].append(u)\ndef bfs(s):\n    d = [-1] * (n + 1)\n    d[s] = 0\n    q = deque([s])\n    far = s\n    while q:\n        u = q.popleft()\n        far = u\n        for v in adj[u]:\n            if d[v] == -1:\n                d[v] = d[u] + 1\n                q.append(v)\n    return far, d[far]\na, _ = bfs(1)\n_, dia = bfs(a)\nprint(dia)\n`,
    genTests() {
      const rng = makeRng(1302);
      const sets = [[[1, 2], [1, 3], [3, 4], [3, 5]], []];
      for (let t = 0; t < 10; t++) sets.push(genRandomTree(rng, t === 9 ? 25000 : rng.int(5, 600)));
      return sets.map((edges) => {
        const n = edges.length + 1;
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
        const bfs = (s) => {
          const d = new Int32Array(n + 1).fill(-1);
          d[s] = 0;
          const q = [s];
          let far = s;
          for (let h = 0; h < q.length; h++) {
            const u = q[h]; far = u;
            for (const v of adj[u]) if (d[v] === -1) { d[v] = d[u] + 1; q.push(v); }
          }
          return [far, d[far]];
        };
        const [a] = bfs(1);
        const [, dia] = bfs(a);
        return { input: `${n}\n` + edges.map(([u, v]) => `${u} ${v}`).join('\n') + '\n', output: `${dia}\n` };
      });
    },
  },
  {
    code: 'TR03',
    title: 'Cặp ghép cực đại trên Cây (DP trên cây - Tree Matching)',
    topic_slug: 'cay-lca-dp',
    difficulty: 3,
    week: 7,
    is_required: true,
    tags: ['DP trên cây'],
    source_name: 'CSES Problem Set – Tree Matching (1130)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1130',
    statement_md: `Cho cây gồm $n$ đỉnh. Một **cặp ghép (matching)** là tập các cạnh sao cho không có hai cạnh nào chung đỉnh. Hãy tìm kích thước cặp ghép lớn nhất của cây.`,
    input_format: 'Dòng 1: $n$. $n - 1$ dòng sau chứa hai số nguyên $u, v$.',
    output_format: 'Số cạnh tối đa trong cặp ghép.',
    constraints_text: '1 ≤ n ≤ 2·10^5',
    samples: [{ input: '5\n1 2\n1 3\n3 4\n3 5', output: '2', explanation: 'Chọn cạnh (1,2) và (3,4).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<vector<int>> adj(n+1); for(int i=0;i<n-1;i++){ int u,v; cin>>u>>v; adj[u].push_back(v); adj[v].push_back(u); } vector<int> par(n+1,0), ord={1}; for(size_t i=0;i<ord.size();i++){ int u=ord[i]; for(int v:adj[u]) if(v!=par[u]){ par[v]=u; ord.push_back(v); } } vector<int> used(n+1,0); int ans=0; for(int i=n-1;i>=1;i--){ int u=ord[i], p=par[u]; if(!used[u] && !used[p]){ used[u]=used[p]=1; ans++; } } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nadj = [[] for _ in range(n + 1)]\nidx = 1\nfor _ in range(n - 1):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v); adj[v].append(u)\npar = [0] * (n + 1)\nord_nodes = [1]\nfor u in ord_nodes:\n    for v in adj[u]:\n        if v != par[u]:\n            par[v] = u\n            ord_nodes.append(v)\nused = [False] * (n + 1)\nans = 0\nfor u in reversed(ord_nodes[1:]):\n    p = par[u]\n    if not used[u] and not used[p]:\n        used[u] = used[p] = True\n        ans += 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(1303);
      const sets = [[[1, 2], [1, 3], [3, 4], [3, 5]], []];
      for (let t = 0; t < 10; t++) sets.push(genRandomTree(rng, t === 9 ? 25000 : rng.int(5, 600)));
      return sets.map((edges) => {
        const n = edges.length + 1;
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
        const par = new Int32Array(n + 1), ord = [1];
        for (let i = 0; i < ord.length; i++) {
          const u = ord[i];
          for (const v of adj[u]) if (v !== par[u]) { par[v] = u; ord.push(v); }
        }
        const used = new Uint8Array(n + 1);
        let ans = 0;
        for (let i = n - 1; i >= 1; i--) {
          const u = ord[i], p = par[u];
          if (!used[u] && !used[p]) { used[u] = used[p] = 1; ans++; }
        }
        return { input: `${n}\n` + edges.map(([u, v]) => `${u} ${v}`).join('\n') + '\n', output: `${ans}\n` };
      });
    },
  },
  {
    code: 'TR04',
    title: 'Khoảng cách xa nhất từ mỗi đỉnh trên Cây (Tree Distances I)',
    topic_slug: 'cay-lca-dp',
    difficulty: 3,
    week: 7,
    is_required: true,
    tags: ['Cây', 'Đường kính cây'],
    source_name: 'CSES Problem Set – Tree Distances I (1132)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1132',
    statement_md: `Cho cây gồm $n$ đỉnh. Với mỗi đỉnh $u = 1, 2, \\dots, n$, hãy tìm khoảng cách lớn nhất từ $u$ đến một đỉnh khác trong cây.`,
    input_format: 'Dòng 1: $n$. $n - 1$ dòng sau chứa hai số nguyên $u, v$.',
    output_format: 'Một dòng gồm $n$ số nguyên là khoảng cách cực đại từ từng đỉnh.',
    constraints_text: '1 ≤ n ≤ 2·10^5',
    samples: [{ input: '5\n1 2\n1 3\n3 4\n3 5', output: '2 3 2 3 3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<vector<int>> adj(n+1); for(int i=0;i<n-1;i++){ int u,v; cin>>u>>v; adj[u].push_back(v); adj[v].push_back(u); } auto bfs=[&](int s){ vector<int> d(n+1,-1); queue<int> q; d[s]=0; q.push(s); int far=s; while(!q.empty()){ int u=q.front(); q.pop(); far=u; for(int v:adj[u]) if(d[v]==-1){ d[v]=d[u]+1; q.push(v); } } return pair<int,vector<int>>{far,d}; }; auto [a,_]=bfs(1); auto [b,da]=bfs(a); auto [c,db]=bfs(b); for(int i=1;i<=n;i++) cout<<(i>1?" ":"")<<max(da[i],db[i]); cout<<"\\n"; }`,
    solution_py: `import sys\nfrom collections import deque\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nadj = [[] for _ in range(n + 1)]\nidx = 1\nfor _ in range(n - 1):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v); adj[v].append(u)\ndef bfs(s):\n    d = [-1] * (n + 1)\n    d[s] = 0\n    q = deque([s])\n    far = s\n    while q:\n        u = q.popleft()\n        far = u\n        for v in adj[u]:\n            if d[v] == -1:\n                d[v] = d[u] + 1\n                q.append(v)\n    return far, d\na, _ = bfs(1)\nb, da = bfs(a)\n_, db = bfs(b)\nprint(" ".join(str(max(da[i], db[i])) for i in range(1, n + 1)))\n`,
    genTests() {
      const rng = makeRng(1304);
      const sets = [[[1, 2], [1, 3], [3, 4], [3, 5]], []];
      for (let t = 0; t < 10; t++) sets.push(genRandomTree(rng, t === 9 ? 20000 : rng.int(5, 500)));
      return sets.map((edges) => {
        const n = edges.length + 1;
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
        const bfs = (s) => {
          const d = new Int32Array(n + 1).fill(-1);
          d[s] = 0;
          const q = [s];
          let far = s;
          for (let h = 0; h < q.length; h++) {
            const u = q[h]; far = u;
            for (const v of adj[u]) if (d[v] === -1) { d[v] = d[u] + 1; q.push(v); }
          }
          return [far, d];
        };
        const [a] = bfs(1);
        const [b, da] = bfs(a);
        const [, db] = bfs(b);
        return {
          input: `${n}\n` + edges.map(([u, v]) => `${u} ${v}`).join('\n') + '\n',
          output: Array.from({ length: n }, (_, i) => Math.max(da[i + 1], db[i + 1])).join(' ') + '\n',
        };
      });
    },
  },
  {
    code: 'TR05',
    title: 'Truy vấn tổ tiên bậc K (Binary Lifting - Company Queries I)',
    topic_slug: 'cay-lca-dp',
    difficulty: 3,
    week: 7,
    is_required: true,
    tags: ['Binary Lifting'],
    source_name: 'CSES Problem Set – Company Queries I (1687)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1687',
    statement_md: `Cho cây phân cấp $n$ đỉnh có gốc tại $1$ và $q$ truy vấn $(x, k)$: tìm tổ tiên thứ $k$ của đỉnh $x$ (in \`-1\` nếu không tồn tại).`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n - 1$ số nguyên là cha của đỉnh $2 \\dots n$. $q$ dòng sau chứa $x, k$.',
    output_format: 'Gồm $q$ dòng là kết quả từng truy vấn.',
    constraints_text: '1 ≤ n, q ≤ 10^5; 1 ≤ k ≤ n',
    samples: [{ input: '5 3\n1 1 3 3\n4 1\n4 2\n4 3', output: '3\n1\n-1' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint up[18][200005];\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; for(int i=2;i<=n;i++) cin>>up[0][i]; for(int k=1;k<18;k++) for(int i=1;i<=n;i++) up[k][i]=up[k-1][up[k-1][i]]; while(q--){ int x,k; cin>>x>>k; for(int b=0;b<18;b++) if((k>>b)&1) x=up[b][x]; cout<<(x?x:-1)<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\nLOG = 17\nup = [[0]*(n+1) for _ in range(LOG)]\nfor i in range(2, n + 1):\n    up[0][i] = data[i]\nfor k in range(1, LOG):\n    prev = up[k-1]; cur = up[k]\n    for i in range(1, n + 1):\n        cur[i] = prev[prev[i]]\nout = []\nidx = n + 1\nfor _ in range(q):\n    x = data[idx]; k = data[idx+1]; idx += 2\n    b = 0\n    while k > 0 and x > 0:\n        if k & 1: x = up[b][x]\n        k >>= 1; b += 1\n    out.append(str(x if x > 0 else -1))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1305);
      const sets = [[[1, 1, 3, 3], [[4, 1], [4, 2], [4, 3]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 15000 : rng.int(5, 400);
        const q = t === 10 ? 15000 : rng.int(10, 400);
        const pars = Array.from({ length: n - 1 }, (_, i) => rng.int(1, i + 1));
        const qs = Array.from({ length: q }, () => [rng.int(1, n), rng.int(1, Math.min(n, 30))]);
        sets.push([pars, qs]);
      }
      return sets.map(([pars, qs]) => {
        const n = pars.length + 1;
        const up = Array.from({ length: 17 }, () => new Int32Array(n + 1));
        for (let i = 2; i <= n; i++) up[0][i] = pars[i - 2];
        for (let k = 1; k < 17; k++) for (let i = 1; i <= n; i++) up[k][i] = up[k - 1][up[k - 1][i]];
        const out = qs.map(([x0, k]) => {
          let x = x0;
          for (let b = 0; b < 17; b++) if ((k >> b) & 1) x = up[b][x];
          return x ? String(x) : '-1';
        });
        return {
          input: `${n} ${qs.length}\n${pars.join(' ')}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n',
          output: out.join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'TR06',
    title: 'Tổ tiên chung gần nhất LCA (Company Queries II)',
    topic_slug: 'cay-lca-dp',
    difficulty: 4,
    week: 7,
    is_required: true,
    tags: ['LCA', 'Binary Lifting'],
    source_name: 'CSES Problem Set – Company Queries II (1688)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1688',
    statement_md: `Cho cây có gốc tại $1$ gồm $n$ đỉnh (biết cha của các đỉnh $2 \\dots n$) và $q$ truy vấn $(a, b)$. Hãy tìm **Tổ tiên chung gần nhất (LCA)** của $a$ và $b$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n - 1$ số nguyên cha của đỉnh $2 \\dots n$. $q$ dòng sau chứa $a, b$.',
    output_format: 'Gồm $q$ dòng là LCA của từng cặp đỉnh.',
    constraints_text: '1 ≤ n, q ≤ 10^5',
    samples: [{ input: '5 3\n1 1 3 3\n4 5\n2 5\n1 4', output: '3\n1\n1' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint up[18][200005], dep[200005];\nint lca(int a,int b){ if(dep[a]<dep[b]) swap(a,b); int d=dep[a]-dep[b]; for(int k=0;k<18;k++) if((d>>k)&1) a=up[k][a]; if(a==b) return a; for(int k=17;k>=0;k--) if(up[k][a]!=up[k][b]){ a=up[k][a]; b=up[k][b]; } return up[0][a]; }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; for(int i=2;i<=n;i++){ cin>>up[0][i]; dep[i]=dep[up[0][i]]+1; } for(int k=1;k<18;k++) for(int i=1;i<=n;i++) up[k][i]=up[k-1][up[k-1][i]]; while(q--){ int a,b; cin>>a>>b; cout<<lca(a,b)<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\nLOG = 17\nup = [[0]*(n+1) for _ in range(LOG)]\ndep = [0]*(n+1)\nfor i in range(2, n + 1):\n    p = data[i]\n    up[0][i] = p\n    dep[i] = dep[p] + 1\nfor k in range(1, LOG):\n    prev = up[k-1]; cur = up[k]\n    for i in range(1, n + 1):\n        cur[i] = prev[prev[i]]\ndef lca(a, b):\n    if dep[a] < dep[b]: a, b = b, a\n    d = dep[a] - dep[b]\n    bit = 0\n    while d:\n        if d & 1: a = up[bit][a]\n        d >>= 1; bit += 1\n    if a == b: return a\n    for k in range(LOG - 1, -1, -1):\n        if up[k][a] != up[k][b]:\n            a = up[k][a]; b = up[k][b]\n    return up[0][a]\nout = []\nidx = n + 1\nfor _ in range(q):\n    out.append(str(lca(data[idx], data[idx+1])))\n    idx += 2\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1306);
      const sets = [[[1, 1, 3, 3], [[4, 5], [2, 5], [1, 4]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 15000 : rng.int(5, 400);
        const q = t === 10 ? 15000 : rng.int(10, 400);
        const pars = Array.from({ length: n - 1 }, (_, i) => rng.int(1, i + 1));
        const qs = Array.from({ length: q }, () => [rng.int(1, n), rng.int(1, n)]);
        sets.push([pars, qs]);
      }
      return sets.map(([pars, qs]) => {
        const n = pars.length + 1;
        const up = Array.from({ length: 17 }, () => new Int32Array(n + 1));
        const dep = new Int32Array(n + 1);
        for (let i = 2; i <= n; i++) { up[0][i] = pars[i - 2]; dep[i] = dep[up[0][i]] + 1; }
        for (let k = 1; k < 17; k++) for (let i = 1; i <= n; i++) up[k][i] = up[k - 1][up[k - 1][i]];
        const lca = (a, b) => {
          if (dep[a] < dep[b]) [a, b] = [b, a];
          const d = dep[a] - dep[b];
          for (let k = 0; k < 17; k++) if ((d >> k) & 1) a = up[k][a];
          if (a === b) return a;
          for (let k = 16; k >= 0; k--) if (up[k][a] !== up[k][b]) { a = up[k][a]; b = up[k][b]; }
          return up[0][a];
        };
        return {
          input: `${n} ${qs.length}\n${pars.join(' ')}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n',
          output: qs.map(([a, b]) => String(lca(a, b))).join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'TR07',
    title: 'Truy vấn khoảng cách trên Cây (Distance Queries)',
    topic_slug: 'cay-lca-dp',
    difficulty: 4,
    week: 7,
    is_required: true,
    tags: ['LCA', 'Khoảng cách cây'],
    source_name: 'CSES Problem Set – Distance Queries (1135)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1135',
    statement_md: `Cho cây vô hướng gồm $n$ đỉnh và $q$ truy vấn $(a, b)$. Hãy tính khoảng cách (số cạnh) trên đường đi duy nhất giữa $a$ và $b$.`,
    input_format: 'Dòng 1: $n, q$. $n - 1$ dòng tiếp theo chứa cạnh $u, v$. $q$ dòng cuối chứa $a, b$.',
    output_format: 'Gồm $q$ dòng là khoảng cách từng cặp đỉnh.',
    constraints_text: '1 ≤ n, q ≤ 10^5',
    samples: [{ input: '5 3\n1 2\n1 3\n3 4\n3 5\n1 3\n2 5\n1 4', output: '1\n3\n2' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint up[18][200005], dep[200005];\nint lca(int a,int b){ if(dep[a]<dep[b]) swap(a,b); int d=dep[a]-dep[b]; for(int k=0;k<18;k++) if((d>>k)&1) a=up[k][a]; if(a==b) return a; for(int k=17;k>=0;k--) if(up[k][a]!=up[k][b]){ a=up[k][a]; b=up[k][b]; } return up[0][a]; }\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<vector<int>> adj(n+1); for(int i=0;i<n-1;i++){ int u,v; cin>>u>>v; adj[u].push_back(v); adj[v].push_back(u); } queue<int> qu; qu.push(1); vector<int> vis(n+1,0); vis[1]=1; while(!qu.empty()){ int u=qu.front(); qu.pop(); for(int v:adj[u]) if(!vis[v]){ vis[v]=1; up[0][v]=u; dep[v]=dep[u]+1; qu.push(v); } } for(int k=1;k<18;k++) for(int i=1;i<=n;i++) up[k][i]=up[k-1][up[k-1][i]]; while(q--){ int a,b; cin>>a>>b; int c=lca(a,b); cout<<dep[a]+dep[b]-2*dep[c]<<"\\n"; } }`,
    solution_py: `import sys\nfrom collections import deque\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\nadj = [[] for _ in range(n + 1)]\nidx = 2\nfor _ in range(n - 1):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v); adj[v].append(u)\nLOG = 17\nup = [[0]*(n+1) for _ in range(LOG)]\ndep = [0]*(n+1)\nvis = [False]*(n+1)\nvis[1] = True\nqu = deque([1])\nwhile qu:\n    u = qu.popleft()\n    for v in adj[u]:\n        if not vis[v]:\n            vis[v] = True\n            up[0][v] = u\n            dep[v] = dep[u] + 1\n            qu.append(v)\nfor k in range(1, LOG):\n    prev = up[k-1]; cur = up[k]\n    for i in range(1, n + 1): cur[i] = prev[prev[i]]\ndef dist(a, b):\n    oa, ob = a, b\n    if dep[a] < dep[b]: a, b = b, a\n    d = dep[a] - dep[b]\n    bit = 0\n    while d:\n        if d & 1: a = up[bit][a]\n        d >>= 1; bit += 1\n    if a == b:\n        c = a\n    else:\n        for k in range(LOG - 1, -1, -1):\n            if up[k][a] != up[k][b]:\n                a = up[k][a]; b = up[k][b]\n        c = up[0][a]\n    return dep[oa] + dep[ob] - 2 * dep[c]\nout = []\nfor _ in range(q):\n    out.append(str(dist(data[idx], data[idx+1])))\n    idx += 2\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1307);
      const sets = [[[[1, 2], [1, 3], [3, 4], [3, 5]], [[1, 3], [2, 5], [1, 4]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 15000 : rng.int(5, 400);
        const q = t === 10 ? 15000 : rng.int(10, 400);
        sets.push([genRandomTree(rng, n), Array.from({ length: q }, () => [rng.int(1, n), rng.int(1, n)])]);
      }
      return sets.map(([edges, qs]) => {
        const n = edges.length + 1;
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
        const up = Array.from({ length: 17 }, () => new Int32Array(n + 1));
        const dep = new Int32Array(n + 1), vis = new Uint8Array(n + 1);
        vis[1] = 1;
        const q = [1];
        for (let h = 0; h < q.length; h++) {
          const u = q[h];
          for (const v of adj[u]) if (!vis[v]) { vis[v] = 1; up[0][v] = u; dep[v] = dep[u] + 1; q.push(v); }
        }
        for (let k = 1; k < 17; k++) for (let i = 1; i <= n; i++) up[k][i] = up[k - 1][up[k - 1][i]];
        const lca = (a, b) => {
          if (dep[a] < dep[b]) [a, b] = [b, a];
          const d = dep[a] - dep[b];
          for (let k = 0; k < 17; k++) if ((d >> k) & 1) a = up[k][a];
          if (a === b) return a;
          for (let k = 16; k >= 0; k--) if (up[k][a] !== up[k][b]) { a = up[k][a]; b = up[k][b]; }
          return up[0][a];
        };
        return {
          input: `${n} ${qs.length}\n` + edges.map((e) => e.join(' ')).join('\n') + '\n' + qs.map((x) => x.join(' ')).join('\n') + '\n',
          output: qs.map(([a, b]) => String(dep[a] + dep[b] - 2 * dep[lca(a, b)])).join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'TR08',
    title: 'Tổng khoảng cách từ mỗi đỉnh đến toàn bộ Cây (Rerooting DP)',
    topic_slug: 'cay-lca-dp',
    difficulty: 5,
    week: 7,
    is_required: false,
    tags: ['DP đổi gốc (Rerooting)'],
    source_name: 'CSES Problem Set – Tree Distances II (1133)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1133',
    statement_md: `Cho cây gồm $n$ đỉnh. Với mỗi đỉnh $u = 1, 2, \\dots, n$, hãy tính **tổng khoảng cách** từ $u$ đến tất cả các đỉnh khác trong cây.`,
    input_format: 'Dòng 1: $n$. $n - 1$ dòng sau chứa hai số nguyên $u, v$.',
    output_format: 'Một dòng gồm $n$ số nguyên là tổng khoảng cách từ đỉnh $1 \\dots n$.',
    constraints_text: '1 ≤ n ≤ 2·10^5',
    samples: [{ input: '5\n1 2\n1 3\n3 4\n3 5', output: '6 9 5 8 8' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<vector<int>> adj(n+1); for(int i=0;i<n-1;i++){ int u,v; cin>>u>>v; adj[u].push_back(v); adj[v].push_back(u); } vector<int> par(n+1,0), ord={1}; vector<long long> sz(n+1,1), ans(n+1,0), dep(n+1,0); for(size_t i=0;i<ord.size();i++){ int u=ord[i]; for(int v:adj[u]) if(v!=par[u]){ par[v]=u; dep[v]=dep[u]+1; ans[1]+=dep[v]; ord.push_back(v); } } for(int i=n-1;i>=1;i--) sz[par[ord[i]]]+=sz[ord[i]]; for(size_t i=1;i<ord.size();i++){ int u=ord[i]; ans[u]=ans[par[u]] + n - 2*sz[u]; } for(int i=1;i<=n;i++) cout<<(i>1?" ":"")<<ans[i]; cout<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nadj = [[] for _ in range(n + 1)]\nidx = 1\nfor _ in range(n - 1):\n    u = data[idx]; v = data[idx+1]; idx += 2\n    adj[u].append(v); adj[v].append(u)\npar = [0]*(n+1)\ndep = [0]*(n+1)\nord_nodes = [1]\nfor u in ord_nodes:\n    for v in adj[u]:\n        if v != par[u]:\n            par[v] = u\n            dep[v] = dep[u] + 1\n            ord_nodes.append(v)\nsz = [1]*(n+1)\nfor u in reversed(ord_nodes[1:]):\n    sz[par[u]] += sz[u]\nans = [0]*(n+1)\nans[1] = sum(dep)\nfor u in ord_nodes[1:]:\n    ans[u] = ans[par[u]] + n - 2 * sz[u]\nprint(" ".join(str(ans[i]) for i in range(1, n + 1)))\n`,
    genTests() {
      const rng = makeRng(1308);
      const sets = [[[1, 2], [1, 3], [3, 4], [3, 5]], []];
      for (let t = 0; t < 10; t++) sets.push(genRandomTree(rng, t === 9 ? 25000 : rng.int(5, 600)));
      return sets.map((edges) => {
        const n = edges.length + 1;
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
        const par = new Int32Array(n + 1), dep = new Int32Array(n + 1), ord = [1];
        let sumDep = 0n;
        for (let i = 0; i < ord.length; i++) {
          const u = ord[i];
          for (const v of adj[u]) if (v !== par[u]) { par[v] = u; dep[v] = dep[u] + 1; sumDep += BigInt(dep[v]); ord.push(v); }
        }
        const sz = new Int32Array(n + 1).fill(1);
        for (let i = n - 1; i >= 1; i--) sz[par[ord[i]]] += sz[ord[i]];
        const ans = Array(n + 1).fill(0n);
        ans[1] = sumDep;
        for (let i = 1; i < n; i++) {
          const u = ord[i];
          ans[u] = ans[par[u]] + BigInt(n) - 2n * BigInt(sz[u]);
        }
        return { input: `${n}\n` + edges.map((e) => e.join(' ')).join('\n') + '\n', output: ans.slice(1).map(String).join(' ') + '\n' };
      });
    },
  },

  // ================= TOPIC 14: SEGMENT TREE, FENWICK (BIT), SPARSE TABLE =================
  {
    code: 'ST01',
    title: 'Truy vấn Min đoạn tĩnh O(1) (Sparse Table RMQ)',
    topic_slug: 'segment-tree-bit',
    difficulty: 1,
    week: 7,
    is_required: true,
    tags: ['Sparse Table', 'RMQ'],
    source_name: 'CSES Problem Set – Static Range Minimum Queries (1647)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1647',
    statement_md: `Cho mảng gồm $n$ số nguyên dương $x_1, \\dots, x_n$ và $q$ truy vấn $[a, b]$. Hãy tìm giá trị nhỏ nhất trong đoạn $[a, b]$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ số nguyên dương. $q$ dòng sau chứa $a, b$.',
    output_format: 'Gồm $q$ dòng tương ứng giá trị nhỏ nhất của từng truy vấn.',
    constraints_text: '1 ≤ n, q ≤ 10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '8 4\n3 2 4 5 1 1 5 3\n2 4\n5 6\n1 8\n3 3', output: '2\n1\n1\n4' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint st[18][200005], lg2[200005];\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; for(int i=1;i<=n;i++) cin>>st[0][i]; for(int i=2;i<=n;i++) lg2[i]=lg2[i/2]+1; for(int k=1;k<18;k++) for(int i=1;i+(1<<k)-1<=n;i++) st[k][i]=min(st[k-1][i], st[k-1][i+(1<<(k-1))]); while(q--){ int a,b; cin>>a>>b; int k=lg2[b-a+1]; cout<<min(st[k][a], st[k][b-(1<<k)+1])<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\nLOG = n.bit_length()\nst = [data[2:2+n]]\nfor k in range(1, LOG):\n    prev = st[k-1]\n    half = 1 << (k - 1)\n    ln = n - (1 << k) + 1\n    st.append([prev[i] if prev[i] < prev[i+half] else prev[i+half] for i in range(ln)])\nout = []\nidx = 2 + n\nfor _ in range(q):\n    a = data[idx] - 1; b = data[idx+1] - 1; idx += 2\n    k = (b - a + 1).bit_length() - 1\n    row = st[k]\n    v1 = row[a]; v2 = row[b - (1 << k) + 1]\n    out.append(str(v1 if v1 < v2 else v2))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1401);
      const sets = [[[3, 2, 4, 5, 1, 1, 5, 3], [[2, 4], [5, 6], [1, 8], [3, 3]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 20000 : rng.int(10, 400);
        const q = t === 10 ? 20000 : rng.int(10, 400);
        const arr = Array.from({ length: n }, () => rng.int(1, 1000000000));
        const qs = Array.from({ length: q }, () => {
          const a = rng.int(1, n), b = rng.int(1, n);
          return [Math.min(a, b), Math.max(a, b)];
        });
        sets.push([arr, qs]);
      }
      return sets.map(([arr, qs]) => {
        const n = arr.length;
        const LOG = 32 - Math.clz32(n);
        const st = [arr.slice()];
        for (let k = 1; k < LOG; k++) {
          const prev = st[k - 1], half = 1 << (k - 1);
          const row = new Int32Array(n - (1 << k) + 1);
          for (let i = 0; i < row.length; i++) row[i] = Math.min(prev[i], prev[i + half]);
          st.push(row);
        }
        return {
          input: `${n} ${qs.length}\n${arr.join(' ')}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n',
          output: qs.map(([a, b]) => {
            const k = 31 - Math.clz32(b - a + 1);
            return String(Math.min(st[k][a - 1], st[k][b - (1 << k)]));
          }).join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'ST02',
    title: 'Cập nhật điểm & Truy vấn tổng đoạn (Fenwick BIT / Segment Tree)',
    topic_slug: 'segment-tree-bit',
    difficulty: 2,
    week: 7,
    is_required: true,
    tags: ['Fenwick Tree (BIT)', 'Segment Tree'],
    source_name: 'CSES Problem Set – Dynamic Range Sum Queries (1648)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1648',
    statement_md: `Cho mảng $n$ số nguyên dương $x_1, \\dots, x_n$ và $q$ truy vấn thuộc 2 loại:\n- \`1 k u\`: gán phần tử tại vị trí $k$ thành giá trị $u$.\n- \`2 a b\`: tính tổng các phần tử trong đoạn $[a, b]$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ số nguyên dương. $q$ dòng sau mô tả truy vấn.',
    output_format: 'In kết quả của mọi truy vấn loại 2, mỗi kết quả trên một dòng.',
    constraints_text: '1 ≤ n, q ≤ 10^5; 1 ≤ x_i, u ≤ 10^9',
    samples: [{ input: '8 4\n3 2 4 5 1 1 5 3\n2 1 4\n2 5 6\n1 3 1\n2 1 4', output: '14\n2\n11' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<long long> a(n+1,0), bit(n+1,0); auto add=[&](int i,long long d){ for(;i<=n;i+=i&-i) bit[i]+=d; }; auto sum=[&](int i){ long long s=0; for(;i>0;i-=i&-i) s+=bit[i]; return s; }; for(int i=1;i<=n;i++){ cin>>a[i]; add(i,a[i]); } while(q--){ int t,x,y; cin>>t>>x>>y; if(t==1){ add(x, y-a[x]); a[x]=y; } else cout<<sum(y)-sum(x-1)<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\na = [0] + data[2:2+n]\nbit = [0] * (n + 1)\nfor i in range(1, n + 1):\n    bit[i] += a[i]\n    j = i + (i & -i)\n    if j <= n: bit[j] += bit[i]\ndef add(i, d):\n    while i <= n:\n        bit[i] += d\n        i += i & -i\ndef query(i):\n    s = 0\n    while i > 0:\n        s += bit[i]\n        i -= i & -i\n    return s\nout = []\nidx = 2 + n\nfor _ in range(q):\n    t = data[idx]; x = data[idx+1]; y = data[idx+2]; idx += 3\n    if t == 1:\n        add(x, y - a[x])\n        a[x] = y\n    else:\n        out.append(str(query(y) - query(x - 1)))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1402);
      const sets = [[[3, 2, 4, 5, 1, 1, 5, 3], [[2, 1, 4], [2, 5, 6], [1, 3, 1], [2, 1, 4]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 20000 : rng.int(10, 400);
        const q = t === 10 ? 20000 : rng.int(10, 400);
        const arr = Array.from({ length: n }, () => rng.int(1, 1000000));
        const qs = Array.from({ length: q }, (_, i) => {
          if (i % 2 === 0 && i < q - 1) return [1, rng.int(1, n), rng.int(1, 1000000)];
          const a = rng.int(1, n), b = rng.int(1, n);
          return [2, Math.min(a, b), Math.max(a, b)];
        });
        sets.push([arr, qs]);
      }
      return sets.map(([arrRaw, qs]) => {
        const n = arrRaw.length;
        const a = [0n, ...arrRaw.map(BigInt)];
        const bit = Array(n + 1).fill(0n);
        const add = (i, d) => { for (; i <= n; i += i & -i) bit[i] += d; };
        const sum = (i) => { let s = 0n; for (; i > 0; i -= i & -i) s += bit[i]; return s; };
        for (let i = 1; i <= n; i++) add(i, a[i]);
        const out = [];
        for (const [t, x, y] of qs) {
          if (t === 1) { const ny = BigInt(y); add(x, ny - a[x]); a[x] = ny; }
          else out.push((sum(y) - sum(x - 1)).toString());
        }
        return { input: `${n} ${qs.length}\n${arrRaw.join(' ')}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n', output: out.join('\n') + '\n' };
      });
    },
  },
  {
    code: 'ST03',
    title: 'Cập nhật điểm & Truy vấn Min đoạn (Dynamic Range Minimum Queries)',
    topic_slug: 'segment-tree-bit',
    difficulty: 3,
    week: 7,
    is_required: true,
    tags: ['Segment Tree'],
    source_name: 'CSES Problem Set – Dynamic Range Minimum Queries (1649)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1649',
    statement_md: `Cho mảng $n$ số nguyên dương và $q$ truy vấn:\n- \`1 k u\`: gán $x_k = u$.\n- \`2 a b\`: tìm $\\min(x_a, \\dots, x_b)$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ số nguyên dương. $q$ dòng sau mô tả truy vấn.',
    output_format: 'In kết quả của mọi truy vấn loại 2.',
    constraints_text: '1 ≤ n, q ≤ 10^5; 1 ≤ x_i, u ≤ 10^9',
    samples: [{ input: '8 4\n3 2 4 5 1 1 5 3\n2 1 4\n2 5 6\n1 2 3\n2 1 4', output: '2\n1\n3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; int sz=1; while(sz<n) sz<<=1; vector<int> st(2*sz, 2e9); for(int i=0;i<n;i++) cin>>st[sz+i]; for(int i=sz-1;i>=1;i--) st[i]=min(st[2*i], st[2*i+1]); while(q--){ int t,x,y; cin>>t>>x>>y; if(t==1){ int p=sz+x-1; st[p]=y; for(p>>=1;p>=1;p>>=1) st[p]=min(st[2*p],st[2*p+1]); } else { int l=sz+x-1, r=sz+y-1, res=2e9; while(l<=r){ if(l&1) res=min(res,st[l++]); if(!(r&1)) res=min(res,st[r--]); l>>=1; r>>=1; } cout<<res<<"\\n"; } } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\nsz = 1\nwhile sz < n: sz <<= 1\nINF = 2 * 10**9\nst = [INF] * (2 * sz)\nst[sz:sz+n] = data[2:2+n]\nfor i in range(sz - 1, 0, -1):\n    a, b = st[2*i], st[2*i+1]\n    st[i] = a if a < b else b\nout = []\nidx = 2 + n\nfor _ in range(q):\n    t = data[idx]; x = data[idx+1]; y = data[idx+2]; idx += 3\n    if t == 1:\n        p = sz + x - 1\n        st[p] = y\n        p >>= 1\n        while p:\n            a, b = st[2*p], st[2*p+1]\n            st[p] = a if a < b else b\n            p >>= 1\n    else:\n        l = sz + x - 1; r = sz + y - 1\n        res = INF\n        while l <= r:\n            if l & 1:\n                if st[l] < res: res = st[l]\n                l += 1\n            if not (r & 1):\n                if st[r] < res: res = st[r]\n                r -= 1\n            l >>= 1; r >>= 1\n        out.append(str(res))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1403);
      const sets = [[[3, 2, 4, 5, 1, 1, 5, 3], [[2, 1, 4], [2, 5, 6], [1, 2, 3], [2, 1, 4]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 20000 : rng.int(10, 400);
        const q = t === 10 ? 20000 : rng.int(10, 400);
        const arr = Array.from({ length: n }, () => rng.int(1, 1000000000));
        const qs = Array.from({ length: q }, (_, i) => {
          if (i % 2 === 0 && i < q - 1) return [1, rng.int(1, n), rng.int(1, 1000000000)];
          const a = rng.int(1, n), b = rng.int(1, n);
          return [2, Math.min(a, b), Math.max(a, b)];
        });
        sets.push([arr, qs]);
      }
      return sets.map(([arr, qs]) => {
        let sz = 1;
        while (sz < arr.length) sz <<= 1;
        const st = new Int32Array(2 * sz).fill(2e9);
        for (let i = 0; i < arr.length; i++) st[sz + i] = arr[i];
        for (let i = sz - 1; i >= 1; i--) st[i] = Math.min(st[2 * i], st[2 * i + 1]);
        const out = [];
        for (const [t, x, y] of qs) {
          if (t === 1) {
            let p = sz + x - 1; st[p] = y;
            for (p >>= 1; p >= 1; p >>= 1) st[p] = Math.min(st[2 * p], st[2 * p + 1]);
          } else {
            let l = sz + x - 1, r = sz + y - 1, res = 2e9;
            while (l <= r) {
              if (l & 1) res = Math.min(res, st[l++]);
              if (!(r & 1)) res = Math.min(res, st[r--]);
              l >>= 1; r >>= 1;
            }
            out.push(String(res));
          }
        }
        return { input: `${arr.length} ${qs.length}\n${arr.join(' ')}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n', output: out.join('\n') + '\n' };
      });
    },
  },
  {
    code: 'ST04',
    title: 'Cộng đoạn & Truy vấn điểm (BIT Mảng hiệu - Range Update Queries)',
    topic_slug: 'segment-tree-bit',
    difficulty: 3,
    week: 7,
    is_required: true,
    tags: ['BIT', 'Segment Tree'],
    source_name: 'CSES Problem Set – Range Update Queries (1651)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1651',
    statement_md: `Cho mảng $n$ số nguyên dương và $q$ truy vấn:\n- \`1 a b u\`: cộng thêm $u$ vào mọi phần tử thuộc đoạn $[a, b]$.\n- \`2 k\`: in giá trị hiện tại của phần tử thứ $k$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ số nguyên dương. $q$ dòng sau mô tả truy vấn.',
    output_format: 'In kết quả mọi truy vấn loại 2.',
    constraints_text: '1 ≤ n, q ≤ 10^5; 1 ≤ x_i, u ≤ 10^9',
    samples: [{ input: '8 3\n3 2 4 5 1 1 5 3\n2 4\n1 2 5 1\n2 4', output: '5\n6' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<long long> a(n+1), bit(n+2,0); auto add=[&](int i,long long d){ for(;i<=n;i+=i&-i) bit[i]+=d; }; auto sum=[&](int i){ long long s=0; for(;i>0;i-=i&-i) s+=bit[i]; return s; }; for(int i=1;i<=n;i++) cin>>a[i]; while(q--){ int t; cin>>t; if(t==1){ int l,r; long long u; cin>>l>>r>>u; add(l,u); add(r+1,-u); } else { int k; cin>>k; cout<<a[k]+sum(k)<<"\\n"; } } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\na = [0] + data[2:2+n]\nbit = [0] * (n + 2)\ndef add(i, d):\n    while i <= n:\n        bit[i] += d\n        i += i & -i\ndef query(i):\n    s = 0\n    while i > 0:\n        s += bit[i]\n        i -= i & -i\n    return s\nout = []\nidx = 2 + n\nfor _ in range(q):\n    t = data[idx]\n    if t == 1:\n        l = data[idx+1]; r = data[idx+2]; u = data[idx+3]; idx += 4\n        add(l, u); add(r + 1, -u)\n    else:\n        k = data[idx+1]; idx += 2\n        out.append(str(a[k] + query(k)))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(1404);
      const sets = [[[3, 2, 4, 5, 1, 1, 5, 3], [[2, 4], [1, 2, 5, 1], [2, 4]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 20000 : rng.int(10, 400);
        const q = t === 10 ? 20000 : rng.int(10, 400);
        const arr = Array.from({ length: n }, () => rng.int(1, 100000));
        const qs = Array.from({ length: q }, (_, i) => {
          if (i % 2 === 0 && i < q - 1) {
            const l = rng.int(1, n), r = rng.int(1, n);
            return [1, Math.min(l, r), Math.max(l, r), rng.int(1, 100000)];
          }
          return [2, rng.int(1, n)];
        });
        sets.push([arr, qs]);
      }
      return sets.map(([arr, qs]) => {
        const n = arr.length;
        const bit = Array(n + 2).fill(0n);
        const add = (i, d) => { for (; i <= n; i += i & -i) bit[i] += d; };
        const sum = (i) => { let s = 0n; for (; i > 0; i -= i & -i) s += bit[i]; return s; };
        const out = [];
        for (const q of qs) {
          if (q[0] === 1) { add(q[1], BigInt(q[3])); add(q[2] + 1, -BigInt(q[3])); }
          else out.push((BigInt(arr[q[1] - 1]) + sum(q[1])).toString());
        }
        return { input: `${n} ${qs.length}\n${arr.join(' ')}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n', output: out.join('\n') + '\n' };
      });
    },
  },
  {
    code: 'ST05',
    title: 'Đếm số nghịch thế của dãy (Counting Inversions - BIT)',
    topic_slug: 'segment-tree-bit',
    difficulty: 3,
    week: 7,
    is_required: true,
    tags: ['Fenwick Tree (BIT)', 'Rời rạc hóa'],
    source_name: 'VNOJ NKINV / SPOJ INVCNT – Inversion Count',
    source_platform: 'VNOJ',
    source_url: 'https://oj.vnoj.org/problem/nkinv',
    statement_md: `Cho dãy $n$ số nguyên $a_1, \\dots, a_n$. Một cặp chỉ số $(i, j)$ được gọi là **nghịch thế** nếu $i < j$ nhưng $a_i > a_j$. Hãy đếm tổng số cặp nghịch thế của dãy.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên $a_1, \\dots, a_n$.',
    output_format: 'Tổng số cặp nghịch thế.',
    constraints_text: '1 ≤ n ≤ 10^5; -10^9 ≤ a_i ≤ 10^9',
    samples: [{ input: '5\n2 3 8 6 1', output: '5', explanation: 'Các nghịch thế: (8,6), (2,1), (3,1), (8,1), (6,1).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<int> a(n), vals; for(int &x:a){ cin>>x; vals.push_back(x); } sort(vals.begin(),vals.end()); vals.erase(unique(vals.begin(),vals.end()), vals.end()); int m=vals.size(); vector<int> bit(m+1,0); auto add=[&](int i){ for(;i<=m;i+=i&-i) bit[i]++; }; auto sum=[&](int i){ int s=0; for(;i>0;i-=i&-i) s+=bit[i]; return s; }; long long ans=0; for(int i=0;i<n;i++){ int id=lower_bound(vals.begin(),vals.end(),a[i])-vals.begin()+1; ans += i - sum(id); add(id); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys, bisect\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]; a = data[1:]\nvals = sorted(set(a))\nm = len(vals)\nbit = [0] * (m + 1)\nans = 0\nfor i, x in enumerate(a):\n    idx = bisect.bisect_left(vals, x) + 1\n    s = 0\n    k = idx\n    while k > 0:\n        s += bit[k]\n        k -= k & -k\n    ans += i - s\n    k = idx\n    while k <= m:\n        bit[k] += 1\n        k += k & -k\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(1405);
      const sets = [[2, 3, 8, 6, 1], [1, 2, 3, 4], [4, 3, 2, 1], [5, 5, 5]];
      for (let t = 0; t < 8; t++) sets.push(Array.from({ length: t === 7 ? 25000 : rng.int(10, 600) }, () => rng.int(-100000, 100000)));
      return sets.map((a) => {
        const vals = Array.from(new Set(a)).sort((x, y) => x - y);
        const m = vals.length;
        const bit = new Int32Array(m + 1);
        let ans = 0n;
        for (let i = 0; i < a.length; i++) {
          let l = 0, r = m;
          while (l < r) { const mid = (l + r) >> 1; if (vals[mid] < a[i]) l = mid + 1; else r = mid; }
          const idx = l + 1;
          let s = 0;
          for (let k = idx; k > 0; k -= k & -k) s += bit[k];
          ans += BigInt(i - s);
          for (let k = idx; k <= m; k += k & -k) bit[k]++;
        }
        return { input: `${a.length}\n${a.join(' ')}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'ST06',
    title: 'Tìm phòng khách sạn đầu tiên đủ chỗ (Segment Tree Walk - Hotel Queries)',
    topic_slug: 'segment-tree-bit',
    difficulty: 4,
    week: 7,
    is_required: true,
    tags: ['Segment Tree Walk'],
    source_name: 'CSES Problem Set – Hotel Queries (1143)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1143',
    statement_md: `Trên phố có $n$ khách sạn xếp từ $1 \\dots n$, khách sạn $i$ hiện còn $h_i$ phòng trống. Lần lượt $m$ đoàn khách đến, đoàn thứ $j$ cần $r_j$ phòng: hãy xếp đoàn vào **khách sạn đầu tiên từ trái sang phải** có số phòng trống $\\ge r_j$ (sau đó trừ đi $r_j$ phòng trống của khách sạn đó), hoặc in \`0\` nếu không khách sạn nào đủ chỗ.`,
    input_format: 'Dòng 1: $n, m$. Dòng 2: $n$ số nguyên $h_i$. Dòng 3: $m$ số nguyên $r_j$.',
    output_format: 'Một dòng gồm $m$ số nguyên là chỉ số khách sạn được phân bổ cho từng đoàn.',
    constraints_text: '1 ≤ n, m ≤ 10^5; 1 ≤ h_i, r_j ≤ 10^9',
    samples: [{ input: '8 5\n3 2 4 1 5 5 2 6\n4 4 7 1 1', output: '3 5 0 1 1' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; int sz=1; while(sz<n) sz<<=1; vector<int> st(2*sz,0); for(int i=0;i<n;i++) cin>>st[sz+i]; for(int i=sz-1;i>=1;i--) st[i]=max(st[2*i],st[2*i+1]); for(int q=0;q<m;q++){ int r; cin>>r; if(st[1]<r){ cout<<(q?" ":"")<<0; continue; } int u=1; while(u<sz) u = (st[2*u]>=r) ? 2*u : 2*u+1; cout<<(q?" ":"")<<(u-sz+1); st[u]-=r; for(u>>=1;u>=1;u>>=1) st[u]=max(st[2*u],st[2*u+1]); } cout<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\nsz = 1\nwhile sz < n: sz <<= 1\nst = [0] * (2 * sz)\nst[sz:sz+n] = data[2:2+n]\nfor i in range(sz - 1, 0, -1):\n    a, b = st[2*i], st[2*i+1]\n    st[i] = a if a > b else b\nout = []\nfor r in data[2+n:2+n+m]:\n    if st[1] < r:\n        out.append("0")\n        continue\n    u = 1\n    while u < sz:\n        u = 2*u if st[2*u] >= r else 2*u + 1\n    out.append(str(u - sz + 1))\n    st[u] -= r\n    u >>= 1\n    while u:\n        a, b = st[2*u], st[2*u+1]\n        st[u] = a if a > b else b\n        u >>= 1\nprint(" ".join(out))\n`,
    genTests() {
      const rng = makeRng(1406);
      const sets = [[[3, 2, 4, 1, 5, 5, 2, 6], [4, 4, 7, 1, 1]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 20000 : rng.int(10, 400);
        const m = t === 10 ? 20000 : rng.int(10, 400);
        sets.push([Array.from({ length: n }, () => rng.int(1, 1000)), Array.from({ length: m }, () => rng.int(1, 800))]);
      }
      return sets.map(([h, rs]) => {
        let sz = 1;
        while (sz < h.length) sz <<= 1;
        const st = new Int32Array(2 * sz);
        for (let i = 0; i < h.length; i++) st[sz + i] = h[i];
        for (let i = sz - 1; i >= 1; i--) st[i] = Math.max(st[2 * i], st[2 * i + 1]);
        const out = rs.map((r) => {
          if (st[1] < r) return 0;
          let u = 1;
          while (u < sz) u = st[2 * u] >= r ? 2 * u : 2 * u + 1;
          const idx = u - sz + 1;
          st[u] -= r;
          for (u >>= 1; u >= 1; u >>= 1) st[u] = Math.max(st[2 * u], st[2 * u + 1]);
          return idx;
        });
        return { input: `${h.length} ${rs.length}\n${h.join(' ')}\n${rs.join(' ')}\n`, output: out.join(' ') + '\n' };
      });
    },
  },
  {
    code: 'ST07',
    title: 'Xóa phần tử thứ K động (List Removals - Order Statistic BIT)',
    topic_slug: 'segment-tree-bit',
    difficulty: 4,
    week: 7,
    is_required: false,
    tags: ['Fenwick Binary Lifting', 'Segment Tree'],
    source_name: 'CSES Problem Set – List Removals (1749)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1749',
    statement_md: `Cho danh sách gồm $n$ số nguyên $x_1, \\dots, x_n$. Thực hiện $n$ bước: ở bước thứ $i$, xóa và in ra phần tử đang đứng ở vị trí thứ $p_i$ trong danh sách hiện tại.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên $x_1, \\dots, x_n$. Dòng 3: $n$ vị trí $p_1, \\dots, p_n$.',
    output_format: 'Một dòng gồm $n$ phần tử theo thứ tự bị lấy ra.',
    constraints_text: '1 ≤ n ≤ 10^5; 1 ≤ x_i ≤ 10^9',
    samples: [{ input: '5\n2 6 1 4 2\n3 1 3 1 1', output: '1 2 2 6 4' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<int> a(n+1), bit(n+1,0); for(int i=1;i<=n;i++){ cin>>a[i]; bit[i]+=1; int j=i+(i&-i); if(j<=n) bit[j]+=bit[i]; } auto add=[&](int i,int d){ for(;i<=n;i+=i&-i) bit[i]+=d; }; for(int q=0;q<n;q++){ int k; cin>>k; int pos=0; for(int b=1<<17;b>0;b>>=1) if(pos+b<=n && bit[pos+b]<k){ pos+=b; k-=bit[pos]; } pos++; add(pos,-1); cout<<(q?" ":"")<<a[pos]; } cout<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\na = [0] + data[1:1+n]\np_list = data[1+n:]\nbit = [0] * (n + 1)\nfor i in range(1, n + 1):\n    bit[i] += 1\n    j = i + (i & -i)\n    if j <= n: bit[j] += bit[i]\nhi_bit = 1 << (n.bit_length() - 1)\nout = []\nfor k in p_list:\n    pos = 0\n    b = hi_bit\n    while b > 0:\n        np = pos + b\n        if np <= n and bit[np] < k:\n            pos = np\n            k -= bit[np]\n        b >>= 1\n    pos += 1\n    out.append(str(a[pos]))\n    idx = pos\n    while idx <= n:\n        bit[idx] -= 1\n        idx += idx & -idx\nprint(" ".join(out))\n`,
    genTests() {
      const rng = makeRng(1407);
      const sets = [[[2, 6, 1, 4, 2], [3, 1, 3, 1, 1]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 20000 : rng.int(5, 400);
        const a = Array.from({ length: n }, () => rng.int(1, 100000));
        const ps = Array.from({ length: n }, (_, i) => rng.int(1, n - i));
        sets.push([a, ps]);
      }
      return sets.map(([a, ps]) => {
        const n = a.length;
        const bit = new Int32Array(n + 1);
        for (let i = 1; i <= n; i++) { bit[i] += 1; const j = i + (i & -i); if (j <= n) bit[j] += bit[i]; }
        const hi = 1 << (31 - Math.clz32(n));
        const out = ps.map((k0) => {
          let k = k0, pos = 0;
          for (let b = hi; b > 0; b >>= 1) if (pos + b <= n && bit[pos + b] < k) { pos += b; k -= bit[pos]; }
          pos++;
          for (let idx = pos; idx <= n; idx += idx & -idx) bit[idx]--;
          return a[pos - 1];
        });
        return { input: `${n}\n${a.join(' ')}\n${ps.join(' ')}\n`, output: out.join(' ') + '\n' };
      });
    },
  },
  {
    code: 'ST08',
    title: 'Cộng đoạn, Gán đoạn & Tổng đoạn (Lazy Propagation)',
    topic_slug: 'segment-tree-bit',
    difficulty: 5,
    week: 7,
    is_required: false,
    tags: ['Segment Tree', 'Lazy Propagation'],
    source_name: 'CSES Problem Set – Range Updates and Sums (1735)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1735',
    statement_md: `Cho mảng $n$ số nguyên dương và $q$ truy vấn thuộc 3 loại:\n- \`1 a b x\`: cộng thêm $x$ vào mọi phần tử thuộc $[a, b]$.\n- \`2 a b x\`: gán mọi phần tử thuộc $[a, b]$ bằng $x$.\n- \`3 a b\`: tính tổng các phần tử thuộc $[a, b]$.`,
    input_format: 'Dòng 1: $n, q$. Dòng 2: $n$ số nguyên dương. $q$ dòng sau mô tả truy vấn.',
    output_format: 'In kết quả mọi truy vấn loại 3.',
    constraints_text: '1 ≤ n, q ≤ 6·10^4; 1 ≤ x_i, x ≤ 10^6',
    samples: [{ input: '6 5\n2 3 1 1 5 3\n3 3 5\n1 2 4 2\n3 3 5\n2 2 4 5\n3 3 5', output: '7\n11\n15' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nstruct Seg {\n  int n; vector<long long> st, addv, setv; vector<bool> hset;\n  Seg(int n): n(n), st(4*n+5,0), addv(4*n+5,0), setv(4*n+5,0), hset(4*n+5,false) {}\n  void applySet(int p,int l,int r,long long v){ st[p]=v*(r-l+1); setv[p]=v; addv[p]=0; hset[p]=true; }\n  void applyAdd(int p,int l,int r,long long v){ st[p]+=v*(r-l+1); if(hset[p]) setv[p]+=v; else addv[p]+=v; }\n  void push(int p,int l,int r){ int m=(l+r)/2; if(hset[p]){ applySet(2*p,l,m,setv[p]); applySet(2*p+1,m+1,r,setv[p]); hset[p]=false; } if(addv[p]){ applyAdd(2*p,l,m,addv[p]); applyAdd(2*p+1,m+1,r,addv[p]); addv[p]=0; } }\n  void build(int p,int l,int r,const vector<long long>& a){ if(l==r){ st[p]=a[l]; return; } int m=(l+r)/2; build(2*p,l,m,a); build(2*p+1,m+1,r,a); st[p]=st[2*p]+st[2*p+1]; }\n  void upd(int p,int l,int r,int ql,int qr,long long v,int tp){ if(ql<=l&&r<=qr){ if(tp==2) applySet(p,l,r,v); else applyAdd(p,l,r,v); return; } push(p,l,r); int m=(l+r)/2; if(ql<=m) upd(2*p,l,m,ql,qr,v,tp); if(qr>m) upd(2*p+1,m+1,r,ql,qr,v,tp); st[p]=st[2*p]+st[2*p+1]; }\n  long long qry(int p,int l,int r,int ql,int qr){ if(ql<=l&&r<=qr) return st[p]; push(p,l,r); int m=(l+r)/2; long long s=0; if(ql<=m) s+=qry(2*p,l,m,ql,qr); if(qr>m) s+=qry(2*p+1,m+1,r,ql,qr); return s; }\n};\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,q; cin>>n>>q; vector<long long> a(n+1); for(int i=1;i<=n;i++) cin>>a[i]; Seg seg(n); seg.build(1,1,n,a); while(q--){ int t,l,r; cin>>t>>l>>r; if(t==3) cout<<seg.qry(1,1,n,l,r)<<"\\n"; else { long long x; cin>>x; seg.upd(1,1,n,l,r,x,t); } } }`,
    solution_py: `import sys\nsys.setrecursionlimit(300000)\ndata = list(map(int, sys.stdin.read().split()))\nn, q = data[0], data[1]\na = [0] + data[2:2+n]\nst = [0] * (4 * n + 5)\naddv = [0] * (4 * n + 5)\nsetv = [0] * (4 * n + 5)\nhset = [False] * (4 * n + 5)\ndef build(p, l, r):\n    if l == r:\n        st[p] = a[l]\n        return\n    m = (l + r) >> 1\n    build(2*p, l, m); build(2*p+1, m+1, r)\n    st[p] = st[2*p] + st[2*p+1]\ndef apply_set(p, l, r, v):\n    st[p] = v * (r - l + 1); setv[p] = v; addv[p] = 0; hset[p] = True\ndef apply_add(p, l, r, v):\n    st[p] += v * (r - l + 1)\n    if hset[p]: setv[p] += v\n    else: addv[p] += v\ndef push(p, l, r):\n    m = (l + r) >> 1\n    if hset[p]:\n        apply_set(2*p, l, m, setv[p]); apply_set(2*p+1, m+1, r, setv[p])\n        hset[p] = False\n    if addv[p]:\n        apply_add(2*p, l, m, addv[p]); apply_add(2*p+1, m+1, r, addv[p])\n        addv[p] = 0\ndef upd(p, l, r, ql, qr, v, tp):\n    if ql <= l and r <= qr:\n        if tp == 2: apply_set(p, l, r, v)\n        else: apply_add(p, l, r, v)\n        return\n    push(p, l, r)\n    m = (l + r) >> 1\n    if ql <= m: upd(2*p, l, m, ql, qr, v, tp)\n    if qr > m: upd(2*p+1, m+1, r, ql, qr, v, tp)\n    st[p] = st[2*p] + st[2*p+1]\ndef qry(p, l, r, ql, qr):\n    if ql <= l and r <= qr: return st[p]\n    push(p, l, r)\n    m = (l + r) >> 1\n    s = 0\n    if ql <= m: s += qry(2*p, l, m, ql, qr)\n    if qr > m: s += qry(2*p+1, m+1, r, ql, qr)\n    return s\nbuild(1, 1, n)\nout = []\nidx = 2 + n\nfor _ in range(q):\n    t = data[idx]; l = data[idx+1]; r = data[idx+2]\n    if t == 3:\n        idx += 3\n        out.append(str(qry(1, 1, n, l, r)))\n    else:\n        x = data[idx+3]; idx += 4\n        upd(1, 1, n, l, r, x, t)\nprint("\\n".join(out))\n`,
    time_limit_ms: 2500,
    genTests() {
      const rng = makeRng(1408);
      const sets = [[[2, 3, 1, 1, 5, 3], [[3, 3, 5], [1, 2, 4, 2], [3, 3, 5], [2, 2, 4, 5], [3, 3, 5]]]];
      for (let t = 0; t < 11; t++) {
        const n = t === 10 ? 8000 : rng.int(10, 250);
        const q = t === 10 ? 8000 : rng.int(15, 300);
        const arr = Array.from({ length: n }, () => rng.int(1, 1000));
        const qs = Array.from({ length: q }, (_, i) => {
          const l = rng.int(1, n), r = rng.int(1, n);
          const a = Math.min(l, r), b = Math.max(l, r);
          if (i % 3 === 2 || i === q - 1) return [3, a, b];
          return [rng.int(1, 2), a, b, rng.int(1, 1000)];
        });
        sets.push([arr, qs]);
      }
      return sets.map(([arr, qs]) => {
        const n = arr.length;
        const st = Array(4 * n + 5).fill(0n), addv = Array(4 * n + 5).fill(0n), setv = Array(4 * n + 5).fill(0n);
        const hset = new Uint8Array(4 * n + 5);
        const build = (p, l, r) => {
          if (l === r) { st[p] = BigInt(arr[l - 1]); return; }
          const m = (l + r) >> 1;
          build(2 * p, l, m); build(2 * p + 1, m + 1, r);
          st[p] = st[2 * p] + st[2 * p + 1];
        };
        const appSet = (p, l, r, v) => { st[p] = v * BigInt(r - l + 1); setv[p] = v; addv[p] = 0n; hset[p] = 1; };
        const appAdd = (p, l, r, v) => { st[p] += v * BigInt(r - l + 1); if (hset[p]) setv[p] += v; else addv[p] += v; };
        const push = (p, l, r) => {
          const m = (l + r) >> 1;
          if (hset[p]) { appSet(2 * p, l, m, setv[p]); appSet(2 * p + 1, m + 1, r, setv[p]); hset[p] = 0; }
          if (addv[p] !== 0n) { appAdd(2 * p, l, m, addv[p]); appAdd(2 * p + 1, m + 1, r, addv[p]); addv[p] = 0n; }
        };
        const upd = (p, l, r, ql, qr, v, tp) => {
          if (ql <= l && r <= qr) { if (tp === 2) appSet(p, l, r, v); else appAdd(p, l, r, v); return; }
          push(p, l, r);
          const m = (l + r) >> 1;
          if (ql <= m) upd(2 * p, l, m, ql, qr, v, tp);
          if (qr > m) upd(2 * p + 1, m + 1, r, ql, qr, v, tp);
          st[p] = st[2 * p] + st[2 * p + 1];
        };
        const qry = (p, l, r, ql, qr) => {
          if (ql <= l && r <= qr) return st[p];
          push(p, l, r);
          const m = (l + r) >> 1;
          let s = 0n;
          if (ql <= m) s += qry(2 * p, l, m, ql, qr);
          if (qr > m) s += qry(2 * p + 1, m + 1, r, ql, qr);
          return s;
        };
        build(1, 1, n);
        const out = [];
        for (const q of qs) {
          if (q[0] === 3) out.push(qry(1, 1, n, q[1], q[2]).toString());
          else upd(1, 1, n, q[1], q[2], BigInt(q[3]), q[0]);
        }
        return { input: `${n} ${qs.length}\n${arr.join(' ')}\n` + qs.map((q) => q.join(' ')).join('\n') + '\n', output: out.join('\n') + '\n' };
      });
    },
  },
];
