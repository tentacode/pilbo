package expo.modules.crashcapture

import android.app.Application
import expo.modules.core.interfaces.ApplicationLifecycleListener

class CrashCaptureApplicationLifecycleListener : ApplicationLifecycleListener {
  override fun onCreate(application: Application) {
    UncaughtExceptionRecorder.install(application)
  }
}
