import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bot } from "lucide-react";
import AskShop from "../components/ai/AskShop";
import DailyDigestCard from "../components/ai/DailyDigestCard";
import { useAiStatus } from "../hooks/api/useAiStatus";
import { aiOn } from "../services/invoiceAiService";
import { useDailyDigest } from "../hooks/api/useDailyDigest";
import { useSessionAuthStore } from "../stores/sessionAuthStore";

/** AI add-on: ask the shop in plain words, and the nightly summaries */
const AiAssistant: React.FC = () => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const { data: ai, isLoading } = useAiStatus(companyId);
  const location = useLocation();
  const question = (location.state as { question?: string } | null)?.question;
  // kept here: the ask card may mount only after the AI status has loaded
  const [handedOver] = useState(question);
  const { data: digest } = useDailyDigest();
  const navigate = useNavigate();

  // the question from the dashboard is asked once; a reload must not ask it again
  useEffect(() => {
    if (question) navigate(`${location.pathname}${location.hash}`, { replace: true, state: null });
  }, [question]); // eslint-disable-line react-hooks/exhaustive-deps

  // from the bell or the dashboard line: straight to the summary once it is on screen
  useEffect(() => {
    if (location.hash === "#summary" && digest) document.getElementById("summary")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash, digest]);

  return (
    <div className="w-full space-y-6">
      <div className="flex items-start gap-3">
        <span className="ai-btn flex h-11 w-11 items-center justify-center rounded-xl">
          <Bot className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">المساعد الذكي</h1>
          <p className="text-sm text-gray-500">اسأل عن محلك بكلامك، وملخص كل يوم بالليل</p>
        </div>
      </div>

      {isLoading ? null : !aiOn(ai, "shop_ask") && !aiOn(ai, "daily_digest") ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center">
          <p className="font-semibold text-gray-800">المساعد الذكي غير مفعّل لهذا المحل</p>
          <p className="mt-1 text-sm text-gray-500">تواصل معنا لتفعيل ميزات الذكاء الاصطناعي.</p>
        </div>
      ) : (
        <>
          {aiOn(ai, "shop_ask") && <AskShop companyId={companyId} status={ai} initialQuestion={handedOver} />}
          {aiOn(ai, "daily_digest") && (
            <div id="summary" className="scroll-mt-24">
              <DailyDigestCard />
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AiAssistant;
