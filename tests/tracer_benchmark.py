"""Compare the local tracer to the pre-upgrade implementation on CPython."""

import asyncio
from pathlib import Path
from statistics import median
import subprocess
from time import perf_counter
from types import ModuleType


BASELINE = 'c0d25f615180483086aba0396c55a306124403a0'
ROOT = Path(__file__).resolve().parents[1]
CASES = [
    ('Output only', 'for i in range(2000): print(i)', False),
    ('Recorded output', 'for i in range(1300): print(i)', True),
    ('Arithmetic', 'total=0\nfor i in range(1800):\n    total+=i\nprint(total)', True),
]


def load_tracer(name, source):
    module = ModuleType(name)
    exec(compile(source, 'tracer.py', 'exec'), module.__dict__)
    return module.run_trace_async


def main():
    baseline = subprocess.check_output(['git', 'show', BASELINE + ':py/tracer.py'], cwd=ROOT)
    versions = {
        'before': load_tracer('before', baseline),
        'after': load_tracer('after', (ROOT / 'py/tracer.py').read_bytes()),
    }
    for label, source, record in CASES:
        timings = {key: [] for key in versions}
        for iteration in range(17):
            for key in (versions if iteration % 2 else reversed(versions)):
                sizes = []
                options = {'compact': True} if key == 'after' else {}
                start = perf_counter()
                result = asyncio.run(versions[key](
                    source, on_output=lambda text: sizes.append(len(text)), record=record, **options
                ))
                timings[key].append((perf_counter() - start) * 1000)
                if iteration == 16:
                    print(f'{label} {key} | {median(timings[key]):.2f} ms median | '
                          f'{len(result.encode())} JSON bytes | {len(sizes)} callbacks')


if __name__ == '__main__':
    main()
