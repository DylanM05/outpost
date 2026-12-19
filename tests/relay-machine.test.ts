// Drives the real relay machine in Node: setup, typing into the shell, checks,
// saving the home directory, and reset. Skipped until `npm run vm` has built
// the machine into public/vm.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkCode, exportFilesCode, loadWorkspaceCode, saveWorkspaceCode, seedCode, setupCode, type CheckReply, type ExportReply } from "../src/relay/checks";
import type { RelayMachine } from "../src/relay/machine";
import { machineBuilt, startMachine } from "./relay-support";

// Unzips a download in the machine, as root, putting the permissions the zip
// records back, and reports what came out.
function unzipped(data: string, top: string) {
  return `
import base64, io, zipfile
archive = zipfile.ZipFile(io.BytesIO(base64.b64decode(${JSON.stringify(data)})))
shutil.rmtree("/tmp/unzipped", ignore_errors=True)
links = {}
for info in archive.infolist():
    kind = stat.S_IFMT(info.external_attr >> 16)
    if kind == stat.S_IFLNK:
        links[info.filename] = archive.read(info).decode()
        os.symlink(links[info.filename], os.path.join("/tmp/unzipped", info.filename))
        continue
    path = archive.extract(info, "/tmp/unzipped")
    if not info.is_dir():
        os.chmod(path, (info.external_attr >> 16) & 0o777)
top = "/tmp/unzipped/${top}"
result = {
    "names": sorted(archive.namelist()),
    "links": links,
    "modes": {i.filename: stat.filemode(i.external_attr >> 16) for i in archive.infolist()},
    "tags": run("git tag", top, root=True).out.split(),
    "log": run("git log --format=%s", top, root=True).out.splitlines(),
    "status": run("git status --porcelain", top, root=True).out,
}
`;
}

async function typeLine(machine: RelayMachine, line: string) {
  const prompt = machine.nextPrompt();
  machine.type(line + "\r");
  return prompt;
}

describe.skipIf(!machineBuilt)("relay machine", () => {
  let machine: RelayMachine;
  beforeAll(async () => {
    machine = await startMachine();
  }, 120_000);
  afterAll(() => machine?.destroy());

  it("runs code in the check agent", async () => {
    expect(await machine.call("result = sh('whoami') + ' ' + sh('pwd')")).toBe("ranger /home/ranger");
  });

  it("runs setup as the player and checks the result", async () => {
    await machine.call(setupCode("mkdir -p relay/logs\necho 'link up' > relay/logs/today.log"));
    const reply = await machine.call<CheckReply>(
      checkCode(
        'expect("today.log", read("~/relay/logs/today.log"), "link up\\n")\ncheck("owned by the player", owner("~/relay") == "ranger")',
        'check("a hidden check", is_dir("relay"))',
        "",
        "files",
      ),
    );
    expect(reply.error).toBeNull();
    expect(reply.checks.map((c) => [c.passed, c.hidden])).toEqual([[true, false], [true, false], [true, true]]);
    expect(reply.events[0].data).toMatchObject({ root: "~", cwd: "~", entries: [["relay", [["logs", [["today.log", null]]]]]] });
  });

  it("follows the shell's directory and history", async () => {
    expect(await typeLine(machine, "cd relay/logs")).toBe("/home/ranger/relay/logs");
    const reply = await machine.call<CheckReply>(
      checkCode('expect("cwd", cwd(), "~/relay/logs")\ncheck("ran cd", ran("cd"))\ncheck("no ls", not ran("ls"))', "", "", "console"),
    );
    expect(reply.checks.map((c) => c.passed)).toEqual([true, true, true]);
  });

  it("reports a failed expectation with what it found", async () => {
    const reply = await machine.call<CheckReply>(checkCode('expect("cwd", cwd(), "~", "Use cd to go home.")', "", "", "console"));
    expect(reply.checks[0]).toMatchObject({ passed: false, detail: "Expected '~', found '~/relay/logs'. Use cd to go home." });
  });

  it("saves and restores the workspace", async () => {
    const saved = await machine.call<string>(saveWorkspaceCode(1_000_000));
    await machine.reset();
    expect(await machine.call("result = exists('~/relay')")).toBe(false);
    await machine.call(loadWorkspaceCode(saved));
    await machine.restartShell();
    expect(await machine.call("result = [read('~/relay/logs/today.log'), owner('~/relay/logs'), 'cd relay/logs' in history()]")).toEqual([
      "link up\n",
      "ranger",
      true,
    ]);
  }, 60_000);

  it("seeds writable project files and keeps the originals private", async () => {
    await machine.reset();
    await machine.call(seedCode("demo", { "README.md": "hi\n", "pkg/a.py": "x = 1\n" }, true));
    expect(await machine.call('result = [read("demo/pkg/a.py"), owner("demo/pkg/a.py"), owner("demo/pkg")]'))
      .toEqual(["x = 1\n", "ranger", "ranger"]);
    expect(await machine.call('result = original("demo/pkg/a.py")')).toBe("x = 1\n");
    expect(await machine.call('result = run("cat /var/lib/outpost/originals/demo/README.md").code')).not.toBe(0);
  });

  it("replaces a partial project when a workspace restore fails", async () => {
    await machine.reset();
    await machine.call(setupCode("mkdir demo && touch demo/stale.py"));
    await machine.call(seedCode("demo", { "README.md": "fresh" }, true));
    expect(await machine.call('result = [read("demo/README.md"), exists("demo/stale.py"), owner("demo")]'))
      .toEqual(["fresh", false, "ranger"]);
  });

  it("refreshes originals without replacing a saved workspace", async () => {
    await machine.reset();
    await machine.call(setupCode("mkdir demo && echo edited > demo/README.md"));
    const saved = await machine.call<string>(saveWorkspaceCode(1_000_000));
    await machine.reset();
    await machine.call(seedCode("demo", { "README.md": "new\n" }, false));
    expect(await machine.call('result = exists("~/demo")')).toBe(false);
    await machine.call(loadWorkspaceCode(saved));
    expect(await machine.call('result = [read("demo/README.md"), original("demo/README.md")]'))
      .toEqual(["edited\n", "new\n"]);
  }, 60_000);

  it("sees same-size edits after a checkout, including unstaged changes and commit -a", async () => {
    await machine.reset();
    await machine.call(setupCode(`player_git
mkdir meter && cd meter
git init -q
echo A=12 > reading
echo B=12 > notes
git add .
git commit -qm initial
git switch -qc branch
echo A=24 > reading
git commit -qam second
git switch -q main`));
    await machine.restartShell();
    await typeLine(machine, "cd meter && echo A=14 > reading && echo B=14 > notes && git add reading");
    expect(await machine.call(`result = [git("show :reading", "meter"), git("show :notes", "meter"), git("diff --name-only", "meter"), git("show branch:reading", "meter")]`))
      .toEqual(["A=14", "B=12", "notes", "A=24"]);
  }, 60_000);

  // v86 answers some filesystem requests late; a late answer used to land in
  // the restored machine and hang it.
  it("survives a reset straight after reading files", async () => {
    for (let round = 0; round < 6; round++) {
      await machine.reset();
      await machine.call(setupCode("echo hi > note.txt"));
      await machine.restartShell();
      expect(await machine.call("result = [read('~/note.txt'), len(history())]")).toEqual(["hi\n", 0]);
    }
  }, 120_000);

  it("exports ~/project as a zip with its Git history, as the player sees it", async () => {
    await machine.reset();
    await machine.call(setupCode(`player_git
mkdir -p project/fleet/__pycache__ project/.pytest_cache project/empty
cd project
git init -q
printf 'print("hi")\\n' > fleet/main.py
printf '#!/bin/sh\\necho run\\n' > run.sh
chmod +x run.sh
git add fleet/main.py run.sh
git commit -qm "First flight"
git tag v1.0
echo '# more' >> fleet/main.py
git commit -qam "Second flight"
echo cached > fleet/__pycache__/main.cpython-312.pyc
echo cached > .pytest_cache/README.md
ln -s /etc/shadow shadow
echo ls > ~/.bash_history`));
    await machine.call(setupCode("echo hidden > /home/ranger/project/root-only.txt && chmod 600 /home/ranger/project/root-only.txt", true));
    const reply = await machine.call<ExportReply>(exportFilesCode("ship-it", 5_000_000));
    expect(reply).toMatchObject({ status: "ok", name: "project.zip", leftOut: 1 });
    const bytes = Buffer.from(reply.data!, "base64");
    expect(bytes.subarray(0, 2).toString()).toBe("PK");

    const found = await machine.call<{ names: string[]; links: Record<string, string>; modes: Record<string, string>; tags: string[]; log: string[]; status: string }>(
      unzipped(reply.data!, "project"),
    );
    expect(found.names).toEqual(expect.arrayContaining(["project/", "project/fleet/main.py", "project/run.sh", "project/empty/", "project/.git/HEAD"]));
    expect(found.names.filter((name) => /__pycache__|\.pytest_cache|bash_history|root-only/.test(name))).toEqual([]);
    expect(found.links).toEqual({ "project/shadow": "/etc/shadow" });
    expect(found.modes["project/run.sh"]).toBe("-rwxr-xr-x");
    expect(found.tags).toEqual(["v1.0"]);
    expect(found.log).toEqual(["Second flight", "First flight"]);
    expect(found.status).toBe("?? shadow\n");
  }, 120_000);

  it("exports the home folder when there's no project, and refuses one that's too big", async () => {
    await machine.reset();
    await machine.call(setupCode("mkdir -p notes/__pycache__ && echo 'link up' > notes/today.txt && echo ls > .bash_history && echo x > notes/__pycache__/a.pyc"));
    const reply = await machine.call<ExportReply>(exportFilesCode("grep-the-faults", 5_000_000));
    expect(reply).toMatchObject({ status: "ok", name: "grep-the-faults.zip", leftOut: 0 });
    const found = await machine.call<{ names: string[] }>(unzipped(reply.data!, "grep-the-faults"));
    expect(found.names).toEqual(expect.arrayContaining(["grep-the-faults/", "grep-the-faults/notes/today.txt"]));
    expect(found.names.filter((name) => /__pycache__|bash_history/.test(name))).toEqual([]);

    await machine.call(setupCode("head -c 200000 /dev/urandom > noise.bin"));
    expect(await machine.call<ExportReply>(exportFilesCode("grep-the-faults", 100_000))).toEqual({
      status: "too-big",
      name: "grep-the-faults.zip",
      data: null,
      leftOut: 0,
    });
  }, 120_000);
});
