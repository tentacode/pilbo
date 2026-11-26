package expo.modules.crashcapture

import android.content.Context
import android.os.Process
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CrashCaptureModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("CrashCapture")

    Function("getLastExitInfo") {
      lastExitInfo()
    }

    Function("clearLastExitInfo") {
      UncaughtExceptionRecorder.clear(context)
      ProcessExitReader.markHandled(context)
    }

    Function("simulateUnexpectedExit") {
      Process.killProcess(Process.myPid())
    }
  }

  private fun lastExitInfo(): Map<String, Any?>? {
    val recordedException = UncaughtExceptionRecorder.read(context)
    val exit = ProcessExitReader.readUnhandledExit(context)
    if (recordedException == null && exit == null) {
      return null
    }
    return mapOf(
      "reason" to (exit?.let { ProcessExitReader.reasonName(it) } ?: "crash"),
      "occurredAt" to (exit?.timestamp ?: recordedException?.occurredAt)?.toDouble(),
      "description" to exit?.description,
      "trace" to (recordedException?.trace ?: exit?.let { ProcessExitReader.readTrace(it) })
    )
  }
}
