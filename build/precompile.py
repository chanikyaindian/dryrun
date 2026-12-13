"""Run under the bundled Pyodide version during the production build."""
import sys

# Only change modules loaded during startup. Keep the rest of the distribution
# intact so that imports outside the startup set still have their source.
stdlib = f'/lib/python{sys.version_info.major}{sys.version_info.minor}.zip'
loaded = {
    path.removeprefix(stdlib + '/')
    for module in list(sys.modules.values())
    if (path := getattr(module, '__file__', '')) and path.startswith(stdlib + '/')
}

import importlib.util
import marshal
import zipfile

with zipfile.ZipFile(stdlib) as original, zipfile.ZipFile('/compiled.zip', 'w') as result:
    for entry in original.infolist():
        name = entry.filename
        data = original.read(entry)
        if name in loaded and name.endswith('.py'):
            code = compile(data, stdlib + '/' + name, 'exec', dont_inherit=True)
            # Standard 16-byte timestamp header. The zip contains only the
            # bytecode for these modules, so no source timestamp check is needed.
            data = importlib.util.MAGIC_NUMBER + bytes(12) + marshal.dumps(code)
            name += 'c'
        result.writestr(zipfile.ZipInfo(name), data, compress_type=zipfile.ZIP_DEFLATED)
