# Checks the packed filesystem index before anything boots it: the programs
# Linux starts first must exist and be runnable, or the machine panics with
# "can't execute '/sbin/init'". Prints what it found either way.
import json
import posixpath
import sys

S_IFMT, S_IFDIR, S_IFREG, S_IFLNK = 0o170000, 0o040000, 0o100000, 0o120000

root = json.load(open(sys.argv[1]))["fsroot"]


def entry(path, depth=0):
    """Follows symlinks (in the path and at the end) like the kernel would."""
    node, parts, walked = root, [p for p in path.split("/") if p], ""
    for i, part in enumerate(parts):
        match = next((e for e in node if e[0] == part), None)
        if match is None:
            return None, walked + "/" + part
        walked += "/" + part
        if match[3] & S_IFMT == S_IFLNK and depth < 16:
            target = match[6]
            base = posixpath.dirname(walked)
            rest = "/".join(parts[i + 1:])
            resolved = posixpath.normpath(posixpath.join(base, target, rest))
            return entry(resolved, depth + 1)
        if i < len(parts) - 1:
            if match[3] & S_IFMT != S_IFDIR:
                return None, walked
            node = match[-1]
        else:
            return match, walked
    return None, walked


problems = []
for path in ["/sbin/init", "/bin/sh", "/lib/ld-musl-i386.so.1", "/usr/bin/python3", "/usr/bin/sudo", "/bin/bash"]:
    found, resolved = entry(path)
    if found is None:
        problems.append(f"{path} -> {resolved}: missing")
        print(f"[check-fs] {path:26} -> {resolved}: MISSING")
        continue
    mode = found[3]
    ok = mode & S_IFMT == S_IFREG and mode & 0o111
    print(f"[check-fs] {path:26} -> {resolved:30} mode {oct(mode)} uid {found[4]}{'' if ok else '  NOT RUNNABLE'}")
    if not ok:
        problems.append(f"{path} -> {resolved}: mode {oct(mode)}")

if problems:
    sys.exit("[check-fs] the packed filesystem can't boot:\n  " + "\n  ".join(problems))
print("[check-fs] boot programs are present and runnable")
