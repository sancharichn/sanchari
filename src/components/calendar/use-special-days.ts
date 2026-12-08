"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadCalendarDays, saveCalendarDays } from "@/actions/calendar-days";
import { cleanSpecialDays, type SpecialDay } from "@/lib/special-days";
import type { SaveState } from "./special-days-editor";

const DEVICE_KEY = "sanchari-calendar-special-days";

function readDevice(): SpecialDay[] {
  try {
    return cleanSpecialDays(JSON.parse(localStorage.getItem(DEVICE_KEY) ?? "[]"));
  } catch {
    return [];
  }
}

function writeDevice(days: SpecialDay[]) {
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(days));
  } catch {
    // Private mode or full storage: the list still works for this visit.
  }
}

/**
 * Your special days: from your account when signed in (with this device's list carried over the
 * first time), otherwise from this device. Every change is kept on the device straight away and,
 * for members, saved to the account a moment later.
 */
export function useSpecialDays() {
  const [days, setDays] = useState<SpecialDay[]>([]);
  const [saveState, setSaveState] = useState<SaveState>("device");
  const [isMember, setIsMember] = useState(false);
  const signedIn = useRef(false);
  const timer = useRef<number>();

  useEffect(() => {
    const local = readDevice();
    setDays(local);
    loadCalendarDays()
      .then(async (account) => {
        if (account === null) return;
        signedIn.current = true;
        setIsMember(true);
        if (account.length === 0 && local.length > 0) {
          const saved = await saveCalendarDays(local);
          setDays(saved.days);
        } else {
          setDays(account);
          writeDevice(account);
        }
        setSaveState("account");
      })
      .catch(() => setSaveState("device"));
  }, []);

  const update = useCallback((next: SpecialDay[]) => {
    setDays(next);
    writeDevice(next);
    if (!signedIn.current) return;
    setSaveState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      saveCalendarDays(next)
        .then((r) => setSaveState(r.ok ? "account" : "error"))
        .catch(() => setSaveState("error"));
    }, 600);
  }, []);

  return { days, update, saveState, signedIn: isMember };
}
