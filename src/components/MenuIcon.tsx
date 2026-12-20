const paths = {
  orders: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 13l3 3 5-6",
  crates: "M3 7l9-4 9 4v11l-9 4-9-4zM3 7l9 4 9-4m-9 4v11M8 5l9 4v4",
  supplies: "M3 7h18v13H3zM8 7V4h8v3m-4 4v5m-2.5-2.5h5",
  locker: "M5 3h14v18H5zM9 7h6m-6 3h6m-6 5v2",
  map: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16",
  list: "M4 5h1 M9 5h11 M4 12h1 M9 12h11 M4 19h1 M9 19h11",
  projects: "M3 19V5h7l2 3h9v11z M4 11h16",
  notebook: "M6 3h14v18H6z M3 7h5 M3 12h5 M3 17h5 M12 3v8l2.5-2 2.5 2V3",
  back: "M20 12H4 M11 5l-7 7 7 7",
  next: "M4 12h16 M13 5l7 7-7 7",
  done: "M4 13l5 5L20 6",
  locked: "M5 10h14v11H5z M8 10V7a4 4 0 018 0v3",
  open: "M9 6l6 6-6 6",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  restore: "M3 10a9 9 0 1 1 2 8M3 4v6h6m3-3v5l4 2",
  system: "M3 4h18v13H3zM8 21h8m-4-4v4",
  light: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  dark: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  focus: "M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M9 12h6",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
  guide: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  debug: "M4 5h16v14H4zM8 9l3 3-3 3m5 0h3",
  profile: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  erase: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 5v5m4-5v5",
  close: "m6 6 12 12M6 18 18 6",
  radio: "M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-2 2v7",
};

export function MenuIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
