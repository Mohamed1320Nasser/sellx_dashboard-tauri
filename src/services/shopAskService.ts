import { apiClient } from "./apiClient";
import type { BuilderConfig, BuilderResult } from "./reportBuilderService";

export interface AskCustomer {
  id: number;
  name: string;
}

export type ShopAnswer =
  | {
      answered: true;
      answer: string;
      title: string;
      config: BuilderConfig;
      compare: { from: string; to: string; totals: Record<string, number>; count: number } | null;
      result: BuilderResult & { shown: number };
      /** the customer the question was about (found by the server) and others with a similar name */
      customer?: AskCustomer;
      similar?: AskCustomer[];
    }
  | { answered: false; answer: string; suggestions: string[]; choices?: AskCustomer[] };

/** "Ask your shop" (AI add-on): a question in plain words → the matching report and a short answer */
export const shopAskService = {
  /** clientId: the customer picked when the name fit several */
  ask: async (companyId: number, question: string, clientId?: number): Promise<ShopAnswer> => {
    const res: any = await apiClient.post("/shop-ask", { question, ...(clientId && { clientId }) }, { params: { companyId }, timeout: 60_000 });
    return res.data.data;
  },
};
