"use client";

import { useSyncExternalStore } from "react";
import { format } from "date-fns";

const subscribe = () => () => {};

/** Uses the device clock (IST on your phone), not the server's UTC. */
function useNow() {
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 60000), () => null);
}

export function Greeting({ name }: { name: string }) {
  const minute = useNow();
  if (minute === null) return <span className="invisible">Hello</span>;
  const hour = new Date(minute * 60000).getHours();
  const text = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return <>{text}, {name}</>;
}

export function MonthName() {
  const minute = useNow();
  return <>{minute === null ? "this month" : format(new Date(minute * 60000), "MMMM")}</>;
}
