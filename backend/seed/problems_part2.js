const { makeRng } = require('./rng');

// Helper fixes NT05 python solution cleanly
module.exports.patchNT05Py = `import sys
MOD = 10**9 + 7
data = sys.stdin.read().split()
n = int(data[0])
out = []
idx = 1
for _ in range(n):
    a = int(data[idx]); b = int(data[idx+1]); c = int(data[idx+2]); idx += 3
    if b == 0 and c == 0:
        out.append(str(a % MOD if a > 0 else 0))
    elif b == 0 and c > 0:
        out.append("1")
    elif a % MOD == 0:
        out.append("0")
    else:
        e = pow(b, c, MOD - 1)
        out.append(str(pow(a, e, MOD)))
print("\\n".join(out))
`;

module.exports.patchNT05Cpp = `#include <bits/stdc++.h>
using namespace std;
const long long MOD = 1e9 + 7;
long long pw(long long a, long long b, long long m) {
    long long r = 1; a %= m;
    while (b > 0) { if (b & 1) r = r * a % m; a = a * a % m; b >>= 1; }
    return r;
}
int main() {
    ios::sync_with_stdio(false); cin.tie(nullptr);
    int n; cin >> n;
    while (n--) {
        long long a, b, c; cin >> a >> b >> c;
        if (b == 0 && c == 0) cout << (a % MOD) << "\\n";
        else if (b == 0 && c > 0) cout << 1 << "\\n";
        else if (a % MOD == 0) cout << 0 << "\\n";
        else cout << pw(a, pw(b, c, MOD - 1), MOD) << "\\n";
    }
}`;

module.exports.problems = [
  // ================= TOPIC 3: XỬ LÝ XÂU =================
  {
    code: 'STR01',
    title: 'Viết tắt từ quá dài',
    topic_slug: 'xu-ly-xau',
    difficulty: 1,
    week: 1,
    is_required: true,
    tags: ['Xâu cơ bản'],
    source_name: 'Codeforces Beta Round 65 (Div. 2) – Problem A: Way Too Long Words',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/71/A',
    statement_md: `Một từ được gọi là **quá dài** nếu độ dài của nó **lớn hơn $10$ ký tự**. Mọi từ quá dài sẽ được viết tắt bằng: chữ cái đầu tiên + số lượng chữ cái nằm giữa + chữ cái cuối cùng (ví dụ \`localization\` viết tắt thành \`l10n\`). Từ có độ dài $\\le 10$ giữ nguyên.`,
    input_format: 'Dòng 1: số nguyên $n$. $n$ dòng sau, mỗi dòng một từ chỉ gồm chữ cái tiếng Anh viết thường.',
    output_format: 'In $n$ dòng tương ứng kết quả từng từ.',
    constraints_text: '1 ≤ n ≤ 100; 1 ≤ |s| ≤ 100',
    samples: [{ input: '4\nword\nlocalization\ninternationalization\npneumonoultramicroscopicsilicovolcanoconiosis', output: 'word\nl10n\ni18n\np43s' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int n; cin>>n; while(n--){ string s; cin>>s; if(s.size()>10) cout<<s.front()<<s.size()-2<<s.back()<<"\\n"; else cout<<s<<"\\n"; } }`,
    solution_py: `import sys\nwords = sys.stdin.read().split()[1:]\nprint("\\n".join(f"{w[0]}{len(w)-2}{w[-1]}" if len(w) > 10 else w for w in words))\n`,
    genTests() {
      const rng = makeRng(301);
      const sets = [['word', 'localization', 'internationalization', 'pneumonoultramicroscopicsilicovolcanoconiosis'], ['a', 'abcdefghij', 'abcdefghijk']];
      for (let t = 0; t < 10; t++) {
        sets.push(Array.from({ length: 30 }, () => rng.str(rng.int(1, 80))));
      }
      return sets.map((ws) => ({
        input: `${ws.length}\n${ws.join('\n')}\n`,
        output: ws.map((w) => (w.length > 10 ? `${w[0]}${w.length - 2}${w[w.length - 1]}` : w)).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'STR02',
    title: 'Đoạn ký tự giống nhau dài nhất',
    topic_slug: 'xu-ly-xau',
    difficulty: 1,
    week: 1,
    is_required: true,
    tags: ['Xâu', 'Duyệt tuyến tính'],
    source_name: 'CSES Problem Set – Repetitions (1069)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1069',
    statement_md: `Cho một chuỗi ADN chỉ gồm các ký tự \`A\`, \`C\`, \`G\`, \`T\`. Hãy tìm độ dài của **xâu con liên tiếp dài nhất** chứa toàn các ký tự giống hệt nhau.`,
    input_format: 'Một dòng chứa xâu ADN không rỗng.',
    output_format: 'Một số nguyên dương là độ dài lớn nhất tìm được.',
    constraints_text: '1 ≤ |S| ≤ 10^6',
    samples: [{ input: 'ATTCGGGA', output: '3', explanation: 'Đoạn GGG dài nhất có độ dài 3.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); string s; cin>>s; int cur=1, ans=1; for(size_t i=1;i<s.size();i++){ cur = (s[i]==s[i-1]) ? cur+1 : 1; ans = max(ans, cur); } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ns = sys.stdin.read().strip()\ncur = ans = 1\nfor i in range(1, len(s)):\n    cur = cur + 1 if s[i] == s[i-1] else 1\n    if cur > ans: ans = cur\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(302);
      const list = ['ATTCGGGA', 'A', 'AAAAAAAAAA', 'ACGTACGTACGT', 'CCCCGGGTTTTTAA'];
      for (let t = 0; t < 7; t++) list.push(rng.str(t === 6 ? 100000 : rng.int(50, 5000), 'ACGT'));
      return list.map((s) => {
        let cur = 1, ans = 1;
        for (let i = 1; i < s.length; i++) {
          cur = s[i] === s[i - 1] ? cur + 1 : 1;
          if (cur > ans) ans = cur;
        }
        return { input: `${s}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'STR03',
    title: 'Chuẩn hóa họ tên tiếng Việt không dấu',
    topic_slug: 'xu-ly-xau',
    difficulty: 2,
    week: 1,
    is_required: true,
    tags: ['Chuẩn hóa xâu', 'Tách từ'],
    source_name: 'Bài tự biên soạn, lấy cảm hứng từ dạng Chuẩn hóa xâu đề thi HSG Tin học cấp Tỉnh',
    source_platform: 'THPT Phong Điền',
    source_url: '',
    statement_md: `Cho một dòng văn bản biểu diễn họ tên có thể thừa khoảng trắng ở đầu, cuối, giữa các từ và chữ hoa/thường lộn xộn. Hãy chuẩn hóa xâu họ tên sao cho:\n- Các từ cách nhau đúng **1 dấu cách**, không có khoảng trắng thừa ở đầu và cuối.\n- Chữ cái đầu mỗi từ viết **HOA**, các chữ cái còn lại viết **thường**.`,
    input_format: 'Một dòng chứa xâu ký tự gồm chữ cái tiếng Anh và khoảng trắng (có ít nhất 1 chữ cái).',
    output_format: 'Xâu họ tên sau khi chuẩn hóa.',
    constraints_text: '1 ≤ |S| ≤ 10^5',
    samples: [{ input: '   nGuYeN   vAn    aN  ', output: 'Nguyen Van An' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ string w; bool first=true; while(cin>>w){ for(char &c:w) c=tolower((unsigned char)c); w[0]=toupper((unsigned char)w[0]); if(!first) cout<<" "; first=false; cout<<w; } cout<<"\\n"; }`,
    solution_py: `import sys\nwords = sys.stdin.read().split()\nprint(" ".join(w.capitalize() for w in words))\n`,
    genTests() {
      const inputs = [
        '   nGuYeN   vAn    aN  ',
        'tRaN tHi bInH',
        '   LE   HOANG   NAM   ',
        'pHaM',
        '  thpt   pHoNg   dIeN   hue  ',
        'a   b   c   d   e',
        'VO   NGUYEN   GIAP',
        '   hoang   minh   khang   lop   11a1  ',
        'dinh   tien   hoang',
        '   tRuOnG   cHuYeN   tIn   hOc  ',
        'z',
        '  lE  qUy  dOn  ',
      ];
      return inputs.map((inp) => {
        const out = inp.trim().split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        return { input: inp + '\n', output: out + '\n' };
      });
    },
  },
  {
    code: 'STR04',
    title: 'Sắp xếp thành xâu đối xứng',
    topic_slug: 'xu-ly-xau',
    difficulty: 2,
    week: 1,
    is_required: true,
    tags: ['Đếm tần suất', 'Palindrome'],
    source_name: 'CSES Problem Set – Palindrome Reorder (1755)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1755',
    statement_md: `Cho xâu $S$ gồm các chữ cái in hoa \`A\`–\`Z\`. Hãy sắp xếp lại các ký tự của $S$ để thu được **xâu đối xứng (palindrome) có thứ tự từ điển nhỏ nhất**. Nếu không thể tạo thành xâu đối xứng, in ra \`NO SOLUTION\`.`,
    input_format: 'Một dòng chứa xâu $S$ chỉ gồm các ký tự `A`–`Z`.',
    output_format: 'Xâu đối xứng thứ tự từ điển nhỏ nhất tạo được, hoặc `NO SOLUTION`.',
    constraints_text: '1 ≤ |S| ≤ 10^6',
    samples: [{ input: 'AAAACACBA', output: 'AAACBCAAA', explanation: 'Để từ điển nhỏ nhất, nửa đầu ưu tiên chữ cái nhỏ hơn xếp trước.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); string s; cin>>s; int cnt[26]={}; for(char c:s) cnt[c-'A']++; int odd=0, mid=-1; for(int i=0;i<26;i++) if(cnt[i]%2){ odd++; mid=i; } if(odd>1){ cout<<"NO SOLUTION\\n"; return 0; } string half=""; for(int i=0;i<26;i++) half.append(cnt[i]/2, char('A'+i)); string rev=half; reverse(rev.begin(), rev.end()); cout<<half<<(mid==-1?"":string(1,char('A'+mid)))<<rev<<"\\n"; }`,
    solution_py: `import sys\ns = sys.stdin.read().strip()\ncnt = [0]*26\nfor ch in s:\n    cnt[ord(ch)-65] += 1\nodds = [i for i in range(26) if cnt[i] % 2 == 1]\nif len(odds) > 1:\n    print("NO SOLUTION")\nelse:\n    half = "".join(chr(65+i)*(cnt[i]//2) for i in range(26))\n    mid = chr(65+odds[0]) if odds else ""\n    print(half + mid + half[::-1])\n`,
    genTests() {
      const rng = makeRng(304);
      const list = ['AAAACACBA', 'AB', 'A', 'AABBCC', 'AABBC', 'ZZZZZ', 'RACECAR', 'ABCDEF'];
      for (let t = 0; t < 4; t++) {
        const h = rng.str(t === 3 ? 40000 : 500, 'ABCDEFGH');
        list.push(h + (t % 2 === 0 ? 'Z' : '') + h.split('').reverse().join(''));
      }
      return list.map((s) => {
        const cnt = Array(26).fill(0);
        for (const ch of s) cnt[ch.charCodeAt(0) - 65]++;
        const odds = [];
        for (let i = 0; i < 26; i++) if (cnt[i] % 2 === 1) odds.push(i);
        if (odds.length > 1) return { input: `${s}\n`, output: 'NO SOLUTION\n' };
        let half = '';
        for (let i = 0; i < 26; i++) half += String.fromCharCode(65 + i).repeat(Math.floor(cnt[i] / 2));
        const mid = odds.length === 1 ? String.fromCharCode(65 + odds[0]) : '';
        return { input: `${s}\n`, output: half + mid + half.split('').reverse().join('') + '\n' };
      });
    },
  },
  {
    code: 'STR05',
    title: 'So khớp xâu mẫu (KMP / Z-Function)',
    topic_slug: 'xu-ly-xau',
    difficulty: 3,
    week: 7,
    is_required: true,
    tags: ['KMP', 'Rolling Hash', 'Z-function'],
    source_name: 'CSES Problem Set – String Matching (1753)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1753',
    statement_md: `Cho xâu văn bản $S$ và xâu mẫu $P$. Hãy đếm số lần xâu mẫu $P$ xuất hiện như một xâu con liên tiếp trong $S$ (các lần xuất hiện được phép chồng lấp nhau).`,
    input_format: 'Dòng 1: xâu $S$. Dòng 2: xâu $P$. Cả hai chỉ gồm chữ cái thường `a`–`z`.',
    output_format: 'Một số nguyên là số vị trí xuất hiện của $P$ trong $S$.',
    constraints_text: '1 ≤ |S|, |P| ≤ 10^6',
    samples: [{ input: 'saippuakauppias\npp', output: '2', explanation: 'pp xuất hiện 2 lần tại vị trí 4 và 12.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); string s,p; cin>>s>>p; string t = p + "#" + s; int n=t.size(); vector<int> pi(n,0); int ans=0; for(int i=1;i<n;i++){ int j=pi[i-1]; while(j>0 && t[i]!=t[j]) j=pi[j-1]; if(t[i]==t[j]) j++; pi[i]=j; if(pi[i]==(int)p.size()) ans++; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\ns, p = sys.stdin.read().split()\nt = p + "#" + s\nn = len(t)\npi = [0] * n\nm = len(p)\nans = 0\nfor i in range(1, n):\n    j = pi[i - 1]\n    while j > 0 and t[i] != t[j]:\n        j = pi[j - 1]\n    if t[i] == t[j]:\n        j += 1\n    pi[i] = j\n    if j == m:\n        ans += 1\nprint(ans)\n`,
    genTests() {
      const rng = makeRng(305);
      const pairs = [
        ['saippuakauppias', 'pp'],
        ['aaaaa', 'aa'],
        ['abc', 'abcd'],
        ['ababababab', 'aba'],
        ['a'.repeat(50000), 'a'.repeat(25000)],
      ];
      for (let t = 0; t < 7; t++) {
        const pat = rng.str(rng.int(2, 6), 'ab');
        const txt = rng.str(t === 6 ? 60000 : 1000, 'ab');
        pairs.push([txt, pat]);
      }
      return pairs.map(([s, p]) => {
        const t = p + '#' + s;
        const pi = new Int32Array(t.length);
        let ans = 0;
        for (let i = 1; i < t.length; i++) {
          let j = pi[i - 1];
          while (j > 0 && t[i] !== t[j]) j = pi[j - 1];
          if (t[i] === t[j]) j++;
          pi[i] = j;
          if (j === p.length) ans++;
        }
        return { input: `${s}\n${p}\n`, output: `${ans}\n` };
      });
    },
  },
  {
    code: 'STR06',
    title: 'Tìm mọi độ dài Border của xâu',
    topic_slug: 'xu-ly-xau',
    difficulty: 3,
    week: 7,
    is_required: true,
    tags: ['KMP', 'Hash'],
    source_name: 'CSES Problem Set – Finding Borders (1732)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1732',
    statement_md: `Một **border** của xâu $S$ là một xâu con thực sự (độ dài $< |S|$) vừa là **tiền tố** vừa là **hậu tố** của $S$. Hãy liệt kê tất cả các độ dài border của $S$ theo thứ tự tăng dần.`,
    input_format: 'Một dòng chứa xâu $S$ gồm các chữ cái `a`–`z`.',
    output_format: 'In trên một dòng các độ dài border theo thứ tự tăng dần (nếu không có thì để dòng trống).',
    constraints_text: '1 ≤ |S| ≤ 10^6',
    samples: [{ input: 'abcababcab', output: '2 5', explanation: 'ab (độ dài 2) và abcab (độ dài 5) đều vừa là tiền tố vừa là hậu tố.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); string s; cin>>s; int n=s.size(); vector<int> pi(n,0); for(int i=1;i<n;i++){ int j=pi[i-1]; while(j>0 && s[i]!=s[j]) j=pi[j-1]; if(s[i]==s[j]) j++; pi[i]=j; } vector<int> res; for(int k=pi[n-1]; k>0; k=pi[k-1]) res.push_back(k); reverse(res.begin(), res.end()); for(size_t i=0;i<res.size();i++) cout<<(i?" ":"")<<res[i]; cout<<"\\n"; }`,
    solution_py: `import sys\ns = sys.stdin.read().strip()\nn = len(s)\npi = [0]*n\nfor i in range(1, n):\n    j = pi[i-1]\n    while j > 0 and s[i] != s[j]:\n        j = pi[j-1]\n    if s[i] == s[j]:\n        j += 1\n    pi[i] = j\nres = []\nk = pi[-1]\nwhile k > 0:\n    res.append(k)\n    k = pi[k-1]\nres.reverse()\nprint(" ".join(map(str, res)))\n`,
    genTests() {
      const rng = makeRng(306);
      const list = ['abcababcab', 'aaaaaa', 'abcdef', 'aba', 'abababab', 'z', 'aabaaabaaab'];
      for (let t = 0; t < 5; t++) {
        const base = rng.str(rng.int(3, 15), 'abc');
        list.push(base.repeat(t === 4 ? 3000 : 25));
      }
      return list.map((s) => {
        const n = s.length;
        const pi = new Int32Array(n);
        for (let i = 1; i < n; i++) {
          let j = pi[i - 1];
          while (j > 0 && s[i] !== s[j]) j = pi[j - 1];
          if (s[i] === s[j]) j++;
          pi[i] = j;
        }
        const res = [];
        for (let k = pi[n - 1]; k > 0; k = pi[k - 1]) res.push(k);
        res.reverse();
        return { input: `${s}\n`, output: res.join(' ') + '\n' };
      });
    },
  },
  {
    code: 'STR07',
    title: 'Tìm tất cả độ dài chu kỳ của xâu (Z-Function)',
    topic_slug: 'xu-ly-xau',
    difficulty: 4,
    week: 7,
    is_required: false,
    tags: ['Z-function', 'Chu kỳ xâu'],
    source_name: 'CSES Problem Set – Finding Periods (1733)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1733',
    statement_md: `Độ dài $p$ ($1 \\le p \\le |S|$) được gọi là một **độ dài chu kỳ** của xâu $S$ nếu với mọi $0 \\le i < |S| - p$, ta đều có $S[i] = S[i + p]$. Hãy tìm tất cả độ dài chu kỳ của $S$ theo thứ tự tăng dần.`,
    input_format: 'Một dòng chứa xâu $S$ gồm chữ cái thường `a`–`z`.',
    output_format: 'In các độ dài chu kỳ cách nhau bởi dấu cách theo thứ tự tăng dần.',
    constraints_text: '1 ≤ |S| ≤ 10^6',
    samples: [{ input: 'abcabca', output: '3 6 7', explanation: 'Chu kỳ "abc" (3), "abcabc" (6) và chính xâu đó (7).' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); string s; cin>>s; int n=s.size(); vector<int> z(n,0); int l=0,r=0; for(int i=1;i<n;i++){ if(i<=r) z[i]=min(r-i+1,z[i-l]); while(i+z[i]<n && s[z[i]]==s[i+z[i]]) z[i]++; if(i+z[i]-1>r){ l=i; r=i+z[i]-1; } } vector<int> ans; for(int i=1;i<n;i++) if(i+z[i]==n) ans.push_back(i); ans.push_back(n); for(size_t i=0;i<ans.size();i++) cout<<(i?" ":"")<<ans[i]; cout<<"\\n"; }`,
    solution_py: `import sys\ns = sys.stdin.read().strip()\nn = len(s)\nz = [0]*n\nl = r = 0\nfor i in range(1, n):\n    if i <= r:\n        z[i] = min(r - i + 1, z[i - l])\n    while i + z[i] < n and s[z[i]] == s[i + z[i]]:\n        z[i] += 1\n    if i + z[i] - 1 > r:\n        l, r = i, i + z[i] - 1\nans = [i for i in range(1, n) if i + z[i] == n] + [n]\nprint(" ".join(map(str, ans)))\n`,
    genTests() {
      const rng = makeRng(307);
      const list = ['abcabca', 'aaaa', 'abcdef', 'abaabaab', 'z', 'ababab'];
      for (let t = 0; t < 6; t++) {
        const p = rng.str(rng.int(2, 12), 'abc');
        list.push((p.repeat(t === 5 ? 4000 : 30)).slice(0, t === 5 ? 40000 : 123));
      }
      return list.map((s) => {
        const n = s.length;
        const z = new Int32Array(n);
        let l = 0, r = 0;
        for (let i = 1; i < n; i++) {
          if (i <= r) z[i] = Math.min(r - i + 1, z[i - l]);
          while (i + z[i] < n && s[z[i]] === s[i + z[i]]) z[i]++;
          if (i + z[i] - 1 > r) { l = i; r = i + z[i] - 1; }
        }
        const ans = [];
        for (let i = 1; i < n; i++) if (i + z[i] === n) ans.push(i);
        ans.push(n);
        return { input: `${s}\n`, output: ans.join(' ') + '\n' };
      });
    },
  },
  {
    code: 'STR08',
    title: 'Xâu con đối xứng dài nhất (Manacher)',
    topic_slug: 'xu-ly-xau',
    difficulty: 5,
    week: 7,
    is_required: false,
    tags: ['Manacher', 'Rolling Hash'],
    source_name: 'CSES Problem Set – Longest Palindrome (1111)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1111',
    statement_md: `Cho xâu $S$ độ dài $n$. Hãy tìm **độ dài của xâu con liên tiếp đối xứng dài nhất** nằm trong $S$.`,
    input_format: 'Một dòng chứa xâu $S$ gồm chữ cái `a`–`z`.',
    output_format: 'Một số nguyên dương là độ dài xâu con đối xứng dài nhất.',
    constraints_text: '1 ≤ |S| ≤ 10^6',
    samples: [{ input: 'aybabtu', output: '3', explanation: 'Xâu con đối xứng dài nhất là "bab" có độ dài 3.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); string s; cin>>s; string t="#"; for(char c:s){ t+=c; t+="#"; } int m=t.size(), l=0, r=-1, best=1; vector<int> p(m,0); for(int i=0;i<m;i++){ int k=(i>r)?1:min(p[l+r-i], r-i+1); while(0<=i-k && i+k<m && t[i-k]==t[i+k]) k++; p[i]=k--; if(i+k>r){ l=i-k; r=i+k; } best=max(best, p[i]-1); } cout<<best<<"\\n"; }`,
    solution_py: `import sys\ns = sys.stdin.read().strip()\nt = "#" + "#".join(s) + "#"\nm = len(t)\np = [0] * m\nl, r, best = 0, -1, 1\nfor i in range(m):\n    k = 1 if i > r else min(p[l + r - i], r - i + 1)\n    while 0 <= i - k and i + k < m and t[i - k] == t[i + k]:\n        k += 1\n    p[i] = k\n    if k - 1 > best:\n        best = k - 1\n    k -= 1\n    if i + k > r:\n        l, r = i - k, i + k\nprint(best)\n`,
    genTests() {
      const rng = makeRng(308);
      const list = ['aybabtu', 'a', 'abacaba', 'cbbd', 'aaaaaaa', 'abcdefg'];
      for (let t = 0; t < 6; t++) {
        const left = rng.str(200, 'abcd');
        const pal = rng.str(t === 5 ? 15000 : 400, 'abc');
        list.push(left + pal + pal.split('').reverse().join('') + rng.str(200, 'abcd'));
      }
      return list.map((s) => {
        const t = '#' + s.split('').join('#') + '#';
        const m = t.length;
        const p = new Int32Array(m);
        let l = 0, r = -1, best = 1;
        for (let i = 0; i < m; i++) {
          let k = i > r ? 1 : Math.min(p[l + r - i], r - i + 1);
          while (i - k >= 0 && i + k < m && t[i - k] === t[i + k]) k++;
          p[i] = k;
          if (k - 1 > best) best = k - 1;
          k--;
          if (i + k > r) { l = i - k; r = i + k; }
        }
        return { input: `${s}\n`, output: `${best}\n` };
      });
    },
  },

  // ================= TOPIC 4: MẢNG 1D, 2D & MA TRẬN =================
  {
    code: 'ARR01',
    title: 'Tìm số còn thiếu',
    topic_slug: 'mang-ma-tran',
    difficulty: 1,
    week: 1,
    is_required: true,
    tags: ['Mảng 1 chiều', 'Toán'],
    source_name: 'CSES Problem Set – Missing Number (1083)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1083',
    statement_md: `Bạn được cho tất cả các số từ $1, 2, \\dots, n$ ngoại trừ đúng **một số**. Hãy tìm số còn thiếu đó.`,
    input_format: 'Dòng 1: số nguyên $n$. Dòng 2: $n - 1$ số nguyên đôi một phân biệt thuộc $[1, n]$.',
    output_format: 'Số nguyên duy nhất bị thiếu.',
    constraints_text: '2 ≤ n ≤ 2·10^5',
    samples: [{ input: '5\n2 3 1 5', output: '4' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); long long n, x, s=0; cin>>n; for(int i=0;i<n-1;i++){ cin>>x; s+=x; } cout<<n*(n+1)/2 - s<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nprint(n * (n + 1) // 2 - sum(data[1:]))\n`,
    genTests() {
      const rng = makeRng(401);
      const cases = [[5, 4], [2, 1], [2, 2], [10, 7], [10, 10]];
      for (let t = 0; t < 7; t++) {
        const n = t === 6 ? 50000 : rng.int(50, 2000);
        cases.push([n, rng.int(1, n)]);
      }
      return cases.map(([n, miss]) => {
        const arr = [];
        for (let i = 1; i <= n; i++) if (i !== miss) arr.push(i);
        const shuf = rng.shuffle(arr);
        return { input: `${n}\n${shuf.join(' ')}\n`, output: `${miss}\n` };
      });
    },
  },
  {
    code: 'ARR02',
    title: 'Đội hình giải đấu (Team)',
    topic_slug: 'mang-ma-tran',
    difficulty: 1,
    week: 1,
    is_required: true,
    tags: ['Mảng 2 chiều', 'Đếm'],
    source_name: 'Codeforces Round 143 (Div. 2) – Problem A: Team',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/231/A',
    statement_md: `Đội tuyển gồm $3$ học sinh cùng thi lập trình với $n$ bài toán. Với mỗi bài, từng thành viên cho biết mình có chắc chắn giải được hay không ($1$ là chắc chắn, $0$ là không). Đội quyết định nộp bài nếu có **ít nhất $2$ thành viên** chắc chắn.\n\nHãy đếm tổng số bài đội sẽ nộp.`,
    input_format: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng 3 số nguyên thuộc `{0, 1}`.',
    output_format: 'Số lượng bài đội giải được.',
    constraints_text: '1 ≤ n ≤ 1000',
    samples: [{ input: '3\n1 1 0\n1 1 1\n1 0 0', output: '2' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int n,a,b,c,ans=0; cin>>n; while(n--){ cin>>a>>b>>c; if(a+b+c>=2) ans++; } cout<<ans<<"\\n"; }`,
    solution_py: `import sys\nlines = sys.stdin.read().splitlines()[1:]\nprint(sum(1 for l in lines if sum(map(int, l.split())) >= 2))\n`,
    genTests() {
      const rng = makeRng(402);
      const tests = [[[1, 1, 0], [1, 1, 1], [1, 0, 0]], [[0, 0, 0]], [[1, 1, 1]]];
      for (let t = 0; t < 9; t++) {
        const n = rng.int(10, 1000);
        tests.push(Array.from({ length: n }, () => [rng.int(0, 1), rng.int(0, 1), rng.int(0, 1)]));
      }
      return tests.map((rows) => ({
        input: `${rows.length}\n` + rows.map((r) => r.join(' ')).join('\n') + '\n',
        output: `${rows.filter((r) => r[0] + r[1] + r[2] >= 2).length}\n`,
      }));
    },
  },
  {
    code: 'ARR03',
    title: 'Ma trận đẹp (Beautiful Matrix)',
    topic_slug: 'mang-ma-tran',
    difficulty: 1,
    week: 1,
    is_required: true,
    tags: ['Ma trận', 'Khoảng cách Manhattan'],
    source_name: 'Codeforces Round 161 (Div. 2) – Problem A: Beautiful Matrix',
    source_platform: 'Codeforces',
    source_url: 'https://codeforces.com/problemset/problem/263/A',
    statement_md: `Cho ma trận kích thước $5 \\times 5$ gồm $24$ số $0$ và đúng $1$ số $1$. Mỗi bước được phép đổi chỗ hai hàng kề nhau hoặc hai cột kề nhau. Tính số bước ít nhất để đưa số $1$ về tâm ma trận (hàng $3$, cột $3$).`,
    input_format: '5 dòng, mỗi dòng 5 số nguyên (24 số 0 và 1 số 1).',
    output_format: 'Số bước tối thiểu.',
    constraints_text: 'Kích thước cố định 5 × 5',
    samples: [{ input: '0 0 0 0 0\n0 0 0 0 1\n0 0 0 0 0\n0 0 0 0 0\n0 0 0 0 0', output: '3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ for(int i=1;i<=5;i++) for(int j=1;j<=5;j++){ int x; cin>>x; if(x==1) cout<<abs(i-3)+abs(j-3)<<"\\n"; } }`,
    solution_py: `for i in range(5):\n    row = list(map(int, input().split()))\n    if 1 in row:\n        print(abs(i - 2) + abs(row.index(1) - 2))\n`,
    genTests() {
      const coords = [[1, 4], [0, 0], [2, 2], [4, 4], [0, 4], [4, 0], [1, 1], [3, 2], [2, 0], [0, 2], [3, 4], [4, 1]];
      return coords.map(([r, c]) => {
        const grid = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (__, j) => (i === r && j === c ? 1 : 0)));
        return {
          input: grid.map((row) => row.join(' ')).join('\n') + '\n',
          output: `${Math.abs(r - 2) + Math.abs(c - 2)}\n`,
        };
      });
    },
  },
  {
    code: 'ARR04',
    title: 'Xoay ma trận 90 độ theo chiều kim đồng hồ',
    topic_slug: 'mang-ma-tran',
    difficulty: 2,
    week: 1,
    is_required: true,
    tags: ['Ma trận 2D', 'Biến đổi tọa độ'],
    source_name: 'AtCoder Beginner Contest 036 – Problem B: Rotate (mở rộng số nguyên)',
    source_platform: 'AtCoder',
    source_url: 'https://atcoder.jp/contests/abc036/tasks/abc036_b',
    statement_md: `Cho ma trận nguyên $A$ kích thước $n \\times m$. Hãy in ra ma trận kích thước $m \\times n$ thu được sau khi xoay $A$ một góc $90^\\circ$ **theo chiều kim đồng hồ**.`,
    input_format: 'Dòng 1: hai số nguyên dương $n, m$. $n$ dòng sau, mỗi dòng $m$ số nguyên.',
    output_format: 'Gồm $m$ dòng, mỗi dòng $n$ số nguyên cách nhau bởi dấu cách.',
    constraints_text: '1 ≤ n, m ≤ 500; |A_{i,j}| ≤ 10^9',
    samples: [{ input: '2 3\n1 2 3\n4 5 6', output: '4 1\n5 2\n6 3' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<vector<long long>> a(n, vector<long long>(m)); for(int i=0;i<n;i++) for(int j=0;j<m;j++) cin>>a[i][j]; for(int j=0;j<m;j++){ for(int i=n-1;i>=0;i--) cout<<a[i][j]<<(i==0?"":" "); cout<<"\\n"; } }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\ng = [data[2 + i*m : 2 + (i+1)*m] for i in range(n)]\nout = []\nfor j in range(m):\n    out.append(" ".join(str(g[i][j]) for i in range(n - 1, -1, -1)))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(404);
      const grids = [[[1, 2, 3], [4, 5, 6]], [[42]], [[1, 2], [3, 4]]];
      for (let t = 0; t < 9; t++) {
        const n = rng.int(2, 60), m = rng.int(2, 60);
        grids.push(Array.from({ length: n }, () => Array.from({ length: m }, () => rng.int(-1000, 1000))));
      }
      return grids.map((g) => {
        const n = g.length, m = g[0].length;
        const rot = [];
        for (let j = 0; j < m; j++) {
          const row = [];
          for (let i = n - 1; i >= 0; i--) row.push(g[i][j]);
          rot.push(row.join(' '));
        }
        return {
          input: `${n} ${m}\n` + g.map((r) => r.join(' ')).join('\n') + '\n',
          output: rot.join('\n') + '\n',
        };
      });
    },
  },
  {
    code: 'ARR05',
    title: 'Bảng xoắn ốc số (Number Spiral)',
    topic_slug: 'mang-ma-tran',
    difficulty: 3,
    week: 1,
    is_required: true,
    tags: ['Ma trận vô hạn', 'Quy luật'],
    source_name: 'CSES Problem Set – Number Spiral (1071)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1071',
    statement_md: `Một bảng lưới vô hạn được điền các số nguyên dương $1, 2, 3, \\dots$ theo lớp vỏ chữ L từ ô $(1, 1)$:\n- Hàng 1: \`1 2 9 10 25 ...\`\n- Hàng 2: \`4 3 8 11 24 ...\`\n- Hàng 3: \`5 6 7 12 23 ...\`\n\nCho $t$ truy vấn $(y, x)$, hãy tìm số nằm ở hàng $y$, cột $x$.`,
    input_format: 'Dòng 1: $t$. $t$ dòng sau mỗi dòng chứa hai số nguyên dương $y, x$.',
    output_format: 'Gồm $t$ dòng là giá trị tại ô $(y, x)$.',
    constraints_text: '1 ≤ t ≤ 10^5; 1 ≤ y, x ≤ 10^9',
    samples: [{ input: '3\n2 3\n1 1\n4 2', output: '8\n1\n15' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int t; cin>>t; while(t--){ long long y,x; cin>>y>>x; long long z=max(y,x), z2=(z-1)*(z-1), ans; if(z%2==0){ ans = (y==z) ? z*z - x + 1 : z2 + y; } else { ans = (x==z) ? z*z - y + 1 : z2 + x; } cout<<ans<<"\\n"; } }`,
    solution_py: `import sys\ndata = sys.stdin.read().split()\nt = int(data[0])\nout = []\nidx = 1\nfor _ in range(t):\n    y = int(data[idx]); x = int(data[idx+1]); idx += 2\n    z = max(y, x)\n    z2 = (z - 1) * (z - 1)\n    if z % 2 == 0:\n        ans = z * z - x + 1 if y == z else z2 + y\n    else:\n        ans = z * z - y + 1 if x == z else z2 + x\n    out.append(str(ans))\nprint("\\n".join(out))\n`,
    genTests() {
      const rng = makeRng(405);
      const solve = (yv, xv) => {
        const y = BigInt(yv), x = BigInt(xv);
        const z = y > x ? y : x;
        const z2 = (z - 1n) * (z - 1n);
        if (z % 2n === 0n) return (y === z ? z * z - x + 1n : z2 + y).toString();
        return (x === z ? z * z - y + 1n : z2 + x).toString();
      };
      const sets = [[[2, 3], [1, 1], [4, 2]], [[1000000000, 1000000000], [1000000000, 1], [1, 1000000000]]];
      for (let t = 0; t < 10; t++) {
        const len = t === 9 ? 10000 : rng.int(20, 300);
        sets.push(Array.from({ length: len }, () => [rng.int(1, 1000000000), rng.int(1, 1000000000)]));
      }
      return sets.map((qs) => ({
        input: `${qs.length}\n` + qs.map(([y, x]) => `${y} ${x}`).join('\n') + '\n',
        output: qs.map(([y, x]) => solve(y, x)).join('\n') + '\n',
      }));
    },
  },
  {
    code: 'ARR06',
    title: 'Đoạn con liên tiếp có tổng lớn nhất (Kadane)',
    topic_slug: 'mang-ma-tran',
    difficulty: 3,
    week: 3,
    is_required: true,
    tags: ['Mảng 1 chiều', 'Kadane'],
    source_name: 'CSES Problem Set – Maximum Subarray Sum (1643)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/1643',
    statement_md: `Cho mảng gồm $n$ số nguyên (có thể âm hoặc dương). Tìm **tổng lớn nhất** của một đoạn con liên tiếp **không rỗng**.`,
    input_format: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên $x_1, \\dots, x_n$.',
    output_format: 'Tổng lớn nhất tìm được.',
    constraints_text: '1 ≤ n ≤ 2·10^5; -10^9 ≤ x_i ≤ 10^9',
    samples: [{ input: '8\n-1 3 -2 5 3 -5 2 2', output: '9', explanation: 'Đoạn [3, -2, 5, 3] có tổng bằng 9.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; long long cur=-4e18, best=-4e18, x; for(int i=0;i<n;i++){ cin>>x; cur=max(x, cur+x); best=max(best, cur); } cout<<best<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\ncur = best = -10**19\nfor x in data[1:]:\n    cur = x if x > cur + x else cur + x\n    if cur > best:\n        best = cur\nprint(best)\n`,
    genTests() {
      const rng = makeRng(406);
      const sets = [[-1, 3, -2, 5, 3, -5, 2, 2], [-5, -2, -9, -1, -7], [-1000000000], [10, 20, 30]];
      for (let t = 0; t < 8; t++) {
        const len = t === 7 ? 50000 : rng.int(20, 1500);
        sets.push(Array.from({ length: len }, () => rng.int(-1000000000, 1000000000)));
      }
      return sets.map((arr) => {
        let cur = BigInt(arr[0]), best = BigInt(arr[0]);
        for (let i = 1; i < arr.length; i++) {
          const v = BigInt(arr[i]);
          cur = v > cur + v ? v : cur + v;
          if (cur > best) best = cur;
        }
        return { input: `${arr.length}\n${arr.join(' ')}\n`, output: `${best}\n` };
      });
    },
  },
  {
    code: 'ARR07',
    title: 'Thu thập các số từ 1 đến N theo thứ tự',
    topic_slug: 'mang-ma-tran',
    difficulty: 4,
    week: 3,
    is_required: false,
    tags: ['Mảng vị trí', 'Tư duy'],
    source_name: 'CSES Problem Set – Collecting Numbers (2216)',
    source_platform: 'CSES',
    source_url: 'https://cses.fi/problemset/task/2216',
    statement_md: `Cho một hoán vị gồm các số từ $1$ đến $n$. Ở mỗi lượt đi từ trái sang phải, bạn nhặt các số tiếp theo cần thu thập theo đúng thứ tự tăng dần $1, 2, 3, \\dots, n$. Hỏi cần tổng cộng bao nhiêu lượt quét từ trái sang phải để thu thập hết cả $n$ số?`,
    input_format: 'Dòng 1: $n$. Dòng 2: hoán vị $n$ số nguyên từ $1$ đến $n$.',
    output_format: 'Tổng số lượt quét cần thực hiện.',
    constraints_text: '1 ≤ n ≤ 2·10^5',
    samples: [{ input: '5\n4 2 1 5 3', output: '3', explanation: 'Lượt 1 nhặt {1}, lượt 2 nhặt {2,3}, lượt 3 nhặt {4,5}.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n; cin>>n; vector<int> pos(n+1); for(int i=1;i<=n;i++){ int x; cin>>x; pos[x]=i; } int rounds=1; for(int v=2;v<=n;v++) if(pos[v]<pos[v-1]) rounds++; cout<<rounds<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\npos = [0] * (n + 1)\nfor idx, val in enumerate(data[1:], 1):\n    pos[val] = idx\nrounds = 1 + sum(1 for v in range(2, n + 1) if pos[v] < pos[v - 1])\nprint(rounds)\n`,
    genTests() {
      const rng = makeRng(407);
      const sets = [[4, 2, 1, 5, 3], [1], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1]];
      for (let t = 0; t < 8; t++) {
        const n = t === 7 ? 50000 : rng.int(10, 2000);
        sets.push(rng.shuffle(Array.from({ length: n }, (_, i) => i + 1)));
      }
      return sets.map((arr) => {
        const n = arr.length;
        const pos = new Int32Array(n + 1);
        arr.forEach((v, i) => (pos[v] = i));
        let r = 1;
        for (let v = 2; v <= n; v++) if (pos[v] < pos[v - 1]) r++;
        return { input: `${n}\n${arr.join(' ')}\n`, output: `${r}\n` };
      });
    },
  },
  {
    code: 'ARR08',
    title: 'Hình chữ nhật con có tổng lớn nhất trên Ma trận 2D',
    topic_slug: 'mang-ma-tran',
    difficulty: 5,
    week: 3,
    is_required: false,
    tags: ['Ma trận 2D', 'Kadane 2D'],
    source_name: 'VNOJ / UVa 108 – Maximum Sum (Ma trận 2 chiều)',
    source_platform: 'VNOJ',
    source_url: 'https://oj.vnoj.org/problem/lem3',
    statement_md: `Cho ma trận nguyên $A$ kích thước $n \\times m$ (các phần tử có thể âm hoặc dương). Hãy tìm một **hình chữ nhật con không rỗng** có tổng các phần tử đạt giá trị lớn nhất.`,
    input_format: 'Dòng 1: hai số nguyên dương $n, m$. $n$ dòng sau mỗi dòng $m$ số nguyên.',
    output_format: 'Một số nguyên là tổng lớn nhất của hình chữ nhật con.',
    constraints_text: '1 ≤ n, m ≤ 250; -10^6 ≤ A_{i,j} ≤ 10^6',
    samples: [{ input: '3 3\n1 2 -1\n-3 4 2\n2 -1 3', output: '10', explanation: 'Hình chữ nhật con góc phải dưới 2×2 hoặc cột 2..3 có tổng tối đa 10.' }],
    solution_cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ ios::sync_with_stdio(false); cin.tie(nullptr); int n,m; cin>>n>>m; vector<vector<long long>> a(n, vector<long long>(m)); for(int i=0;i<n;i++) for(int j=0;j<m;j++) cin>>a[i][j]; long long best = -4e18; for(int top=0; top<n; top++){ vector<long long> col(m, 0); for(int bot=top; bot<n; bot++){ long long cur = -4e18; for(int j=0;j<m;j++){ col[j] += a[bot][j]; cur = max(col[j], cur + col[j]); best = max(best, cur); } } } cout<<best<<"\\n"; }`,
    solution_py: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, m = data[0], data[1]\na = [data[2 + i*m : 2 + (i+1)*m] for i in range(n)]\nbest = -10**18\nfor top in range(n):\n    col = [0] * m\n    for bot in range(top, n):\n        row = a[bot]\n        cur = -10**18\n        for j in range(m):\n            col[j] += row[j]\n            v = col[j]\n            cur = v if v > cur + v else cur + v\n            if cur > best:\n                best = cur\nprint(best)\n`,
    time_limit_ms: 2000,
    genTests() {
      const rng = makeRng(408);
      const grids = [
        [[1, 2, -1], [-3, 4, 2], [2, -1, 3]],
        [[-5, -2], [-8, -1]],
        [[10]],
      ];
      for (let t = 0; t < 9; t++) {
        const n = t === 8 ? 80 : rng.int(4, 30);
        const m = t === 8 ? 80 : rng.int(4, 30);
        grids.push(Array.from({ length: n }, () => Array.from({ length: m }, () => rng.int(-1000, 1000))));
      }
      return grids.map((g) => {
        const n = g.length, m = g[0].length;
        let best = -Infinity;
        for (let top = 0; top < n; top++) {
          const col = new Float64Array(m);
          for (let bot = top; bot < n; bot++) {
            let cur = -Infinity;
            for (let j = 0; j < m; j++) {
              col[j] += g[bot][j];
              cur = Math.max(col[j], cur + col[j]);
              if (cur > best) best = cur;
            }
          }
        }
        return {
          input: `${n} ${m}\n` + g.map((r) => r.join(' ')).join('\n') + '\n',
          output: `${best}\n`,
        };
      });
    },
  },
];
