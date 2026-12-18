// Run with go run coast-forecast-practice.go.
// This server listens only on loopback and closes when the program exits.
package main

import (
	practiceFmt "fmt"
	practiceHTTP "net/http"
	"net/http/httptest"
	practiceOS "os"
	"time"
)

func main() {
	server := httptest.NewTLSServer(practiceHTTP.HandlerFunc(func(w practiceHTTP.ResponseWriter, r *practiceHTTP.Request) {
		if r.Method != "GET" || r.URL.EscapedPath() != "/v1/stations/North%2FBay" || r.Header.Get("Accept") != "application/json" {
			practiceHTTP.Error(w, "check the method, station path and Accept header", 400)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Query().Get("day") {
		case "high tide":
			practiceFmt.Fprint(w, `{"wave_cm":42}`)
		case "calm":
			practiceFmt.Fprint(w, `{"wave_cm":0}`)
		case "unknown":
			practiceFmt.Fprint(w, `{}`)
		default:
			w.WriteHeader(practiceHTTP.StatusServiceUnavailable)
		}
	}))
	client := server.Client()
	client.Timeout = 5 * time.Second
	failed := false
	for _, row := range []struct {
		day     string
		height  int
		wantErr bool
	}{
		{"high tide", 42, false},
		{"calm", 0, false},
		{"unknown", 0, true},
		{"outage", 0, true},
	} {
		height, err := fetch(client.Do, server.URL, "North/Bay", row.day)
		result := "PASS"
		if height != row.height || (err != nil) != row.wantErr {
			result = "FAIL"
			failed = true
		}
		practiceFmt.Printf("%s  %s  height=%d  error=%v\n", result, row.day, height, err)
	}
	server.Close()
	if failed {
		practiceOS.Exit(1)
	}
}
