"""A suite owns one compiled program. Each case gets a fresh globals dictionary."""
import contextlib
import json
import re
from collections import deque


class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right


def decode(data, codec):
    if codec == 'list':
        head = None
        for value in reversed(data):
            head = ListNode(value, head)
        return head
    if codec == 'tree':
        if not data:
            return None
        root = TreeNode(data[0])
        queue = deque([root])
        values = iter(data[1:])
        while queue:
            parent = queue.popleft()
            for side in ('left', 'right'):
                value = next(values, None)
                if value is not None:
                    child = TreeNode(value)
                    setattr(parent, side, child)
                    queue.append(child)
        return root
    return data


def encode(node, codec):
    if codec == 'json':
        return node
    values, seen = [], set()
    queue = deque([node])
    while queue:
        item = queue.popleft()
        if item is None:
            if codec == 'tree':
                values.append(None)
            continue
        if id(item) in seen:
            raise ValueError('The result contains a cycle or repeated node.')
        seen.add(id(item))
        values.append(item.val)
        if codec == 'list':
            queue.append(item.next)
        else:
            queue.extend((item.left, item.right))
    while values and values[-1] is None:
        values.pop()
    return values


def snake(name):
    return re.sub('[A-Z]', lambda m: '_' + m[0].lower(), name)


def detail(error):
    frame = error.__traceback__
    location = ''
    while frame:
        if frame.tb_frame.f_code.co_filename == 'solution.py':
            location = f'Line {frame.tb_lineno}: '
        frame = frame.tb_next
    return f'{location}{type(error).__name__}: {error}'[:4000]


def calls(cls, args, voids):
    results, index = [], 0
    try:
        obj = cls(*args[0])
        for index, (name, *params) in enumerate(args[1], 1):
            result = getattr(obj, snake(name))(*params)
            results.append(None if name in voids else result)
        return dict(results=results)
    except BaseException as error:
        return dict(results=results, error=dict(call=index, message=detail(error)))


class Output:
    def __init__(self, limit):
        self.data = bytearray()
        self.limit = limit

    def write(self, text):
        room = self.limit - len(self.data)
        if room:
            self.data.extend(text[:room].encode('utf8', 'replace')[:room])
        return len(text)

    def flush(self):
        pass


def prepare(source):
    global program
    try:
        program = compile(source, 'solution.py', 'exec')
    except SyntaxError as error:
        return json.dumps(dict(line=error.lineno or 1, column=max(1, error.offset or 1), message=error.msg[:2000]))


def run_case(payload):
    case = json.loads(payload)
    out = Output(case['limit'])
    env = dict(ListNode=ListNode, TreeNode=TreeNode, __name__='solution')
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        try:
            exec(program, env)
            name, args = case['entry'], case['args']
            if 'classEntry' in case:
                value = calls(env[name], args, case['classEntry']['voidMethods'])
            else:
                codecs = case['codecs']
                params = [decode(arg, kind) for arg, kind in zip(args, codecs['params'])]
                value = encode(env[snake(name)](*params), codecs['returns'])
            return json.dumps(dict(outcome='returned', value=value, stdout=out.data.decode('utf8', 'ignore')), allow_nan=False)
        except BaseException as error:
            return json.dumps(dict(outcome='threw', error=detail(error), stdout=out.data.decode('utf8', 'ignore')))
