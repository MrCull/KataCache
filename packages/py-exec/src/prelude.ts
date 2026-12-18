/**
 * Python that runs once in each interpreter, before any learner code: the
 * ListNode and TreeNode helpers, the codecs that build them from case JSON and
 * encode returned ones back, a tracer that enforces the suite deadline, and
 * `_kata_run_case`, which runs one case in fresh globals and reports it as JSON.
 * Learner code compiles as "solution.py", so tracebacks and the tracer can
 * tell it apart from ours.
 */
export const PRELUDE = String.raw`
import io, json, re, sys, time, traceback

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        return f"ListNode({self.val!r})"

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return f"TreeNode({self.val!r})"

_MAX_NODES = 200_000
_SOLUTION = "solution.py"
_RECURSION_LIMIT = 3000
_compiled = None

def _decode(codec, value):
    if codec == "list":
        head = None
        for v in reversed(value):
            head = ListNode(v, head)
        return head
    if codec == "tree":
        if not value:
            return None
        root = TreeNode(value[0])
        queue, q, i = [root], 0, 1
        while q < len(queue) and i < len(value):
            node = queue[q]
            q += 1
            if i < len(value) and value[i] is not None:
                node.left = TreeNode(value[i])
                queue.append(node.left)
            i += 1
            if i < len(value) and value[i] is not None:
                node.right = TreeNode(value[i])
                queue.append(node.right)
            i += 1
        return root
    return value

def _encode(codec, value):
    if codec == "list":
        out, seen, node = [], set(), value
        while node is not None:
            if not isinstance(node, ListNode):
                raise TypeError(f"Expected a ListNode or None, got {type(node).__name__}.")
            if id(node) in seen:
                raise ValueError("The returned list loops back on itself (it has a cycle).")
            if len(out) >= _MAX_NODES:
                raise ValueError(f"The returned list is longer than {_MAX_NODES} nodes.")
            seen.add(id(node))
            out.append(node.val)
            node = node.next
        return out
    if codec == "tree":
        out, seen, queue, q = [], set(), [value], 0
        while q < len(queue):
            node = queue[q]
            q += 1
            if node is None:
                out.append(None)
                continue
            if not isinstance(node, TreeNode):
                raise TypeError(f"Expected a TreeNode or None, got {type(node).__name__}.")
            if id(node) in seen:
                raise ValueError("The returned tree reaches the same node twice.")
            if len(seen) >= _MAX_NODES:
                raise ValueError(f"The returned tree has more than {_MAX_NODES} nodes.")
            seen.add(id(node))
            out.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
        while out and out[-1] is None:
            out.pop()
        return out
    return value

class _Timeout(BaseException):
    pass

class _Tracer:
    """Counts the lines of learner code that run, and stops a case that passes the deadline."""

    def __init__(self, deadline):
        self.deadline = deadline
        self.lines = 0

    def call(self, frame, event, arg):
        return self.line if frame.f_code.co_filename == _SOLUTION else None

    def line(self, frame, event, arg):
        if event == "line":
            self.lines += 1
            if self.lines % 1000 == 0 and time.monotonic() > self.deadline:
                raise _Timeout()
        return self.line

def _snake(name):
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()

def _error(e):
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == _SOLUTION]
    where = f"Line {frames[-1].lineno}: " if frames else ""
    return where + "".join(traceback.format_exception_only(type(e), e)).strip()

def _plain(value, what):
    try:
        return json.loads(json.dumps(value, allow_nan=False))
    except (TypeError, ValueError):
        raise TypeError(f"{what} returned {type(value).__name__} {value!r:.80}, which can't be compared with the expected value.") from None

def _kata_compile(source):
    global _compiled
    _compiled = None
    try:
        _compiled = compile(source, _SOLUTION, "exec")
        return "null"
    except SyntaxError as e:
        message = f"{type(e).__name__}: {e.msg}"
        return json.dumps({"line": e.lineno or 1, "column": e.offset or 1, "message": message})

def _call_function(scope, entry, codecs, args):
    name = _snake(entry)
    fn = scope.get(name)
    if not callable(fn):
        raise NameError(f"Define a function named {name}.")
    decoded = [_decode(c, a) for c, a in zip(codecs["params"], args)]
    return _plain(_encode(codecs["returns"], fn(*decoded)), name)

def _drive_class(scope, entry, voids, args):
    cls = scope.get(entry)
    if not isinstance(cls, type):
        raise NameError(f"Define a class named {entry}.")
    ctor, calls = args
    results = []
    try:
        obj = cls(*ctor)
    except Exception as e:
        return {"results": results, "error": {"call": 0, "message": _error(e)}}
    for i, call in enumerate(calls, 1):
        name, rest = call[0], call[1:]
        try:
            method = getattr(obj, _snake(name), None)
            if not callable(method):
                raise AttributeError(f"{entry} has no method {_snake(name)}.")
            value = method(*rest)
            results.append(None if name in voids else _plain(value, _snake(name)))
        except Exception as e:
            return {"results": results, "error": {"call": i, "message": _error(e)}}
    return {"results": results}

def _kata_run_case(request_json, seconds_left, output_limit):
    request = json.loads(request_json)
    out = io.StringIO()
    saved = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    sys.setrecursionlimit(_RECURSION_LIMIT)
    tracer = _Tracer(time.monotonic() + seconds_left)
    scope = {"__name__": "solution", "ListNode": ListNode, "TreeNode": TreeNode}
    report = None
    sys.settrace(tracer.call)
    try:
        exec(_compiled, scope)
        if request.get("classEntry") is not None:
            value = _drive_class(scope, request["entry"], request["classEntry"]["voidMethods"], request["args"])
        else:
            value = _call_function(scope, request["entry"], request["codecs"], request["args"])
        report = {"outcome": "returned", "value": value}
    except _Timeout:
        report = {"outcome": "timeout"}
    except MemoryError:
        report = {"outcome": "memory"}
    except RecursionError as e:
        report = {"outcome": "threw", "error": _error(e) + "\nYour code went more than about 3,000 calls deep."}
    except BaseException as e:
        report = {"outcome": "threw", "error": _error(e)}
    finally:
        sys.settrace(None)
        sys.stdout, sys.stderr = saved
    stdout = out.getvalue()
    if len(stdout.encode()) > output_limit:
        stdout = stdout.encode()[:output_limit].decode(errors="ignore") + "\n[output truncated]"
    report["stdout"] = stdout
    report["lines"] = tracer.lines
    return json.dumps(report)
`
