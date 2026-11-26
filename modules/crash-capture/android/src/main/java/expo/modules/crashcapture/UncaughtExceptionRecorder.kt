package expo.modules.crashcapture

import android.content.Context
import java.io.File

object UncaughtExceptionRecorder {
  private const val FILE_NAME = "crash-capture-last-exception.txt"

  fun install(context: Context) {
    val file = file(context)
    val previousHandler = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
      try {
        file.writeText("${System.currentTimeMillis()}\n${throwable.stackTraceToString().take(MAXIMUM_TRACE_LENGTH)}")
      } catch (_: Throwable) {
      }
      previousHandler?.uncaughtException(thread, throwable)
    }
  }

  fun read(context: Context): RecordedException? {
    val file = file(context)
    if (!file.exists()) {
      return null
    }
    return try {
      val content = file.readText()
      val separatorIndex = content.indexOf('\n')
      RecordedException(
        occurredAt = content.substring(0, separatorIndex).toLong(),
        trace = content.substring(separatorIndex + 1)
      )
    } catch (_: Throwable) {
      null
    }
  }

  fun clear(context: Context) {
    file(context).delete()
  }

  private fun file(context: Context) = File(context.filesDir, FILE_NAME)
}

data class RecordedException(val occurredAt: Long, val trace: String)
