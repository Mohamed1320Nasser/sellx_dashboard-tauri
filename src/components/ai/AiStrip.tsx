import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpLeft, Moon, Sparkles } from "lucide-react";
import { useDailyDigest } from "../../hooks/api/useDailyDigest";

const dayName = (day: string) => new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

/** The dashboard's one line for the AI add-on: last night's note and a question box that opens the assistant */
const AiStrip: React.FC<{ ask?: boolean }> = ({ ask = true }) => {
  const navigate = useNavigate();
  const { data } = useDailyDigest();
  const [q, setQ] = useState("");
  const d = data?.digests[0];

  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-primary-100 bg-gradient-to-l from-primary-50/70 to-white px-3 py-2.5 shadow-sm lg:flex-row lg:items-center lg:gap-4" aria-label="المساعد الذكي">
      <Link to="/assistant#summary" className="group flex min-w-0 flex-1 items-center gap-2 text-sm">
        {d ? <Moon className="h-4 w-4 flex-shrink-0 text-primary-600" /> : <Sparkles className="h-4 w-4 flex-shrink-0 text-primary-600" />}
        <span className="flex-shrink-0 font-semibold text-gray-900">{d ? `ملخص ${dayName(d.day)}:` : "المساعد الذكي"}</span>
        <span className="min-w-0 truncate text-gray-600 group-hover:text-gray-900">{d ? d.note ?? "اضغط لعرض أرقام اليوم" : data ? "أول ملخص يومي يُكتب الليلة" : "اسأل عن مبيعاتك وعملائك بكلامك"}</span>
        <ArrowUpLeft className="h-3.5 w-3.5 flex-shrink-0 text-primary-600 opacity-0 transition group-hover:opacity-100" />
      </Link>
      {ask && (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = q.trim();
          navigate("/assistant", text.length >= 3 ? { state: { question: text } } : undefined);
        }}
        className="flex flex-shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-white p-1 focus-within:border-primary-300 lg:w-80"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={300}
          dir="auto"
          placeholder="اسأل محلك… كم ربحت الأسبوع ده؟"
          aria-label="اسأل محلك"
          className="min-w-0 flex-1 border-0 bg-transparent px-2 py-1 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-0"
        />
        <button type="submit" className="flex-shrink-0 rounded-lg bg-primary-600 px-3 py-1 text-xs font-semibold text-white hover:bg-primary-700">
          اسأل
        </button>
      </form>
      )}
    </section>
  );
};

export default AiStrip;
