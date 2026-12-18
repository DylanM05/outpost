// The desktop server and the browser feed expose the same three pages.
const sites = [
  { site: "Kelp Steps", finds: [
    { id: "limpet", detail: "A ridged cone fixed to the rock above the waterline." },
    { id: "blenny", detail: "A mottled fish peering out of a crevice." },
    { id: "wrack", detail: "Olive ribbons with paired air bladders." },
  ] },
  { site: "Lantern Cove", finds: [
    { id: "anemone", detail: "A ring of red tentacles closes as the tide falls." },
    { id: "limpet", detail: "A pale shell nestled in a shallow hollow." },
    { id: "prawn", detail: "Long antennae sweep the shaded pool." },
  ] },
  { site: "Basalt Arch", finds: [
    { id: "urchin", detail: "Purple spines turn slowly beneath the ledge." },
    { id: "chiton", detail: "Eight overlapping plates follow the curve of the stone." },
    { id: "star", detail: "Five orange arms span a patch of mussels." },
  ] },
];

const pages = sites.map(site => JSON.stringify(JSON.stringify(site))).join(",\n        ");

const browser = `
    fetch := func(id int) ([]byte, error) {
        if id < 1 || id > len(pages) {
            return nil, fmt.Errorf("unknown site")
        }
        return []byte(pages[id-1]), nil
    }
    var clock int64
    now := func() int64 { clock++; return clock }`;

const desktop = `
    server := shoreTest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        for i, page := range pages {
            if r.Method == http.MethodGet && r.URL.Path == fmt.Sprintf("/sites/%d", i+1) {
                w.Header().Set("Content-Type", "application/json")
                fmt.Fprint(w, page)
                return
            }
        }
        http.NotFound(w, r)
    }))
    defer server.Close()
    client := server.Client()
    client.Timeout = 5 * shoreTime.Second
    fetch := func(id int) ([]byte, error) {
        return download(client.Do, server.URL, id)
    }
    now := func() int64 { return shoreTime.Now().Unix() }
    fmt.Println("Low tide survey | Type list to begin, help for commands, quit to exit.")`;

export function shoreProgram(code: string, host: "browser" | "desktop") {
  const imports = host === "desktop" ? 'import (shoreTest "net/http/httptest"; shoreTime "time")' : "";
  return code.replace(/^[ \t]*package[ \t]+main\b/m, 'package main\nimport shoreOS "os"\n' + imports) + `

func main() {
    pages := []string{
        ${pages},
    }
    ${host === "desktop" ? desktop : browser}
    if err := guide(shoreOS.Stdin, shoreOS.Stdout, len(pages), fetch, now); err != nil {
        fmt.Fprintln(shoreOS.Stderr, err)
    }
}
`;
}
