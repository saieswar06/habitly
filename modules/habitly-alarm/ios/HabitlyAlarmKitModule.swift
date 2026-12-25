import ExpoModulesCore
import Foundation

#if canImport(AlarmKit)
import AlarmKit
import AppIntents
import CryptoKit
import SwiftUI

@available(iOS 26.0, *)
private struct HabitlyAlarmMetadata: AlarmMetadata {
  let habitId: String
}

@available(iOS 26.0, *)
private struct HabitlyOpenAlarmIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Open Habitly"
  static let supportedModes: IntentModes = [.foreground(.immediate)]

  @Parameter(title: "Habit ID")
  var habitId: String

  @Parameter(title: "Alarm identifier")
  var alarmIdentifier: String

  init() {
    habitId = ""
    alarmIdentifier = ""
  }

  init(habitId: String, alarmIdentifier: String) {
    self.habitId = habitId
    self.alarmIdentifier = alarmIdentifier
  }

  func perform() async throws -> some IntentResult {
    var components = URLComponents()
    components.scheme = "habitly"
    components.host = "alarm"
    components.path = "/" + habitId
    components.queryItems = [URLQueryItem(name: "alarmId", value: alarmIdentifier)]

    guard let url = components.url else {
      throw IntentError.invalidAlarmURL
    }

    return .result(opensIntent: OpenURLIntent(url))
  }

  private enum IntentError: LocalizedError {
    case invalidAlarmURL

    var errorDescription: String? {
      "Unable to create the Habitly alarm URL."
    }
  }
}
#endif

public final class HabitlyAlarmKitModule: Module {
  public func definition() -> ModuleDefinition {
    Name("HabitlyAlarm")

    Function("isAvailable") { () -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return true
      }
      #endif
      return false
    }

    AsyncFunction("getAuthorizationStatus") { () async -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return AlarmManager.shared.authorizationState == .authorized
      }
      #endif
      return false
    }

    AsyncFunction("requestAuthorization") { () async -> [String: Any] in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        do {
          let state = try await AlarmManager.shared.requestAuthorization()
          return Self.authorizationResult(state)
        } catch {
          return [
            "status": "error",
            "authorized": false,
            "error": error.localizedDescription
          ]
        }
      }
      #endif
      return Self.unsupportedResult()
    }

    AsyncFunction("syncAlarms") { (serializedAlarms: String) async -> [String: Any] in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return await Self.syncAlarms(serializedAlarms)
      }
      #endif
      return Self.unsupportedResult()
    }

    AsyncFunction("cancelAll") { () async -> [String: Any] in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return Self.cancelAll()
      }
      #endif
      return Self.unsupportedResult()
    }

    AsyncFunction("dismissAlarm") { (identifier: String) async -> [String: Any] in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return Self.stopAlarm(identifier)
      }
      #endif
      return Self.unsupportedResult()
    }

    AsyncFunction("getScheduledAlarmCount") { () async -> Int in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return Self.scheduledAlarmCount()
      }
      #endif
      return 0
    }
  }

#if canImport(AlarmKit)
  private static let managedAlarmIDsKey = "com.habitly.alarmkit.managedAlarmIDs"

  private struct AlarmRecord: Decodable {
    let identifier: String
    let habitId: String
    let title: String
    let weekday: Int
    let time: String
    let sound: String
  }

  private enum InputError: LocalizedError {
    case invalidJSON
    case emptyField(String)
    case invalidWeekday(String)
    case invalidTime(String)
    case duplicateIdentifier(String)

    var errorDescription: String? {
      switch self {
      case .invalidJSON:
        return "serializedAlarms must be a JSON array of alarm records."
      case .emptyField(let field):
        return "Alarm record field '\(field)' must not be empty."
      case .invalidWeekday(let identifier):
        return "Alarm '\(identifier)' must use a weekday from 0 (Sunday) through 6 (Saturday)."
      case .invalidTime(let identifier):
        return "Alarm '\(identifier)' must use a valid 24-hour HH:mm time."
      case .duplicateIdentifier(let identifier):
        return "Alarm identifier '\(identifier)' appears more than once."
      }
    }
  }

  private static func unsupportedResult() -> [String: Any] {
    [
      "status": "unsupported",
      "authorized": false,
      "reason": "AlarmKit requires iOS 26 or later."
    ]
  }

  @available(iOS 26.0, *)
  private static func authorizationResult(
    _ state: AlarmManager.AuthorizationState
  ) -> [String: Any] {
    switch state {
    case .authorized:
      return ["status": "authorized", "authorized": true]
    case .denied:
      return ["status": "denied", "authorized": false]
    case .notDetermined:
      return ["status": "notDetermined", "authorized": false]
    @unknown default:
      return ["status": "unknown", "authorized": false]
    }
  }

  @available(iOS 26.0, *)
  private static func syncAlarms(_ serializedAlarms: String) async -> [String: Any] {
    let records: [AlarmRecord]
    do {
      guard let data = serializedAlarms.data(using: .utf8) else {
        throw InputError.invalidJSON
      }
      records = try JSONDecoder().decode([AlarmRecord].self, from: data)
      try validate(records)
    } catch {
      return [
        "status": "invalid",
        "scheduled": 0,
        "error": error.localizedDescription
      ]
    }

    let manager = AlarmManager.shared
    guard manager.authorizationState == .authorized else {
      let authorizationStatus =
        authorizationResult(manager.authorizationState)["status"] as? String ?? "unknown"
      return [
        "status": "unauthorized",
        "authorized": false,
        "authorizationStatus": authorizationStatus
      ]
    }

    let activeIDs: Set<UUID>
    do {
      activeIDs = Set(try manager.alarms.map(\.id))
    } catch {
      return [
        "status": "error",
        "scheduled": 0,
        "error": error.localizedDescription
      ]
    }

    let oldIDs = managedAlarmIDs()
    var failedCancellations: [UUID] = []
    for id in oldIDs where activeIDs.contains(id) {
      do {
        try manager.cancel(id: id)
      } catch {
        failedCancellations.append(id)
      }
    }
    if !failedCancellations.isEmpty {
      storeManagedAlarmIDs(failedCancellations)
      return [
        "status": "error",
        "scheduled": 0,
        "error": "Unable to replace one or more previously scheduled alarms."
      ]
    }
    storeManagedAlarmIDs([])

    var scheduledIDs: [UUID] = []
    do {
      for record in records {
        let id = stableAlarmID(for: record.identifier)
        let schedule = Alarm.Schedule.relative(
          Alarm.Schedule.Relative(
            time: Alarm.Schedule.Relative.Time(
              hour: Int(record.time.prefix(2))!,
              minute: Int(record.time.suffix(2))!
            ),
            repeats: .weekly([weekday(for: record.weekday)])
          )
        )
        let alert = AlarmPresentation.Alert(
          title: LocalizedStringResource(stringLiteral: record.title),
          secondaryButton: AlarmButton(
            text: LocalizedStringResource(stringLiteral: "Open"),
            textColor: .white,
            systemImageName: "arrow.up.right"
          ),
          secondaryButtonBehavior: .custom
        )
        let presentation = AlarmPresentation(
          alert: alert,
          countdown: nil,
          paused: nil
        )
        let attributes = AlarmAttributes(
          presentation: presentation,
          metadata: HabitlyAlarmMetadata(habitId: record.habitId),
          tintColor: .orange
        )
        let configuration = AlarmManager.AlarmConfiguration(
          countdownDuration: nil,
          schedule: schedule,
          attributes: attributes,
          stopIntent: nil,
          secondaryIntent: HabitlyOpenAlarmIntent(
            habitId: record.habitId,
            alarmIdentifier: record.identifier
          ),
          sound: alertSound(for: record.sound)
        )
        _ = try await manager.schedule(id: id, configuration: configuration)
        scheduledIDs.append(id)
      }
      storeManagedAlarmIDs(scheduledIDs)
      return ["status": "success", "scheduled": scheduledIDs.count]
    } catch {
      var rollbackFailures: [UUID] = []
      for id in scheduledIDs {
        do {
          try manager.cancel(id: id)
        } catch {
          rollbackFailures.append(id)
        }
      }
      storeManagedAlarmIDs(rollbackFailures)
      return [
        "status": "error",
        "scheduled": 0,
        "error": error.localizedDescription,
        "rollbackFailures": rollbackFailures.count
      ]
    }
  }

  @available(iOS 26.0, *)
  private static func validate(_ records: [AlarmRecord]) throws {
    var identifiers = Set<String>()
    for record in records {
      guard !record.identifier.isEmpty else {
        throw InputError.emptyField("identifier")
      }
      guard !record.habitId.isEmpty else {
        throw InputError.emptyField("habitId")
      }
      guard !record.title.isEmpty else {
        throw InputError.emptyField("title")
      }
      guard !record.sound.isEmpty else {
        throw InputError.emptyField("sound")
      }
      guard (0...6).contains(record.weekday) else {
        throw InputError.invalidWeekday(record.identifier)
      }
      guard isValidTime(record.time) else {
        throw InputError.invalidTime(record.identifier)
      }
      guard identifiers.insert(record.identifier).inserted else {
        throw InputError.duplicateIdentifier(record.identifier)
      }
    }
  }

  private static func isValidTime(_ time: String) -> Bool {
    let pieces = time.split(separator: ":", omittingEmptySubsequences: false)
    guard pieces.count == 2,
          pieces[0].count == 2,
          pieces[1].count == 2,
          pieces[0].utf8.allSatisfy({ (48...57).contains($0) }),
          pieces[1].utf8.allSatisfy({ (48...57).contains($0) }),
          let hour = Int(pieces[0]),
          let minute = Int(pieces[1]) else {
      return false
    }
    return (0...23).contains(hour) && (0...59).contains(minute)
  }

  @available(iOS 26.0, *)
  private static func weekday(for value: Int) -> Locale.Weekday {
    switch value {
    case 0: return .sunday
    case 1: return .monday
    case 2: return .tuesday
    case 3: return .wednesday
    case 4: return .thursday
    case 5: return .friday
    default: return .saturday
    }
  }

  @available(iOS 26.0, *)
  private static func alertSound(for identifier: String) -> AlertConfiguration.AlertSound {
    if identifier.lowercased() == "default" || identifier.lowercased() == "system" {
      return .default
    }
    return .named("alarm_\(identifier).wav")
  }

  @available(iOS 26.0, *)
  private static func stopAlarm(_ identifier: String) -> [String: Any] {
    let id = stableAlarmID(for: identifier)
    do {
      try AlarmManager.shared.stop(id: id)
      return ["status": "success"]
    } catch {
      return [
        "status": "error",
        "error": error.localizedDescription
      ]
    }
  }

  private static func stableAlarmID(for identifier: String) -> UUID {
    var bytes = Array(SHA256.hash(data: Data(identifier.utf8)).prefix(16))
    bytes[6] = (bytes[6] & 0x0F) | 0x50
    bytes[8] = (bytes[8] & 0x3F) | 0x80
    return UUID(uuid: (
      bytes[0], bytes[1], bytes[2], bytes[3],
      bytes[4], bytes[5], bytes[6], bytes[7],
      bytes[8], bytes[9], bytes[10], bytes[11],
      bytes[12], bytes[13], bytes[14], bytes[15]
    ))
  }

  @available(iOS 26.0, *)
  private static func cancelAll() -> [String: Any] {
    let manager = AlarmManager.shared
    let ids = managedAlarmIDs()
    let activeIDs: Set<UUID>
    do {
      activeIDs = Set(try manager.alarms.map(\.id))
    } catch {
      return [
        "status": "error",
        "cancelled": 0,
        "error": error.localizedDescription
      ]
    }

    var cancelled = 0
    var failedCancellations: [UUID] = []
    for id in ids where activeIDs.contains(id) {
      do {
        try manager.cancel(id: id)
        cancelled += 1
      } catch {
        failedCancellations.append(id)
      }
    }
    storeManagedAlarmIDs(failedCancellations)
    if !failedCancellations.isEmpty {
      return [
        "status": "error",
        "cancelled": cancelled,
        "error": "Unable to cancel one or more scheduled alarms."
      ]
    }
    return ["status": "success", "cancelled": cancelled]
  }

  @available(iOS 26.0, *)
  private static func scheduledAlarmCount() -> Int {
    let managedIDs = Set(managedAlarmIDs())
    guard !managedIDs.isEmpty else {
      return 0
    }
    do {
      return try AlarmManager.shared.alarms
        .filter { managedIDs.contains($0.id) }
        .count
    } catch {
      return -1
    }
  }

  private static func managedAlarmIDs() -> [UUID] {
    let values = UserDefaults.standard.stringArray(forKey: managedAlarmIDsKey) ?? []
    return values.compactMap(UUID.init(uuidString:))
  }

  private static func storeManagedAlarmIDs(_ ids: [UUID]) {
    UserDefaults.standard.set(ids.map(\.uuidString), forKey: managedAlarmIDsKey)
  }
#endif
}
