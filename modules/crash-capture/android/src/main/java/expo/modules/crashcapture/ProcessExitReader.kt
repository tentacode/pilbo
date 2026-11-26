package expo.modules.crashcapture

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context

const val MAXIMUM_TRACE_LENGTH = 4000

private const val PREFERENCES_NAME = "crash-capture"
private const val LAST_HANDLED_EXIT_KEY = "lastHandledExitTimestamp"
private const val MINIMUM_PRINTABLE_RUN = 4

object ProcessExitReader {
  fun readUnhandledExit(context: Context): ApplicationExitInfo? {
    val lastHandledTimestamp = preferences(context).getLong(LAST_HANDLED_EXIT_KEY, -1)
    if (lastHandledTimestamp < 0) {
      return null
    }
    return latestExit(context)?.takeIf { it.timestamp > lastHandledTimestamp }
  }

  fun markHandled(context: Context) {
    val timestamp = latestExit(context)?.timestamp ?: 0
    preferences(context).edit().putLong(LAST_HANDLED_EXIT_KEY, timestamp).apply()
  }

  fun reasonName(exit: ApplicationExitInfo): String = when (exit.reason) {
    ApplicationExitInfo.REASON_ANR -> "anr"
    ApplicationExitInfo.REASON_CRASH -> "crash"
    ApplicationExitInfo.REASON_CRASH_NATIVE -> "crash-native"
    ApplicationExitInfo.REASON_LOW_MEMORY -> "low-memory"
    ApplicationExitInfo.REASON_EXIT_SELF -> "exit-self"
    ApplicationExitInfo.REASON_SIGNALED -> "signaled"
    ApplicationExitInfo.REASON_USER_REQUESTED -> "user-requested"
    ApplicationExitInfo.REASON_USER_STOPPED -> "user-stopped"
    ApplicationExitInfo.REASON_DEPENDENCY_DIED -> "dependency-died"
    ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> "excessive-resource-usage"
    ApplicationExitInfo.REASON_INITIALIZATION_FAILURE -> "initialization-failure"
    ApplicationExitInfo.REASON_PERMISSION_CHANGE -> "permission-change"
    else -> "other"
  }

  fun readTrace(exit: ApplicationExitInfo): String? {
    val isReadable = exit.reason == ApplicationExitInfo.REASON_ANR
    val isTombstone = exit.reason == ApplicationExitInfo.REASON_CRASH_NATIVE
    if (!isReadable && !isTombstone) {
      return null
    }
    return try {
      exit.traceInputStream?.use { stream ->
        val bytes = stream.readBytes()
        val text = if (isTombstone) printableRuns(bytes) else String(bytes)
        text.take(MAXIMUM_TRACE_LENGTH)
      }
    } catch (_: Throwable) {
      null
    }
  }

  // Native crash traces are binary tombstones (protobuf): keep only their readable parts
  private fun printableRuns(bytes: ByteArray): String {
    val runs = mutableListOf<String>()
    val run = StringBuilder()
    for (byte in bytes) {
      val character = byte.toInt().toChar()
      if (character in ' '..'~') {
        run.append(character)
      } else {
        if (run.length >= MINIMUM_PRINTABLE_RUN) {
          runs.add(run.toString())
        }
        run.clear()
      }
    }
    if (run.length >= MINIMUM_PRINTABLE_RUN) {
      runs.add(run.toString())
    }
    return runs.joinToString("\n")
  }

  private fun latestExit(context: Context): ApplicationExitInfo? {
    val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
    return activityManager.getHistoricalProcessExitReasons(context.packageName, 0, 1).firstOrNull()
  }

  private fun preferences(context: Context) =
    context.getSharedPreferences(PREFERENCES_NAME, Context.MODE_PRIVATE)
}
