import { Share } from "react-native";

import { i18n } from "@/shared/i18n/i18n";
import { openMail } from "@/shared/mail/openMail";

import { getBreadcrumbs } from "./breadcrumbs";
import { getCurrentRoute } from "./currentRoute";
import { getDeviceContext } from "./deviceContext";
import { getErrorLogEntries } from "./errorLogStorage";
import { formatErrorReport, formatErrorReportSubject } from "./formatErrorReport";

export function buildErrorReportMail() {
  const t = i18n.getFixedT(null, "common");
  const context = getDeviceContext();
  return {
    subject: formatErrorReportSubject(t, context),
    body: formatErrorReport(t, {
      entries: getErrorLogEntries(),
      context,
      route: getCurrentRoute(),
      breadcrumbs: getBreadcrumbs(),
    }),
  };
}

export async function sendErrorReport() {
  const { subject, body } = buildErrorReportMail();
  try {
    await openMail(subject, body);
  } catch {
    await Share.share({ title: subject, message: body }).catch(() => {});
  }
}
