/* NEXORA Universe — live interactive concept diagrams (animated SVG + step controls) */
(() => {
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cut = (s, n) => { const t = String(s || '').trim(); return t.length > n ? t.slice(0, n-1) + '…' : t; };
  let timer = null;
  let rootEl = null;

  function stop(){ if(timer){ clearInterval(timer); timer = null; } }

  // Layout helpers on a 760 x 300 SVG canvas
  function chain(items, y=118){
    const w = Math.min(132, Math.floor(700 / items.length) - 14);
    const gap = (700 - w * items.length) / Math.max(1, items.length - 1);
    return items.map((it, i) => ({
      x: 30 + i * (w + gap), y, w, h: 62,
      title: it[0], sub: it[1] || ''
    }));
  }
  function make(title, subtitle, nodes, steps, edges){
    edges = edges || nodes.slice(0, -1).map((_, i) => [i, i+1]);
    return {title, subtitle, nodes, edges, steps};
  }

  const DIAGRAMS = {
    html: make('How HTML builds a page', 'Source → tokens → DOM tree → rendered page',
      chain([['<html>', 'document'], ['<head>', 'metadata'], ['<body>', 'content'], ['DOM tree', 'nodes'], ['Layout', 'pixels']]),
      [
        ['Browser reads HTML', 'The parser receives raw markup and turns each tag into a token.'],
        ['Head sets up the page', 'Title, charset, CSS links and meta tags configure the document.'],
        ['Body holds content', 'Elements, attributes and semantic tags describe what the page means.'],
        ['DOM tree is built', 'Nested elements become a live tree of JavaScript-accessible nodes.'],
        ['Page is painted', 'CSS + DOM combine into the screen you see — inspect it in DevTools.']
      ]),
    css: make('The CSS Box Model', 'Every element is a stack of four layers',
      chain([['Content', 'text / media'], ['Padding', 'inner space'], ['Border', 'stroke'], ['Margin', 'outer space'], ['Cascade', 'final style']]),
      [
        ['Content box', 'The innermost area holding your text, image or canvas.'],
        ['Padding adds breathing room', 'Padding sits inside the border and inherits the background.'],
        ['Border draws the edge', 'Width, style and colour define the visible boundary.'],
        ['Margin pushes neighbors', 'Margin is transparent space outside the border.'],
        ['Cascade resolves conflicts', 'Specificity + order + inheritance decide the winning rule.']
      ]),
    javascript: make('JavaScript Event Loop', 'Call stack, Web APIs, microtasks, render',
      chain([['Call stack', 'sync code'], ['Web APIs', 'timers / fetch'], ['Microtasks', 'promises'], ['Task queue', 'events'], ['Render', 'paint']]),
      [
        ['Synchronous code runs first', 'Functions push onto the call stack and run to completion.'],
        ['Async work moves out', 'setTimeout, fetch and DOM events are handled by browser Web APIs.'],
        ['Microtasks jump the line', 'Promise .then() callbacks drain before the next macrotask.'],
        ['Tasks enter the queue', 'Completed callbacks wait their turn in FIFO order.'],
        ['The loop repaints', 'Once the stack is empty, a task runs and the browser updates the UI.']
      ]),
    typescript: make('TypeScript compile pipeline', 'Types catch bugs before runtime',
      chain([['.ts source', 'annotations'], ['Parser', 'AST'], ['Type check', 'infer + verify'], ['Emit .js', 'erase types'], ['Runtime', 'clean JS']]),
      [
        ['Write typed source', 'Interfaces, unions and generics describe your data contracts.'],
        ['Parse into an AST', 'TypeScript builds a syntax tree to understand your code.'],
        ['Check every type', 'The compiler reports mismatches before the app ever runs.'],
        ['Erase types to JS', 'Type annotations disappear; the output is plain JavaScript.'],
        ['Ship with confidence', 'Editor autocomplete + refactors + fewer production bugs.']
      ]),
    python: make('Python execution flow', 'Readable source → bytecode → PVM',
      chain([['.py file', 'source'], ['Tokenizer', 'tokens'], ['Parser', 'AST'], ['Bytecode', '.pyc'], ['PVM', 'run']]),
      [
        ['Source is read', 'Indentation defines blocks — no braces needed.'],
        ['Tokenized', 'Names, operators and literals become a token stream.'],
        ['Parsed to AST', 'A syntax tree represents statements and expressions.'],
        ['Compiled to bytecode', 'The .pyc cache speeds up the next import.'],
        ['PVM executes', 'The Python Virtual Machine runs instructions line by line.']
      ]),
    git: make('Git branch & merge', 'Snapshots, branches and a clean history',
      [{x:40,y:190,w:120,h:58,title:'commit A',sub:'init'},{x:220,y:190,w:120,h:58,title:'commit B',sub:'base'},
       {x:410,y:70,w:120,h:58,title:'feature',sub:'commit C'},{x:410,y:220,w:120,h:58,title:'main',sub:'hotfix D'},
       {x:620,y:145,w:120,h:58,title:'merge',sub:'commit E'}],
      [
        ['Start at commit A', 'Every commit is an immutable snapshot with a unique hash.'],
        ['Build commit B', 'main and feature share the same history up to this point.'],
        ['Branch off for a feature', 'git branch feature creates a cheap pointer, not a file copy.'],
        ['Commit independently', 'Work on main and feature proceeds without touching the other.'],
        ['Merge into one history', 'git merge joins both lines into commit E with two parents.']
      ], [[0,1],[1,2],[1,3],[2,4],[3,4]]),
    github: make('Pull request workflow', 'From fork to merged collaboration',
      chain([['fork / clone', 'local copy'], ['branch', 'isolated work'], ['commit + push', 'changes'], ['Pull Request', 'review'], ['merge', 'main']]),
      [
        ['Clone the repo', 'Get your own working copy with the full history.'],
        ['Create a branch', 'Keep your change isolated from main.'],
        ['Push commits', 'Upload your snapshots to GitHub.'],
        ['Open a Pull Request', 'Reviewers see the diff, checks run via Actions.'],
        ['Merge & deploy', 'Approved code lands in main and triggers automation.']
      ]),
    linux: make('Linux architecture', 'User space → kernel → hardware',
      [{x:40,y:50,w:180,h:56,title:'Apps & shell',sub:'bash, editors, browsers'},
       {x:300,y:50,w:180,h:56,title:'System libraries',sub:'libc, sockets, files'},
       {x:170,y:175,w:220,h:62,title:'Linux kernel',sub:'scheduler, FS, drivers'},
       {x:460,y:175,w:240,h:62,title:'Hardware',sub:'CPU, RAM, disk, NIC'}],
      [
        ['User runs a command', 'The shell parses input and launches a process.'],
        ['Libraries request services', 'Syscalls wrap kernel operations like open(), read(), fork().'],
        ['Kernel schedules work', 'The scheduler shares CPU time across processes and threads.'],
        ['Kernel talks to hardware', 'Device drivers translate requests into device operations.'],
        ['Results flow back up', 'Data returns through the kernel → library → app chain.']
      ], [[0,1],[1,2],[2,3]]),
    binary: make('Bits → bytes → data', 'How 0s and 1s encode everything',
      chain([['Bit', '0 or 1'], ['Nibble', '4 bits'], ['Byte', '8 bits'], ['Number', '0–255'], ['Text', 'UTF-8']]),
      [
        ['One bit', 'A single binary digit: OFF (0) or ON (1).'],
        ['Four bits make a nibble', 'One hex digit represents exactly 4 bits.'],
        ['Eight bits make a byte', '2⁸ = 256 possible values per byte.'],
        ['Bytes encode numbers', 'Unsigned, signed (two’s complement), floats — all are bit patterns.'],
        ['Bytes encode text', 'UTF-8 maps characters to 1–4 bytes; "A" is 01000001.']
      ]),
    'boolean-logic': make('Logic gates in action', 'AND · OR · NOT → CPU decisions',
      [{x:40,y:70,w:150,h:56,title:'Input A',sub:'1 / 0'},{x:40,y:190,w:150,h:56,title:'Input B',sub:'1 / 0'},
       {x:290,y:130,w:170,h:62,title:'AND gate',sub:'A ∧ B'},{x:570,y:130,w:150,h:62,title:'Output',sub:'1 only if both'}],
      [
        ['Input A = 1', 'A high voltage represents binary 1.'],
        ['Input B = 0', 'A low voltage represents binary 0.'],
        ['AND evaluates', 'AND outputs 1 only when both inputs are 1.'],
        ['Result = 0', 'With B = 0, the gate outputs 0.'],
        ['Gates build CPUs', 'Combine AND, OR, NOT to create adders, memory and ALUs.']
      ], [[0,2],[1,2],[2,3]]),
    'json-yaml': make('Structured data formats', 'Objects, keys and nested values',
      chain([['Key: value', 'field'], ['Object { }', 'record'], ['Array [ ]', 'list'], ['Nested tree', 'document'], ['Parser', 'native data']]),
      [
        ['Start with a key/value', '"name": "NEXORA" pairs a string key with a value.'],
        ['Group into objects', 'Curly braces (or YAML indentation) group related fields.'],
        ['Collect into arrays', 'Lists hold ordered items: levels, topics, tags.'],
        ['Nest structures', 'Objects inside objects model real-world data.'],
        ['Parse to native types', 'JSON.parse / YAML.load turn text into dicts and lists.']
      ]),
    regex: make('Regex matching engine', 'Pattern → tokens → match / capture',
      chain([['Pattern', '/^a[0-9]+$/'], ['Tokenize', '^ a [0-9] + $'], ['Scan text', 'cursor'], ['Match', 'span'], ['Capture', 'groups']]),
      [
        ['Write the pattern', 'Literals, character classes and anchors describe the shape.'],
        ['Compile to tokens', 'The engine turns the pattern into an internal state machine.'],
        ['Scan the input', 'The cursor advances through characters looking for a fit.'],
        ['Find a match', 'Anchors ^ and $ pin the match to the whole string.'],
        ['Extract groups', 'Parentheses capture parts for validation or replacement.']
      ]),
    sql: make('SQL query pipeline', 'SELECT → parse → plan → rows',
      chain([['SQL text', 'SELECT ...'], ['Parser', 'AST'], ['Planner', 'index or scan'], ['Executor', 'filter + join'], ['Result set', 'rows']]),
      [
        ['Write the query', 'SELECT, FROM, WHERE, JOIN, GROUP BY express what you want.'],
        ['Parse SQL', 'The database checks syntax and builds a query tree.'],
        ['Choose an execution plan', 'The optimizer picks indexes and join order for speed.'],
        ['Execute the plan', 'Rows are read, filtered, joined and aggregated.'],
        ['Return results', 'A table of rows comes back to your application.']
      ]),
    'db-design': make('Relational schema design', 'Entities → tables → keys → joins',
      [{x:40,y:60,w:190,h:62,title:'users',sub:'id (PK), name'},
       {x:315,y:60,w:190,h:62,title:'courses',sub:'id (PK), title'},
       {x:175,y:205,w:210,h:62,title:'enrollments',sub:'user_id (FK), course_id (FK)'},
       {x:540,y:205,w:180,h:62,title:'Indexes',sub:'fast lookups'}],
      [
        ['Identify entities', 'Each real-world thing becomes a table with columns.'],
        ['Pick primary keys', 'A stable unique id identifies every row.'],
        ['Link with foreign keys', 'enrollments connects users to courses without duplication.'],
        ['Normalize the data', 'Split repeated facts to avoid update anomalies.'],
        ['Add indexes', 'Indexes speed up WHERE and JOIN at a small write cost.']
      ], [[0,2],[1,2],[2,3]]),
    nodejs: make('Node.js non-blocking I/O', 'One thread, many concurrent requests',
      chain([['Request', 'HTTP'], ['Event loop', 'single thread'], ['libuv pool', 'async I/O'], ['Callback', 'promise'], ['Response', 'JSON']]),
      [
        ['A request arrives', 'Node accepts thousands of connections cheaply.'],
        ['Event loop dispatches', 'Fast JS runs immediately; slow I/O is offloaded.'],
        ['libuv handles I/O', 'File, DNS and DB operations run in the background.'],
        ['Promise resolves', 'The completion callback re-enters the event loop.'],
        ['Response is sent', 'The server serves the next request without waiting.']
      ]),
    'http-apis': make('HTTP request → response', 'The web’s request/response contract',
      chain([['Client', 'browser'], ['DNS + TCP', 'connect'], ['Request', 'GET /api'], ['Server', 'route + logic'], ['Response', '200 JSON']]),
      [
        ['Client builds a request', 'Method, URL, headers and optional body.'],
        ['Resolve & connect', 'DNS maps the host to an IP; TCP/TLS opens a secure channel.'],
        ['Send the request', 'GET, POST, PUT or DELETE hits an API endpoint.'],
        ['Server processes', 'Auth, validation, database lookup and business logic.'],
        ['Send the response', 'Status code + headers + JSON body return to the client.']
      ]),
    react: make('React render cycle', 'State → virtual DOM → commit',
      chain([['State', 'useState'], ['Render', 'component fn'], ['Virtual DOM', 'JSX tree'], ['Diff', 'reconcile'], ['DOM commit', 'paint']]),
      [
        ['State changes', 'setState or props notify React that UI must update.'],
        ['Component re-renders', 'Your function returns a fresh JSX description.'],
        ['Virtual DOM built', 'A lightweight JS tree represents the desired UI.'],
        ['Reconciliation diffs', 'React compares old vs new to find minimal changes.'],
        ['DOM is patched', 'Only changed nodes are committed — fast and predictable.']
      ]),
    tailwind: make('Utility-first styling', 'Classes → generated CSS → UI',
      chain([['Class names', 'flex px-4'], ['Scanner', 'find classes'], ['CSS engine', 'generate rules'], ['Purge', 'ship used only'], ['Styled UI', 'responsive']]),
      [
        ['Compose utilities', 'Small single-purpose classes build complex layouts inline.'],
        ['Scan templates', 'Tailwind watches your HTML/JSX for class names.'],
        ['Generate CSS', 'Only the used utilities are produced, with variants.'],
        ['Optimize for production', 'Unused CSS is dropped for tiny bundles.'],
        ['Iterate fast', 'Design tokens keep spacing and colours consistent.']
      ]),
    'data-structures': make('Choosing a data structure', 'Shape decides speed',
      [{x:40,y:55,w:200,h:58,title:'Array',sub:'O(1) index, O(n) insert'},
       {x:40,y:190,w:200,h:58,title:'Stack / Queue',sub:'O(1) push & pop'},
       {x:320,y:125,w:190,h:62,title:'Hash map',sub:'O(1) average lookup'},
       {x:580,y:125,w:140,h:62,title:'Tree / Graph',sub:'hierarchy'}],
      [
        ['Know the access pattern', 'Index by position? Look up by key? Traverse a hierarchy?'],
        ['Arrays for ordered data', 'Fast indexing, costly insertion in the middle.'],
        ['Stacks & queues for flow', 'LIFO for undo/DFS; FIFO for tasks/BFS.'],
        ['Hash maps for keys', 'Constant-time average lookup with a hash function.'],
        ['Trees & graphs for relations', 'DOM, folders, routes and networks are graphs.']
      ], [[0,2],[1,2],[2,3]]),
    algorithms: make('Algorithm design loop', 'Understand → design → prove → optimize',
      chain([['Problem', 'inputs / goals'], ['Pattern', 'greedy / DP'], ['Pseudocode', 'steps'], ['Complexity', 'time & space'], ['Test', 'edge cases']]),
      [
        ['Define the problem', 'Clarify inputs, outputs and constraints.'],
        ['Pick a strategy', 'Divide & conquer, two pointers, greedy, DP or BFS/DFS.'],
        ['Write clear steps', 'Turn the idea into pseudocode before coding.'],
        ['Analyze cost', 'Measure time and memory with Big-O.'],
        ['Verify correctness', 'Test edge cases, empty inputs and large datasets.']
      ]),
    'big-o': make('Complexity growth', 'How runtime scales with input size n',
      [{x:35,y:55,w:170,h:54,title:'O(1)',sub:'constant'},
       {x:230,y:115,w:170,h:54,title:'O(log n)',sub:'binary search'},
       {x:425,y:175,w:170,h:54,title:'O(n)',sub:'linear scan'},
       {x:600,y:235,w:130,h:54,title:'O(n²)',sub:'nested loops'}],
      [
        ['O(1) — constant', 'Hash lookup or array index: same cost for 10 or 10M items.'],
        ['O(log n) — logarithmic', 'Binary search halves the search space each step.'],
        ['O(n) — linear', 'One pass over every item, like finding a maximum.'],
        ['O(n²) — quadratic', 'Every item compared with every other item.'],
        ['Measure the dominant term', 'Big-O ignores constants and focuses on growth as n explodes.']
      ], [[0,1],[1,2],[2,3]]),
    'how-internet-works': make('A packet’s journey', 'Browser → DNS → ISP → server → back',
      chain([['Browser', 'URL'], ['DNS', 'IP address'], ['TCP / TLS', 'connection'], ['Server', 'web app'], ['Page', 'HTML/CSS/JS']]),
      [
        ['Type a URL', 'The browser splits scheme, host and path.'],
        ['Resolve DNS', 'DNS translates the domain name into an IP address.'],
        ['Open a secure connection', 'TCP handshake + TLS certificate verification.'],
        ['Request the resource', 'Your ISP routes packets across backbone networks to the server.'],
        ['Render the response', 'Packets return; the browser parses and paints the page.']
      ]),
    networking: make('OSI / TCP-IP layers', 'Encapsulation from app to wire',
      chain([['Application', 'HTTP / DNS'], ['Transport', 'TCP / UDP'], ['Internet', 'IP'], ['Link', 'Ethernet / Wi-Fi'], ['Physical', 'bits']]),
      [
        ['Application layer', 'HTTP, DNS, SMTP produce the payload.'],
        ['Transport layer', 'TCP adds ports, ordering and reliability; UDP stays fast.'],
        ['Internet layer', 'IP adds source and destination addresses for routing.'],
        ['Link layer', 'MAC addresses and frames move between hops.'],
        ['Physical layer', 'Electrical, radio or optical signals carry the bits.']
      ]),
    docker: make('Docker layered images', 'Shared base + immutable layers',
      [{x:35,y:60,w:190,h:56,title:'Base image',sub:'OS + runtime'},
       {x:275,y:60,w:190,h:56,title:'Dependencies',sub:'pip / npm'},
       {x:515,y:60,w:190,h:56,title:'App code',sub:'COPY . .'},
       {x:275,y:205,w:210,h:62,title:'Container',sub:'writable layer'}],
      [
        ['Start from a base', 'A minimal OS or runtime image is reused across projects.'],
        ['Install dependencies', 'Each Dockerfile instruction creates a cached layer.'],
        ['Add your code', 'Only changed layers rebuild — fast iteration.'],
        ['Run a container', 'A writable layer sits on top of the immutable image.'],
        ['Ship anywhere', 'Same image runs on laptop, CI and production servers.']
      ], [[0,1],[1,2],[1,3],[2,3]]),
    cicd: make('CI/CD pipeline', 'Commit → build → test → deploy',
      chain([['Push', 'git commit'], ['Build', 'install + bundle'], ['Test', 'unit + e2e'], ['Artifact', 'image / zip'], ['Deploy', 'production']]),
      [
        ['Push to the repo', 'A webhook triggers the pipeline automatically.'],
        ['Build reproducibly', 'Dependencies install and code compiles in a clean runner.'],
        ['Run automated tests', 'Lint, unit and integration checks gate the release.'],
        ['Produce an artifact', 'A versioned image or bundle is stored and signed.'],
        ['Deploy safely', 'Roll out to staging then production with quick rollback.']
      ]),
    cybersecurity: make('Defense in depth', 'Layered security controls',
      chain([['Identity', 'MFA / SSO'], ['Network', 'firewall / TLS'], ['App', 'validation'], ['Data', 'encrypt'], ['Monitor', 'alerts']]),
      [
        ['Verify identity', 'Strong authentication and least-privilege access.'],
        ['Protect the channel', 'TLS, firewalls and segmentation limit exposure.'],
        ['Harden the application', 'Input validation, patching and safe dependencies.'],
        ['Protect data', 'Encrypt at rest and in transit; back up regularly.'],
        ['Detect & respond', 'Logs, monitoring and incident playbooks close the loop.']
      ]),
    cryptography: make('Encryption flow', 'Plaintext → cipher → decrypt',
      chain([['Plaintext', 'message'], ['Key', 'secret / pair'], ['Cipher', 'AES / RSA'], ['Ciphertext', 'unreadable'], ['Decrypt', 'original']]),
      [
        ['Start with a message', 'Plaintext is any data you want to protect.'],
        ['Choose a key', 'Symmetric shares one secret; asymmetric uses public + private.'],
        ['Apply the cipher', 'An algorithm mixes data with the key (AES, ChaCha20, RSA).'],
        ['Transmit safely', 'Ciphertext reveals nothing without the key.'],
        ['Recover plaintext', 'The intended receiver decrypts and verifies integrity.']
      ]),
    auth: make('Authentication & sessions', 'Credentials → token → protected route',
      chain([['Login', 'user + pass'], ['Verify', 'hash + salt'], ['Issue token', 'JWT / session'], ['Attach', 'Authorization'], ['Access', 'allowed / 401']]),
      [
        ['Submit credentials', 'Never store or transmit plain passwords without TLS.'],
        ['Verify safely', 'Compare hashed passwords (bcrypt/Argon2) with a salt.'],
        ['Issue a token', 'A signed JWT or server-side session identifies the user.'],
        ['Send on each request', 'The client attaches the token in the Authorization header.'],
        ['Authorize', 'The server checks signature, expiry and permissions.']
      ]),
    kubernetes: make('Kubernetes orchestration', 'Cluster → pod → service → ingress',
      chain([['Ingress', 'routing'], ['Service', 'stable IP'], ['Deployment', 'replicas'], ['Pod', 'container'], ['Scheduler', 'node']]),
      [
        ['Traffic enters', 'Ingress routes host/path rules into the cluster.'],
        ['Service load-balances', 'A stable virtual IP spreads traffic across healthy pods.'],
        ['Deployment declares state', 'Desired replica count, image version and rollout strategy.'],
        ['Pods run containers', 'The smallest deployable unit holds one or more containers.'],
        ['Scheduler self-heals', 'Pods are placed on nodes and restarted if they fail.']
      ]),
    'system-design': make('Scalable system architecture', 'Handle millions of requests',
      [{x:30,y:120,w:130,h:58,title:'Users',sub:'global'},
       {x:215,y:120,w:140,h:58,title:'Load balancer',sub:'L7 routing'},
       {x:410,y:55,w:140,h:58,title:'App tier',sub:'stateless'},
       {x:410,y:190,w:140,h:58,title:'Cache',sub:'Redis / CDN'},
       {x:620,y:120,w:110,h:58,title:'DB',sub:'replicas'}],
      [
        ['Users arrive globally', 'Traffic is spread across regions with a CDN.'],
        ['Load balancer distributes', 'Health checks remove failing instances automatically.'],
        ['App tier scales out', 'Stateless servers can be added horizontally.'],
        ['Cache absorbs reads', 'Hot data served in microseconds protects the database.'],
        ['Database scales', 'Read replicas, sharding and backups keep data durable.']
      ], [[0,1],[1,2],[1,3],[2,4],[3,4]]),
    pwa: make('PWA offline flow', 'Service worker as a local proxy',
      chain([['Browser', 'request'], ['SW fetch', 'intercept'], ['Cache', 'offline assets'], ['Network', 'when online'], ['App', 'instant load']]),
      [
        ['Request starts', 'The browser asks for the app shell or a lesson file.'],
        ['Service worker intercepts', 'A background script controls requests for the scope.'],
        ['Check local cache', 'Cached HTML, JS, CSS and videos reply instantly.'],
        ['Fetch from network', 'When online, fresh data updates the cache.'],
        ['Installable app', 'Manifest + SW give you a home-screen icon and offline mode.']
      ]),
    'machine-learning': make('Supervised learning loop', 'Data → features → model → prediction',
      chain([['Dataset', 'labels'], ['Features', 'vectors'], ['Train', 'gradient descent'], ['Model', 'weights'], ['Predict', 'new input']]),
      [
        ['Collect labeled data', 'Input examples paired with the correct output.'],
        ['Engineer features', 'Normalize, encode and select informative signals.'],
        ['Train the model', 'Optimize weights to reduce a loss function on training data.'],
        ['Validate generalization', 'Check held-out data to catch overfitting.'],
        ['Predict on new data', 'Run inference and measure real-world accuracy.']
      ]),
    'deep-learning': make('Neural network forward pass', 'Layers of learned representations',
      chain([['Input', 'features'], ['Linear + bias', 'Wx + b'], ['Activation', 'ReLU / GELU'], ['Loss + backprop', 'gradients'], ['Prediction', 'softmax']]),
      [
        ['Feed in inputs', 'Each feature enters the first layer as a number.'],
        ['Weighted sum', 'Neurons multiply inputs by learned weights and add bias.'],
        ['Non-linear activation', 'ReLU/GELU lets the network model complex patterns.'],
        ['Backpropagation', 'Gradients flow backward to update weights with an optimizer.'],
        ['Output probabilities', 'Softmax turns logits into class probabilities.']
      ]),
    'llm-basics': make('How an LLM answers', 'Tokens → context → attention → tokens',
      chain([['Prompt', 'text'], ['Tokenizer', 'tokens'], ['Attention', 'context'], ['Decoder', 'next token'], ['Stream', 'answer']]),
      [
        ['Write a prompt', 'Instructions + examples + question form the input.'],
        ['Tokenize', 'Text is split into subword tokens and embedded as vectors.'],
        ['Self-attention', 'The model weighs relationships between all tokens in context.'],
        ['Predict the next token', 'Layers produce a probability distribution for what comes next.'],
        ['Generate the answer', 'Tokens are sampled and streamed back until the response ends.']
      ]),
    'web-security': make('Web threat & defense map', 'Input → trust boundary → defense',
      chain([['Untrusted input', 'form / URL'], ['Validation', 'allow-list'], ['Sanitize', 'escape output'], ['Policy', 'CSP / CORS'], ['Safe render', 'protected']]),
      [
        ['Treat all input as hostile', 'Query strings, headers and JSON can be forged.'],
        ['Validate on the server', 'Check type, length and allowed values (never client-only).'],
        ['Escape on output', 'Context-aware encoding prevents XSS in HTML, JS and CSS.'],
        ['Enforce policies', 'CSP, CORS, SameSite cookies and parameterized queries.'],
        ['Ship safely', 'Least privilege plus security headers reduce blast radius.']
      ]),
    websockets: make('WebSocket upgrade', 'HTTP handshake → persistent duplex',
      chain([['HTTP GET', 'Upgrade header'], ['101 Switching', 'handshake'], ['Open socket', 'full duplex'], ['Frames', 'live messages'], ['Close', 'clean teardown']]),
      [
        ['Send upgrade request', 'The client asks to switch protocols with an Upgrade header.'],
        ['Server accepts (101)', 'Handshake confirms the WebSocket connection.'],
        ['Persistent channel', 'One TCP connection stays open in both directions.'],
        ['Exchange frames', 'Low-overhead frames deliver chat, ticks and presence.'],
        ['Close gracefully', 'Close frames let both sides clean up resources.']
      ]),
    'web-performance': make('Critical rendering path', 'Bytes → pixels, fast',
      chain([['HTML', 'DOM'], ['CSS', 'CSSOM'], ['Render tree', 'layout'], ['Paint', 'layers'], ['Compose', '60fps']]),
      [
        ['Parse HTML early', 'Stream markup to build the DOM with minimal blocking.'],
        ['Deliver critical CSS', 'Inline or preload styles needed for first paint.'],
        ['Build the render tree', 'Combine DOM + CSSOM, excluding display:none nodes.'],
        ['Layout & paint', 'Compute geometry then paint pixels into layers.'],
        ['Optimize Core Web Vitals', 'Lazy-load media, compress assets, avoid layout shifts.']
      ]),
    'accessibility': make('Inclusive UI pipeline', 'Semantics → keyboard → screen reader',
      chain([['Semantic HTML', 'landmarks'], ['Keyboard', 'tab order'], ['ARIA', 'state / role'], ['Contrast', 'readable'], ['Assistive tech', 'usable']]),
      [
        ['Start with semantics', 'Use button, nav, main and headings — not styled divs.'],
        ['Support keyboard only', 'Every action reachable with Tab, Enter, Space and Escape.'],
        ['Add ARIA only when needed', 'Expose state (expanded, selected) without faking semantics.'],
        ['Check contrast & motion', 'WCAG AA contrast and respect prefers-reduced-motion.'],
        ['Test with real tools', 'Screen readers, zoom to 200% and automated audits.']
      ]),
  };

  function generic(pack){
    const topics = (pack.videoTheory && pack.videoTheory.keyTopics) || pack.topics || [];
    const shortTopics = topics.slice(0, 3).map(t => cut(t, 20)).join(' · ') || 'Core ideas';
    const nodes = chain([
      ['Prerequisite', cut(pack.prerequisites || 'Fundamentals', 18)],
      [cut(pack.name, 16), 'concept'],
      ['Core topics', shortTopics],
      ['Hands-on', (pack.levels || []).length + ' real levels'],
      ['Next step', cut(pack.nextName || 'Mastery', 18)]
    ]);
    return make(`${pack.name} — live learning map`, 'From prerequisite to your next concept',
      nodes,
      [
        ['Start from the foundation', `Prerequisite: ${pack.prerequisites || 'basic computer literacy'}.`, [0], -1],
        [`Understand ${pack.name}`, cut(pack.summary || pack.tagline || '', 130), [1], 0],
        ['Learn every core topic', (topics.slice(0, 6).join(' · ') || pack.topics.slice(0,6).join(' · ')), [2], 1],
        ['Practice with real levels', `${(pack.levels || []).length} guided levels: watch, run the live lab, solve checkpoints and quizzes.`, [3], 2],
        ['Climb to the next concept', pack.nextName ? `Complete this concept, then run: nexora install ${pack.nextId}` : 'You reached the top of the 120-concept ladder!', [4], 3]
      ]);
  }

  function svgMarkup(d){
    const defs = `<defs>
      <marker id="nxArr" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">
        <path d="M0 0 L9 4.5 L0 9 z" fill="var(--concept-accent)" opacity=".65"/>
      </marker>
      <filter id="nxGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>`;
    const edges = d.edges.map(([a,b], i) => {
      const A = d.nodes[a], B = d.nodes[b];
      if(!A || !B) return '';
      const x1 = A.x + A.w, y1 = A.y + A.h/2;
      const x2 = B.x, y2 = B.y + B.h/2;
      const forward = x2 >= x1;
      const sx = forward ? x1 : (A.x + A.w/2);
      const sy = y1;
      const ex = forward ? x2 : (B.x + B.w/2);
      const ey = y2;
      const c = forward ? `M${sx} ${sy} C${(sx+ex)/2} ${sy}, ${(sx+ex)/2} ${ey}, ${ex} ${ey}`
                        : `M${sx} ${sy} C${sx} ${(sy+ey)/2}, ${ex} ${(sy+ey)/2}, ${ex} ${ey}`;
      return `<path class="nx-d-edge" data-edge="${i}" d="${c}" fill="none" stroke="var(--concept-accent)" stroke-width="2" stroke-opacity=".28" marker-end="url(#nxArr)"/>
              <path class="nx-d-flow" data-flow="${i}" d="${c}" fill="none" stroke="var(--concept-accent)" stroke-width="2.6" stroke-dasharray="7 9" opacity="0"/>`;
    }).join('');
    const nodes = d.nodes.map((n, i) => `
      <g class="nx-d-node" data-node="${i}" transform="translate(${n.x},${n.y})">
        <rect width="${n.w}" height="${n.h}" rx="12" class="nx-d-box"/>
        <circle cx="15" cy="${n.h/2}" r="4" class="nx-d-dot"/>
        <text x="27" y="${n.h/2 - 3}" class="nx-d-title">${esc(cut(n.title, 18))}</text>
        <text x="27" y="${n.h/2 + 13}" class="nx-d-sub">${esc(cut(n.sub, 26))}</text>
      </g>`).join('');
    return `<svg class="nx-d-svg" viewBox="0 0 760 300" role="img" aria-label="${esc(d.title)}">${defs}
      <g class="nx-d-edges">${edges}</g><g class="nx-d-nodes">${nodes}</g></svg>`;
  }

  function render(pack, container){
    stop();
    rootEl = container;
    const d = DIAGRAMS[pack.id] || generic(pack);
    const n = d.steps.length;
    container.innerHTML = `
      <div class="nx-diagram">
        <div class="nx-diagram-head">
          <div>
            <span class="nx-diagram-tag">◉ LIVE DIAGRAM</span>
            <h2>${esc(d.title)}</h2>
            <p class="muted">${esc(d.subtitle)}</p>
          </div>
          <img class="nx-diagram-logo" src="./logos/${encodeURIComponent(pack.id)}.svg" alt="${esc(pack.name)} logo" />
        </div>
        <div class="nx-diagram-stage">${svgMarkup(d)}</div>
        <div class="nx-diagram-controls">
          <button class="btn btn-outline btn-small" id="nxDiagPrev" title="Previous step">⏮ Prev</button>
          <button class="btn btn-primary btn-small" id="nxDiagPlay">⏸ Pause</button>
          <button class="btn btn-outline btn-small" id="nxDiagNext" title="Next step">Next ⏭</button>
          <div class="nx-diag-dots">${d.steps.map((_,i)=>`<button class="nx-diag-dot" data-step="${i}" aria-label="Step ${i+1}"></button>`).join('')}</div>
          <span class="nx-diag-count" id="nxDiagCount">1 / ${n}</span>
        </div>
        <div class="nx-diagram-step" id="nxDiagStep">
          <span class="nx-diag-stepnum">1</span>
          <div><strong id="nxDiagTitle"></strong><p id="nxDiagText"></p></div>
        </div>
      </div>`;

    let idx = 0, playing = true;
    const nodes = Array.from(container.querySelectorAll('.nx-d-node'));
    const edges = Array.from(container.querySelectorAll('.nx-d-edge'));
    const flows = Array.from(container.querySelectorAll('.nx-d-flow'));
    const dots = Array.from(container.querySelectorAll('.nx-diag-dot'));

    function draw(){
      const step = d.steps[idx];
      const active = step[2] !== undefined
        ? (Array.isArray(step[2]) ? step[2] : [step[2]])
        : [idx % d.nodes.length];
      const edgeIdx = step[3] !== undefined
        ? step[3]
        : (idx === 0 ? -1 : Math.min(idx - 1, d.edges.length - 1));
      nodes.forEach((el, i) => el.classList.toggle('active', active.includes(i)));
      edges.forEach((el, i) => el.classList.toggle('active', i === edgeIdx));
      flows.forEach((el, i) => el.classList.toggle('active', i === edgeIdx));
      dots.forEach((el, i) => el.classList.toggle('active', i === idx));
      container.querySelector('#nxDiagCount').textContent = `${idx+1} / ${n}`;
      container.querySelector('#nxDiagStep .nx-diag-stepnum').textContent = String(idx+1);
      container.querySelector('#nxDiagTitle').textContent = step[0] || `Step ${idx+1}`;
      container.querySelector('#nxDiagText').textContent = step[1] || '';
    }
    function set(i){ idx = (i + n) % n; draw(); }
    function play(){
      stop();
      playing = true;
      container.querySelector('#nxDiagPlay').textContent = '⏸ Pause';
      timer = setInterval(() => set(idx + 1), 2200);
    }
    function pause(){
      stop(); playing = false;
      container.querySelector('#nxDiagPlay').textContent = '▶ Play';
    }
    container.querySelector('#nxDiagPrev').addEventListener('click', () => { set(idx-1); if(playing) play(); });
    container.querySelector('#nxDiagNext').addEventListener('click', () => { set(idx+1); if(playing) play(); });
    container.querySelector('#nxDiagPlay').addEventListener('click', () => playing ? pause() : play());
    dots.forEach(b => b.addEventListener('click', () => { set(Number(b.dataset.step)); if(playing) play(); }));
    draw();
    play();
  }

  window.NexoraDiagrams = { render, stop, count: Object.keys(DIAGRAMS).length };
})();
