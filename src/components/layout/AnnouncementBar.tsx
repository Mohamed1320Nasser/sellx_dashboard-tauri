import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Info, X } from "lucide-react";
import { adminService } from "../../services/adminService";
import { useOfflineStore } from "../../offline/runtime";

const KEY = "sellx-announcements-closed";
const closedIds = (): number[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};

/** Messages from SellX to every shop (maintenance, news); each can be closed once read */
const AnnouncementBar: React.FC = () => {
  const [closed, setClosed] = useState(closedIds);
  // signed in without internet: nothing to ask the server
  const local = useOfflineStore((s) => s.offlineSession);
  const { data } = useQuery({
    queryKey: ["announcements"],
    queryFn: adminService.activeAnnouncements,
    enabled: !local,
    staleTime: 5 * 60_000,
    refetchInterval: 10 * 60_000,
    retry: false,
  });
  const shown = (data ?? []).filter((a) => !closed.includes(a.id));
  if (!shown.length) return null;
  const close = (id: number) => {
    // keep only ids still running, so the list never grows
    const next = [...closed.filter((c) => data?.some((a) => a.id === c)), id];
    localStorage.setItem(KEY, JSON.stringify(next));
    setClosed(next);
  };
  return (
    <div className="mb-4 space-y-2">
      {shown.map((a) => {
        const warn = a.level === "WARNING";
        const Icon = warn ? AlertTriangle : Info;
        return (
          <div key={a.id} role="status" className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${warn ? "border-amber-200 bg-amber-50 text-amber-900" : "border-primary-100 bg-primary-50 text-primary-900"}`}>
            <Icon className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <p className="min-w-0 flex-1">{a.message}</p>
            <button type="button" onClick={() => close(a.id)} aria-label="إغلاق الإعلان" className="flex-shrink-0 rounded p-0.5 opacity-60 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default AnnouncementBar;
