import ExpoModulesCore

public class CrashCaptureModule: Module {
  public func definition() -> ModuleDefinition {
    Name("CrashCapture")

    Function("simulateUnexpectedExit") { () -> Void in
      kill(getpid(), SIGKILL)
    }
  }
}
