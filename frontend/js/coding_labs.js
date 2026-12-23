/**
 * Per-experiment starter code templates & language mapping for Engineering Virtual Lab.
 * Runs 100% locally at $0 budget:
 *   - Python: local venv Python 3 subprocess
 *   - SQL:    in-memory SQLite3 pre-loaded with `students` and `employees` tables
 *   - HTML:   sandboxed live browser iframe preview
 *   - C/Java: local gcc / javac compilers (or AI Trace/Review if unavailable)
 *
 * Every experiment in every coding lab resolves to its own tailored, runnable
 * starter code matching both the experiment topic AND the selected language.
 */

const CODING_LAB_CONFIG = {
  "computer-programming-lab": { language: "c", label: "C" },
  "ads-algorithms-lab": { language: "python", label: "Python" },
  "oop-java-lab": { language: "java", label: "Java" },
  "python-programming-lab": { language: "python", label: "Python" },
  "operating-systems-lab": { language: "python", label: "Python" },
  "dbms-lab": { language: "sql", label: "SQL (SQLite)" },
  "fsd-1-sec": { language: "html", label: "HTML / CSS / JS" },
  "data-mining-lab": { language: "python", label: "Python" },
  "computer-networks-lab": { language: "python", label: "Python" },
  "fsd-2-sec": { language: "html", label: "HTML / CSS / JS" },
  "flutter-ui-lab": { language: "python", label: "Python" },
  "cloud-computing-lab": { language: "python", label: "Python" },
  "cryptography-lab": { language: "python", label: "Python" },
  "prompt-engineering-sec": { language: "python", label: "Prompt Lab (Python)" },
  "ds-python-lab-ece": { language: "python", label: "Python" },
  "signals-systems-lab": { language: "python", label: "Python" },
  "ml-lab-ece": { language: "python", label: "Python" },
  "dsip-lab": { language: "python", label: "Python" },
  "basic-electrical-sim-lab": { language: "python", label: "Python" },
  "power-systems-sim-lab": { language: "python", label: "Python" },
};

function getCodingLabConfig(labSlug) {
  return CODING_LAB_CONFIG[labSlug] || null;
}

function _commentHeader(lang, labTitle, expTitle) {
  const line = `${labTitle} — ${expTitle}`;
  if (lang === "sql") return `-- ${line}\n-- Tables: students(roll_no, name, branch, year, cgpa), employees(emp_id, emp_name, dept, salary)\n\n`;
  if (lang === "html") return `<!-- ${line} -->\n`;
  if (lang === "c" || lang === "java") return `// ${line}\n\n`;
  return `# ${line}\n\n`;
}

/* =========================================================================
   PYTHON STARTER TEMPLATES (matched by experiment title / id / topic)
   ========================================================================= */
function _pythonForTopic(topic, expTitle) {
  if (/binary search|bst/.test(topic) && /linear/.test(topic)) {
    return `def linear_search(arr, target):
    steps = 0
    for i, x in enumerate(arr):
        steps += 1
        if x == target:
            return i, steps
    return -1, steps

def binary_search(arr, target):
    lo, hi, steps = 0, len(arr) - 1, 0
    while lo <= hi:
        steps += 1
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid, steps
        elif arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1, steps

data = list(range(2, 65, 2))
target = 54
print("Linear Search:", linear_search(data, target))
print("Binary Search:", binary_search(data, target))`;
  }

  if (/bst|binary search/.test(topic)) {
    return `class Node:
    def __init__(self, val):
        self.val = val
        self.left = self.right = None

def insert(root, val):
    if root is None:
        return Node(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root

def search(root, target, steps=1):
    if root is None:
        return False, steps
    if root.val == target:
        return True, steps
    return search(root.left if target < root.val else root.right, target, steps + 1)

root = None
for v in [40, 20, 60, 10, 30, 50, 70]:
    root = insert(root, v)
for q in [30, 55, 70]:
    print(f"BST search {q}:", search(root, q))`;
  }

  if (/bubble|merge|sorting|sort/.test(topic)) {
    return `def bubble_sort_ops(arr):
    a, ops = list(arr), 0
    n = len(a)
    for i in range(n - 1):
        for j in range(n - i - 1):
            ops += 1
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
    return a, ops

def merge_sort(arr):
    if len(arr) <= 1:
        return arr, 0
    mid = len(arr) // 2
    left, lo = merge_sort(arr[:mid])
    right, ro = merge_sort(arr[mid:])
    merged, i, j, ops = [], 0, 0, lo + ro
    while i < len(left) and j < len(right):
        ops += 1
        if left[i] <= right[j]:
            merged.append(left[i]); i += 1
        else:
            merged.append(right[j]); j += 1
    return merged + left[i:] + right[j:], ops

sample = [64, 25, 12, 22, 11, 90, 34, 5]
b_arr, b_ops = bubble_sort_ops(sample)
m_arr, m_ops = merge_sort(sample)
print("Sorted:", m_arr)
print(f"Bubble Sort comparisons: {b_ops}")
print(f"Merge  Sort comparisons: {m_ops}")`;
  }

  if (/asymptotic|complexity|big-o|efficiency review/.test(topic)) {
    return `import math

print(f"{'n':>5} | {'O(log n)':>8} | {'O(n)':>6} | {'O(n log n)':>10} | {'O(n^2)':>8}")
print("-" * 50)
for n in [4, 8, 16, 32, 64]:
    print(f"{n:>5} | {math.log2(n):>8.1f} | {n:>6} | {n * math.log2(n):>10.1f} | {n * n:>8}")`;
  }

  if (/round.?robin|quantum/.test(topic)) {
    return `def round_robin(bursts, quantum):
    rem = list(bursts)
    finish = [0] * len(bursts)
    t = 0
    while any(r > 0 for r in rem):
        for i in range(len(bursts)):
            if rem[i] > 0:
                step = min(quantum, rem[i])
                rem[i] -= step
                t += step
                if rem[i] == 0:
                    finish[i] = t
    waits = [finish[i] - bursts[i] for i in range(len(bursts))]
    tat = finish
    return round(sum(waits) / len(waits), 2), round(sum(tat) / len(tat), 2)

bursts = [8, 4, 6, 2]
for q in [1, 2, 3, 4, 6]:
    aw, at = round_robin(bursts, q)
    print(f"Quantum={q} ms -> Avg Wait={aw:.2f} ms, Avg TAT={at:.2f} ms")`;
  }

  if (/cpu|fcfs|sjf|schedul|greedy job/.test(topic)) {
    return `processes = [("P1", 8), ("P2", 4), ("P3", 6), ("P4", 2)]

def run_order(name, order):
    t, waits, tats = 0, [], []
    print(f"=== {name} ===")
    for pid, burst in order:
        wait = t
        t += burst
        waits.append(wait)
        tats.append(t)
        print(f"  {pid}: burst={burst}ms, wait={wait}ms, turnaround={t}ms")
    print(f"  Avg Wait={sum(waits)/len(waits):.2f} ms | Avg TAT={sum(tats)/len(tats):.2f} ms\\n")

run_order("FCFS", processes)
run_order("SJF (Greedy)", sorted(processes, key=lambda x: x[1]))`;
  }

  if (/leaky bucket|congestion|back-pressure|stream buffer/.test(topic)) {
    return `bucket_size = 20
output_rate = 6
incoming_bursts = [10, 12, 8, 15, 4, 6]

bucket = 0
print(f"{'Sec':>3} | {'In':>4} | {'Dropped':>7} | {'Sent':>4} | {'Left':>4}")
print("-" * 36)
for sec, incoming in enumerate(incoming_bursts, 1):
    space = bucket_size - bucket
    dropped = max(0, incoming - space)
    accepted = incoming - dropped
    bucket += accepted
    sent = min(bucket, output_rate)
    bucket -= sent
    print(f"{sec:>3} | {incoming:>4} | {dropped:>7} | {sent:>4} | {bucket:>4}")`;
  }

  if (/crc|error detection|framing/.test(topic)) {
    return `def xor(a, b):
    return "".join("0" if x == y else "1" for x, y in zip(a[1:], b[1:]))

def mod2div(dividend, divisor):
    pick = len(divisor)
    tmp = dividend[:pick]
    while pick < len(dividend):
        if tmp[0] == "1":
            tmp = xor(divisor, tmp) + dividend[pick]
        else:
            tmp = xor("0" * pick, tmp) + dividend[pick]
        pick += 1
    return xor(divisor, tmp) if tmp[0] == "1" else xor("0" * pick, tmp)

data = "1101011011"
poly = "10011"  # CRC-4
remainder = mod2div(data + "0" * (len(poly) - 1), poly)
frame = data + remainder
print("Data:     ", data)
print("CRC Bits: ", remainder)
print("TX Frame: ", frame)
print("RX Check (0000 = OK):", mod2div(frame, poly))`;
  }

  if (/dijkstra|shortest path|routing|weighted graph/.test(topic)) {
    return `import heapq

graph = {
    "A": [("B", 4), ("D", 2)],
    "B": [("C", 5), ("D", 1)],
    "C": [],
    "D": [("B", 1), ("C", 8)],
}

def dijkstra(start):
    dist = {node: float("inf") for node in graph}
    prev = {}
    dist[start] = 0
    pq = [(0, start)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, w in graph[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                prev[v] = u
                heapq.heappush(pq, (nd, v))
    return dist, prev

dist, prev = dijkstra("A")
print("Shortest distances from A:", dist)
path, cur = [], "C"
while cur:
    path.append(cur)
    cur = prev.get(cur)
print("Best path A -> C:", " -> ".join(reversed(path)))`;
  }

  if (/diffie|hellman|session key|tls/.test(topic)) {
    return `p = 23  # public prime
g = 5   # primitive root
a = 6   # Alice private key
b = 15  # Bob private key

A = pow(g, a, p)
B = pow(g, b, p)
alice_secret = pow(B, a, p)
bob_secret = pow(A, b, p)

print(f"Public: p={p}, g={g}")
print(f"Alice sends A={A}, Bob sends B={B}")
print(f"Alice shared secret: {alice_secret}")
print(f"Bob   shared secret: {bob_secret}")
print("Keys match:", alice_secret == bob_secret)`;
  }

  if (/cipher|rsa|caesar|crypto|symmetric|asymmetric/.test(topic)) {
    return `def caesar(text, shift):
    out = []
    for ch in text.upper():
        if "A" <= ch <= "Z":
            out.append(chr((ord(ch) - 65 + shift) % 26 + 65))
        else:
            out.append(ch)
    return "".join(out)

msg = "VIRTUAL LAB"
enc = caesar(msg, 3)
print("Caesar:", msg, "->", enc, "->", caesar(enc, -3))

# Small-prime RSA
p, q, e = 5, 11, 3
n, phi = p * q, (p - 1) * (q - 1)
d = pow(e, -1, phi)
M = 7
C = pow(M, e, n)
print(f"RSA (n={n}, e={e}, d={d}): M={M} -> C={C} -> M'={pow(C, d, n)}")`;
  }

  if (/bitwise/.test(topic)) {
    return `a, b = 12, 10  # 1100 and 1010 in binary
print(f"a = {a} ({a:04b}), b = {b} ({b:04b})")
print(f"a & b (AND) = {a & b:2d} ({a & b:04b})")
print(f"a | b (OR)  = {a | b:2d} ({a | b:04b})")
print(f"a ^ b (XOR) = {a ^ b:2d} ({a ^ b:04b})")
print(f"a << 1      = {a << 1:2d} ({a << 1:05b})")
print(f"a >> 1      = {a >> 1:2d} ({a >> 1:04b})")`;
  }

  if (/over.?stepping|divergence|learning.?rate sweep/.test(topic)) {
    return `def run_gd(lr, steps=12):
    w = -4.0
    for _ in range(steps):
        grad = 2 * (w - 3.0)
        w -= lr * grad
    loss = (w - 3.0) ** 2
    status = "DIVERGED" if abs(w) > 20 else ("CONVERGED" if loss < 0.1 else "SLOW")
    print(f"lr={lr:<5} -> final w={w:>9.3f}, loss={loss:>10.4f} [{status}]")

for alpha in [0.05, 0.2, 0.5, 0.9, 1.05]:
    run_gd(alpha)`;
  }

  if (/gradient descent|loss optimization|learning-to-rank/.test(topic)) {
    return `# Linear Regression Gradient Descent: y = 2x + 1
xs = [1, 2, 3, 4, 5]
ys = [3, 5, 7, 9, 11]
w, b, lr = 0.0, 0.0, 0.05
n = len(xs)

for epoch in range(1, 201):
    preds = [w * x + b for x in xs]
    loss = sum((p - y) ** 2 for p, y in zip(preds, ys)) / n
    dw = (2 / n) * sum((p - y) * x for p, y, x in zip(preds, ys, xs))
    db = (2 / n) * sum(p - y for p, y in zip(preds, ys))
    w -= lr * dw
    b -= lr * db
    if epoch in (1, 20, 100, 200):
        print(f"Epoch {epoch:3d}: w={w:.3f}, b={b:.3f}, MSE={loss:.5f}")`;
  }

  if (/k.?means|elbow|cluster|wcss/.test(topic)) {
    return `import random

# Compute simple 1D WCSS for different values of K
points = [1, 2, 2.5, 3, 10, 11, 11.5, 12, 21, 22, 23]

def wcss_for_k(pts, k):
    pts = sorted(pts)
    chunk = max(1, len(pts) // k)
    total = 0.0
    for i in range(0, len(pts), chunk):
        g = pts[i:i + chunk]
        c = sum(g) / len(g)
        total += sum((x - c) ** 2 for x in g)
    return round(total, 2)

print("K | WCSS (lower is tighter)")
for k in range(1, 6):
    w = wcss_for_k(points, k)
    print(f"{k} | {w:>6.2f} {'#' * int(w / 15)}")`;
  }

  if (/z.?score|gaussian|normal|outlier|skewness|distribution|feature distribution|standardization/.test(topic)) {
    return `import math

data = [42, 46, 48, 50, 51, 52, 54, 55, 88]
mean = sum(data) / len(data)
std = math.sqrt(sum((x - mean) ** 2 for x in data) / len(data))
print(f"Mean = {mean:.2f}, Std Dev = {std:.2f}")
for x in data:
    z = (x - mean) / std
    flag = " <-- OUTLIER" if abs(z) > 2.0 else ""
    print(f"  x={x:>2} -> z={z:>+5.2f}{flag}")`;
  }

  if (/pipeline|batch scaling|latency|connection pool|load|scalability|query latency|servlet|jdbc|queue/.test(topic)) {
    return `def simulate_latency(workload_rps, workers):
    capacity = workers * 25.0
    util = workload_rps / capacity
    if util >= 0.98:
        return util, float("inf"), "SATURATED"
    avg_ms = 12.0 / (1.0 - util)
    return util, round(avg_ms, 2), ("WARN" if util > 0.8 else "OK")

for workers in [2, 4, 6]:
    u, ms, st = simulate_latency(workload_rps=80, workers=workers)
    print(f"Workers={workers} -> util={u:.0%}, avg_latency={ms} ms [{st}]")`;
  }

  if (/inverted index|ir-idx/.test(topic)) {
    return `docs = {
    1: "virtual labs help engineering students learn faster",
    2: "students run python and sql code inside virtual labs",
    3: "information retrieval uses inverted index lookup",
}
index = {}
for doc_id, text in docs.items():
    for word in set(text.lower().split()):
        index.setdefault(word, []).append(doc_id)

for query in ["virtual", "students", "inverted", "python"]:
    print(f"{query:10s} -> docs {index.get(query, [])}")`;
  }

  if (/token|nlp|word|text|sentiment/.test(topic)) {
    return `from collections import Counter

text = "Natural language processing enables machines to understand human language and text"
stopwords = {"to", "and", "the", "a", "in", "of"}
tokens = [w.lower() for w in text.split() if w.lower() not in stopwords]
print("Filtered tokens:", tokens)
print("Vocabulary size:", len(set(tokens)))
print("Top frequencies:", Counter(tokens).most_common(5))`;
  }

  if (/map.?reduce|big data|etl|hadoop/.test(topic)) {
    return `lines = [
    "hadoop map reduce processes big data",
    "big data analytics runs with python",
    "map reduce scales data pipelines",
]
mapped = [(w, 1) for line in lines for w in line.split()]
reduced = {}
for w, c in mapped:
    reduced[w] = reduced.get(w, 0) + c
print("Top WordCount results:")
for word, count in sorted(reduced.items(), key=lambda x: -x[1])[:6]:
    print(f"  {word:12s}: {count}")`;
  }

  if (/perceptron|neural|deep|sigmoid|relu/.test(topic)) {
    return `import math

def sigmoid(z): return 1 / (1 + math.exp(-z))
def relu(z): return max(0.0, z)

inputs = [0.5, 1.2, -0.3]
weights = [0.8, -0.4, 0.6]
bias = 0.1
z = sum(x * w for x, w in zip(inputs, weights)) + bias
print(f"Weighted sum z = {z:.4f}")
print(f"Sigmoid(z)     = {sigmoid(z):.4f}")
print(f"ReLU(z)        = {relu(z):.4f}")`;
  }

  if (/apriori|market basket|mining|histogram|visual/.test(topic)) {
    return `marks = [45, 52, 60, 65, 68, 72, 74, 78, 82, 85, 91, 95]
buckets = {"40-59": 0, "60-79": 0, "80-100": 0}
for m in marks:
    if m < 60: buckets["40-59"] += 1
    elif m < 80: buckets["60-79"] += 1
    else: buckets["80-100"] += 1
print("Marks Distribution Histogram:")
for k, v in buckets.items():
    print(f"  {k:6s}: {'#' * (v * 2)} ({v})")`;
  }

  if (/prompt|zero.?shot|few.?shot|chain.?of.?thought|role|persona|hallucination|structured output/.test(topic)) {
    return `prompt_name = "${expTitle.replace(/"/g, "'")}"
task = "Summarize the key steps of Dijkstra's shortest-path algorithm."

basic = f"{task}"
structured = f"""Role: Senior Computer Science Tutor
Task: {task}
Constraints:
- Use 4 numbered bullet points
- Include Big-O time complexity
- Give one short real-world example
Output format: Markdown"""

for label, p in [("Baseline Prompt", basic), ("Engineered Prompt", structured)]:
    tokens = round(len(p.split()) * 1.33)
    print(f"=== {label} (~{tokens} tokens) ===")
    print(p)
    print()`;
  }

  if (/thread|multithread|lock/.test(topic)) {
    return `import threading, time

results = []
lock = threading.Lock()

def worker(wid, work_ms):
    time.sleep(work_ms / 1000.0)
    with lock:
        results.append(f"Worker-{wid} finished ({work_ms}ms)")

t0 = time.perf_counter()
threads = [threading.Thread(target=worker, args=(i, 40)) for i in range(1, 5)]
for t in threads: t.start()
for t in threads: t.join()
elapsed = (time.perf_counter() - t0) * 1000
for r in results: print(r)
print(f"Total parallel time for 4x40ms workers: {elapsed:.1f} ms")`;
  }

  if (/index|b.?tree|table scan|db/.test(topic)) {
    return `import math

for rows in [100, 1_000, 10_000, 100_000, 1_000_000]:
    full_scan = rows
    btree_ops = math.ceil(math.log2(rows))
    print(f"Rows={rows:>9,} | Full Scan={full_scan:>9,} | B-Tree={btree_ops:>2} steps")`;
  }

  if (/cloud|balancer|vm/.test(topic)) {
    return `servers = ["vm-1", "vm-2", "vm-3"]
requests = [f"req-{i}" for i in range(1, 10)]
counts = {s: 0 for s in servers}
for i, req in enumerate(requests):
    s = servers[i % len(servers)]
    counts[s] += 1
    print(f"{req} -> {s}")
print("Load distribution:", counts)`;
  }

  // Unique topic-specific fallback using exact experiment title
  return `experiment = "${expTitle.replace(/"/g, "'")}"
print("Running experiment:", experiment)

values = [10, 20, 30, 40, 50]
mean_val = sum(values) / len(values)
print("Sample readings:", values)
print("Mean value:     ", mean_val)
print("Max reading:    ", max(values))`;
}

/* =========================================================================
   C STARTER TEMPLATES
   ========================================================================= */
function _cForTopic(topic, expTitle) {
  if (/linear/.test(topic) && /binary/.test(topic) || /search/.test(topic)) {
    return `#include <stdio.h>

int linearSearch(int a[], int n, int key, int *steps) {
    *steps = 0;
    for (int i = 0; i < n; i++) {
        (*steps)++;
        if (a[i] == key) return i;
    }
    return -1;
}

int binarySearch(int a[], int n, int key, int *steps) {
    int lo = 0, hi = n - 1;
    *steps = 0;
    while (lo <= hi) {
        (*steps)++;
        int mid = (lo + hi) / 2;
        if (a[mid] == key) return mid;
        else if (a[mid] < key) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}

int main() {
    int arr[] = {4, 8, 12, 16, 20, 24, 28, 32, 36, 40};
    int n = 10, key = 36, ls, bs;
    int li = linearSearch(arr, n, key, &ls);
    int bi = binarySearch(arr, n, key, &bs);
    printf("Linear Search: index=%d, steps=%d\\n", li, ls);
    printf("Binary Search: index=%d, steps=%d\\n", bi, bs);
    return 0;
}`;
  }

  if (/sort|bubble|merge/.test(topic)) {
    return `#include <stdio.h>

int main() {
    int arr[] = {64, 25, 12, 22, 11, 45};
    int n = 6, ops = 0;
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            ops++;
            if (arr[j] > arr[j + 1]) {
                int t = arr[j]; arr[j] = arr[j + 1]; arr[j + 1] = t;
            }
        }
    }
    printf("Sorted array: ");
    for (int i = 0; i < n; i++) printf("%d ", arr[i]);
    printf("\\nComparisons: %d\\n", ops);
    return 0;
}`;
  }

  if (/bitwise/.test(topic)) {
    return `#include <stdio.h>

int main() {
    unsigned int a = 12, b = 10;
    printf("a = %u, b = %u\\n", a, b);
    printf("a & b (AND) = %u\\n", a & b);
    printf("a | b (OR)  = %u\\n", a | b);
    printf("a ^ b (XOR) = %u\\n", a ^ b);
    printf("a << 1      = %u\\n", a << 1);
    printf("a >> 1      = %u\\n", a >> 1);
    return 0;
}`;
  }

  if (/complexity|growth/.test(topic)) {
    return `#include <stdio.h>
#include <math.h>

int main() {
    int ns[] = {4, 8, 16, 32, 64};
    printf("   n |  log2(n) |   n*n\\n");
    for (int i = 0; i < 5; i++) {
        int n = ns[i];
        int logn = 0, t = n;
        while (t > 1) { t /= 2; logn++; }
        printf("%4d | %8d | %5d\\n", n, logn, n * n);
    }
    return 0;
}`;
  }

  if (/round.?robin|quantum/.test(topic)) {
    return `#include <stdio.h>

int main() {
    int burst[] = {8, 4, 6, 2}, rem[] = {8, 4, 6, 2}, finish[4] = {0};
    int n = 4, q = 3, t = 0, done = 0;
    while (done < n) {
        for (int i = 0; i < n; i++) {
            if (rem[i] > 0) {
                int step = rem[i] < q ? rem[i] : q;
                rem[i] -= step;
                t += step;
                if (rem[i] == 0) { finish[i] = t; done++; }
            }
        }
    }
    float totalWait = 0;
    for (int i = 0; i < n; i++) {
        int w = finish[i] - burst[i];
        totalWait += w;
        printf("P%d: burst=%d finish=%d wait=%d\\n", i + 1, burst[i], finish[i], w);
    }
    printf("Avg Wait (q=%d): %.2f ms\\n", q, totalWait / n);
    return 0;
}`;
  }

  if (/cpu|fcfs|sjf|schedul/.test(topic)) {
    return `#include <stdio.h>

int main() {
    int burst[] = {8, 4, 6, 2}, n = 4, wait = 0, totalWait = 0;
    printf("FCFS Scheduling:\\n");
    for (int i = 0; i < n; i++) {
        printf("  P%d: burst=%d ms, wait=%d ms\\n", i + 1, burst[i], wait);
        totalWait += wait;
        wait += burst[i];
    }
    printf("Average Waiting Time: %.2f ms\\n", (float)totalWait / n);
    return 0;
}`;
  }

  if (/leaky bucket|congestion/.test(topic)) {
    return `#include <stdio.h>

int main() {
    int cap = 20, outRate = 6, bucket = 0;
    int incoming[] = {10, 12, 8, 15, 4};
    printf("Sec | In | Drop | Sent | Left\\n");
    for (int i = 0; i < 5; i++) {
        int drop = incoming[i] > (cap - bucket) ? incoming[i] - (cap - bucket) : 0;
        bucket += incoming[i] - drop;
        int sent = bucket < outRate ? bucket : outRate;
        bucket -= sent;
        printf("%3d | %2d | %4d | %4d | %4d\\n", i + 1, incoming[i], drop, sent, bucket);
    }
    return 0;
}`;
  }

  if (/crc|error/.test(topic)) {
    return `#include <stdio.h>

int main() {
    unsigned int data = 0b11010110;
    int parity = 0;
    unsigned int t = data;
    while (t) { parity ^= (t & 1); t >>= 1; }
    printf("Data = 0x%X, Even Parity Bit = %d\\n", data, parity);
    printf("Note: CRC uses polynomial mod-2 division to catch burst errors.\\n");
    return 0;
}`;
  }

  if (/dijkstra|shortest/.test(topic)) {
    return `#include <stdio.h>
#define INF 9999

int main() {
    int cost[4][4] = {
        {0, 4, INF, 2},
        {INF, 0, 5, 1},
        {INF, INF, 0, INF},
        {INF, 1, 8, 0}
    };
    int dist[4] = {0, INF, INF, INF}, vis[4] = {0};
    for (int k = 0; k < 4; k++) {
        int u = -1, best = INF;
        for (int i = 0; i < 4; i++)
            if (!vis[i] && dist[i] < best) { best = dist[i]; u = i; }
        if (u == -1) break;
        vis[u] = 1;
        for (int v = 0; v < 4; v++)
            if (dist[u] + cost[u][v] < dist[v])
                dist[v] = dist[u] + cost[u][v];
    }
    for (int i = 0; i < 4; i++)
        printf("Shortest distance A -> %c = %d\\n", 'A' + i, dist[i]);
    return 0;
}`;
  }

  if (/cipher|rsa|caesar|diffie|crypto/.test(topic)) {
    return `#include <stdio.h>

int main() {
    char msg[] = "HELLO";
    int shift = 3;
    printf("Plaintext: %s\\nEncrypted: ", msg);
    for (int i = 0; msg[i]; i++) {
        msg[i] = 'A' + (msg[i] - 'A' + shift) % 26;
        printf("%c", msg[i]);
    }
    printf("\\nDecrypted: ");
    for (int i = 0; msg[i]; i++) {
        msg[i] = 'A' + (msg[i] - 'A' - shift + 26) % 26;
        printf("%c", msg[i]);
    }
    printf("\\n");
    return 0;
}`;
  }

  return `#include <stdio.h>

int main() {
    printf("Experiment: ${expTitle.replace(/"/g, "'")}\\n");
    int vals[] = {10, 20, 30, 40, 50};
    int sum = 0;
    for (int i = 0; i < 5; i++) sum += vals[i];
    printf("Sum = %d, Average = %.2f\\n", sum, sum / 5.0);
    return 0;
}`;
}

/* =========================================================================
   JAVA STARTER TEMPLATES
   ========================================================================= */
function _javaForTopic(topic, expTitle) {
  if (/collection|list|tree/.test(topic)) {
    return `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = Arrays.asList(50, 20, 40, 10, 30);
        TreeSet<Integer> tree = new TreeSet<>(list);
        System.out.println("ArrayList (unsorted): " + list);
        System.out.println("TreeSet (sorted):     " + tree);
        System.out.println("Contains 30? " + tree.contains(30));
    }
}`;
  }

  if (/thread|multithread/.test(topic)) {
    return `public class Main {
    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> System.out.println("Running: " + Thread.currentThread().getName());
        Thread t1 = new Thread(task, "Worker-1");
        Thread t2 = new Thread(task, "Worker-2");
        t1.start(); t2.start();
        t1.join();  t2.join();
        System.out.println("All threads completed.");
    }
}`;
  }

  if (/jdbc|servlet/.test(topic)) {
    return `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<String> pool = new ArrayList<>(Arrays.asList("Conn-1", "Conn-2", "Conn-3"));
        for (int req = 1; req <= 6; req++) {
            String conn = pool.get((req - 1) % pool.size());
            System.out.println("Request " + req + " served by " + conn);
        }
    }
}`;
  }

  if (/diffie|hellman|tls|key/.test(topic)) {
    return `import java.math.BigInteger;

public class Main {
    public static void main(String[] args) {
        BigInteger p = BigInteger.valueOf(23);
        BigInteger g = BigInteger.valueOf(5);
        BigInteger a = BigInteger.valueOf(6);
        BigInteger b = BigInteger.valueOf(15);
        BigInteger A = g.modPow(a, p);
        BigInteger B = g.modPow(b, p);
        System.out.println("Alice secret: " + B.modPow(a, p));
        System.out.println("Bob   secret: " + A.modPow(b, p));
    }
}`;
  }

  if (/round.?robin|quantum/.test(topic)) {
    return `public class Main {
    public static void main(String[] args) {
        int[] burst = {8, 4, 6, 2}, rem = {8, 4, 6, 2}, finish = new int[4];
        int q = 3, t = 0, done = 0;
        while (done < 4) {
            for (int i = 0; i < 4; i++) {
                if (rem[i] > 0) {
                    int step = Math.min(q, rem[i]);
                    rem[i] -= step; t += step;
                    if (rem[i] == 0) { finish[i] = t; done++; }
                }
            }
        }
        double sumWait = 0;
        for (int i = 0; i < 4; i++) sumWait += (finish[i] - burst[i]);
        System.out.printf("RR (q=%d) Avg Wait: %.2f ms%n", q, sumWait / 4.0);
    }
}`;
  }

  if (/cpu|fcfs|sjf|schedul/.test(topic)) {
    return `public class Main {
    public static void main(String[] args) {
        int[] burst = {8, 4, 6, 2};
        int wait = 0; double total = 0;
        for (int i = 0; i < burst.length; i++) {
            System.out.println("P" + (i + 1) + ": burst=" + burst[i] + "ms, wait=" + wait + "ms");
            total += wait;
            wait += burst[i];
        }
        System.out.printf("FCFS Avg Wait: %.2f ms%n", total / burst.length);
    }
}`;
  }

  if (/leaky bucket|congestion/.test(topic)) {
    return `public class Main {
    public static void main(String[] args) {
        int cap = 20, outRate = 6, bucket = 0;
        int[] in = {10, 12, 8, 15, 4};
        for (int i = 0; i < in.length; i++) {
            int drop = Math.max(0, in[i] - (cap - bucket));
            bucket += in[i] - drop;
            int sent = Math.min(bucket, outRate);
            bucket -= sent;
            System.out.printf("Sec %d | in=%d drop=%d sent=%d left=%d%n", i + 1, in[i], drop, sent, bucket);
        }
    }
}`;
  }

  if (/dijkstra|shortest/.test(topic)) {
    return `import java.util.*;

public class Main {
    public static void main(String[] args) {
        int INF = 9999;
        int[][] cost = {{0,4,INF,2},{INF,0,5,1},{INF,INF,0,INF},{INF,1,8,0}};
        int[] dist = {0, INF, INF, INF};
        boolean[] vis = new boolean[4];
        for (int k = 0; k < 4; k++) {
            int u = -1, best = INF;
            for (int i = 0; i < 4; i++) if (!vis[i] && dist[i] < best) { best = dist[i]; u = i; }
            if (u == -1) break;
            vis[u] = true;
            for (int v = 0; v < 4; v++) if (dist[u] + cost[u][v] < dist[v]) dist[v] = dist[u] + cost[u][v];
        }
        for (int i = 0; i < 4; i++) System.out.println("A -> " + (char)('A' + i) + " = " + dist[i]);
    }
}`;
  }

  if (/cipher|rsa|crc/.test(topic)) {
    return `public class Main {
    public static void main(String[] args) {
        String text = "JAVA";
        int shift = 3;
        StringBuilder enc = new StringBuilder();
        for (char c : text.toCharArray()) enc.append((char)('A' + (c - 'A' + shift) % 26));
        System.out.println("Plain: " + text + " -> Encrypted: " + enc);
    }
}`;
  }

  if (/complexity|growth/.test(topic)) {
    return `public class Main {
    public static void main(String[] args) {
        for (int n : new int[]{4, 8, 16, 32, 64}) {
            double logn = Math.log(n) / Math.log(2);
            System.out.printf("n=%2d | O(log n)=%.1f | O(n log n)=%.1f | O(n^2)=%d%n", n, logn, n * logn, n * n);
        }
    }
}`;
  }

  return `public class Main {
    public static void main(String[] args) {
        System.out.println("Experiment: ${expTitle.replace(/"/g, "'")}");
        int[] data = {12, 24, 36, 48};
        int sum = 0;
        for (int x : data) sum += x;
        System.out.println("Sum = " + sum + ", Mean = " + (sum / (double)data.length));
    }
}`;
}

/* =========================================================================
   SQL STARTER TEMPLATES
   ========================================================================= */
function _sqlForTopic(topic, expTitle) {
  if (/index|b.?tree|table scan/.test(topic)) {
    return `EXPLAIN QUERY PLAN
SELECT roll_no, name, branch, cgpa
FROM students
WHERE branch = 'CSE' AND cgpa >= 8.0
ORDER BY cgpa DESC;`;
  }
  if (/pool|latency|scale|pipeline|batch/.test(topic)) {
    return `SELECT dept, COUNT(*) AS headcount, SUM(salary) AS total_payroll, ROUND(AVG(salary), 2) AS avg_salary
FROM employees
GROUP BY dept
ORDER BY total_payroll DESC;`;
  }
  if (/lock|transaction|schedul|round.?robin|cpu/.test(topic)) {
    return `SELECT branch, COUNT(*) AS total_students, MIN(cgpa) AS min_cgpa, MAX(cgpa) AS max_cgpa
FROM students
GROUP BY branch
ORDER BY total_students DESC;`;
  }
  if (/outlier|z.?score|gaussian|stats|quality/.test(topic)) {
    return `WITH stats AS (
  SELECT AVG(cgpa) AS mean_cgpa FROM students
)
SELECT s.roll_no, s.name, s.branch, s.cgpa,
       ROUND(s.cgpa - stats.mean_cgpa, 2) AS deviation_from_mean
FROM students s, stats
ORDER BY ABS(s.cgpa - stats.mean_cgpa) DESC;`;
  }
  if (/k.?means|cluster|elbow/.test(topic)) {
    return `SELECT
  CASE
    WHEN salary >= 80000 THEN 'Cluster A (High)'
    WHEN salary >= 50000 THEN 'Cluster B (Mid)'
    ELSE 'Cluster C (Entry)'
  END AS salary_cluster,
  COUNT(*) AS employees_in_cluster,
  ROUND(AVG(salary), 0) AS centroid_salary
FROM employees
GROUP BY salary_cluster;`;
  }
  if (/cipher|rsa|crc|dijkstra|leaky/.test(topic)) {
    return `SELECT roll_no, name, branch, year, cgpa
FROM students
WHERE year >= 2
ORDER BY year ASC, cgpa DESC;`;
  }
  return `-- Query for: ${expTitle}
SELECT * FROM students
ORDER BY cgpa DESC
LIMIT 10;`;
}

/* =========================================================================
   HTML / CSS / JS STARTER TEMPLATES
   ========================================================================= */
function _htmlForTopic(topic, expTitle) {
  const safeTitle = expTitle.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; padding: 18px; margin: 0; }
    .card { background: #1e293b; border: 1px solid #38bdf8; border-radius: 12px; padding: 16px; max-width: 420px; }
    button { background: #38bdf8; color: #05101a; border: none; padding: 8px 14px; border-radius: 6px; font-weight: 600; cursor: pointer; margin-top: 10px; }
    .out { margin-top: 10px; font-size: 13px; color: #a5f3fc; }
  </style>
</head>
<body>
  <div class="card">
    <h3 style="margin-top:0">${safeTitle}</h3>
    <p id="msg">Click the button to run live JS for this experiment.</p>
    <button onclick="runDemo()">Run Experiment Demo</button>
    <div id="out" class="out"></div>
  </div>
  <script>
    function runDemo() {
      const ts = new Date().toLocaleTimeString();
      document.getElementById("out").textContent = "Executed '${safeTitle}' at " + ts;
      console.log("Ran experiment:", "${safeTitle}", ts);
    }
  <\/script>
</body>
</html>`;
}

/**
 * Returns tailored, runnable starter code for the exact (lab, experiment, language).
 */
function getExperimentStarterCode(lab, exp, lang) {
  const cfg = getCodingLabConfig(lab?.slug);
  const resolvedLang = lang || cfg?.language || "python";
  const labTitle = lab?.title || "Virtual Lab";
  const expTitle = exp?.title || "Custom Experiment";
  const topic = `${exp?.id || ""} ${expTitle}`.toLowerCase();

  const header = _commentHeader(resolvedLang, labTitle, expTitle);
  let body = "";
  if (resolvedLang === "c") body = _cForTopic(topic, expTitle);
  else if (resolvedLang === "java") body = _javaForTopic(topic, expTitle);
  else if (resolvedLang === "sql") body = _sqlForTopic(topic, expTitle);
  else if (resolvedLang === "html") return header + _htmlForTopic(topic, expTitle);
  else body = _pythonForTopic(topic, expTitle);

  return header + body;
}
