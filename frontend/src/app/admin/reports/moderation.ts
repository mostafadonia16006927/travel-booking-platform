import { api } from "@/api/axios";
import { reportsPath } from "../../blog/contract";

export type Report = {
  _id: string;
  targetType: "post" | "comment";
  targetId: string;
  reason: string;
  createdAt: string;
};

export const moderationActions = ["dismiss", "hide", "delete"] as const;
export type ModerationAction = (typeof moderationActions)[number];

export async function listReports(page: number, signal: AbortSignal) {
  const { data } = await api.get<
    | Report[]
    | {
        items: Report[];
        total: number;
        pageSize: number;
      }
  >(reportsPath, { params: { page }, signal });
  if (Array.isArray(data))
    return {
      items: data,
      total: data.length,
      pageSize: Math.max(data.length, 1),
    };
  if (
    !Array.isArray(data?.items) ||
    !Number.isSafeInteger(data.total) ||
    !Number.isSafeInteger(data.pageSize) ||
    data.pageSize < 1
  ) {
    throw new Error("Unsupported reports response");
  }
  return data;
}

export function resolveReport(reportId: string, action: ModerationAction) {
  return api.patch(`${reportsPath}/${encodeURIComponent(reportId)}`, {
    action,
  });

}
    

