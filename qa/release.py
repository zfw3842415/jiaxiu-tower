"""Pack the offline entry point and its exact project sources, without renders."""
from pathlib import Path
from subprocess import run
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent.parent
target = root / '甲秀楼-Threejs源码.zip'
for args in ([], ['--offline']):
    run(['node', 'build.mjs', *args], cwd=root, check=True)
base = ['.gitignore', '.gitattributes', '.nojekyll', 'README.md', 'SOURCES.md', 'index.html', 'package.json',
        'package-lock.json', 'build.mjs', 'qa/guiyang.osm.json',
        'qa/survey.py', 'qa/release.py', '甲秀楼-离线超清.html', '.github/workflows/materials.yml',
        '.github/workflows/carvings.yml', '.github/workflows/architecture.yml', '.github/workflows/foliage.yml']
files = {name: root / name for name in base}
for glob in ('src/*.js', 'src/index.html', 'src/*.png', 'qa/*.mjs',
             'tools/*.py', 'tools/*.mjs', 'materials/*.blend', 'materials/*.webp', 'materials/*.json'):
    for path in sorted(root.glob(glob)):
        files[path.relative_to(root).as_posix()] = path
license_path = root / 'node_modules' / 'three' / 'LICENSE'
files['THREE-LICENSE.txt'] = license_path if license_path.exists() else root / 'THREE-LICENSE.txt'
for key, file in files.items():
    if not file.is_file() or root not in file.resolve().parents:
        raise FileNotFoundError(key)
with ZipFile(target, 'w', compression=ZIP_DEFLATED, compresslevel=9) as archive:
    for name, path in files.items():
        archive.write(path, name)
with ZipFile(target, 'r') as archive:
    assert archive.testzip() is None
    assert set(archive.namelist()) == set(files)
    for name, path in files.items():
        assert archive.read(name) == path.read_bytes(), name
    print('OK', len(files), 'files,', target.stat().st_size, 'bytes')
