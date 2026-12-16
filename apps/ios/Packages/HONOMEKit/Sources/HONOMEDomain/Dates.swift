/// The day rules (docs/design/direction.md "日付", docs/ux/recording.md): a day starts at 5:00, so
/// what is eaten between 0:00 and 5:00 belongs to the day before. The source of truth is
/// packages/domain/src/dates.ts; both run the shared cases in packages/domain/cases.

/// The hour at which a new day starts.
public let dayStartHour = 5

/// Minutes from the start of the day (5:00): a day's 0:00 to 4:59 come after its 23:59. Times
/// within a day are compared this way.
/// - Parameters:
///   - hour: The hour, 0 to 23.
///   - minute: The minute, 0 to 59.
/// - Returns: Minutes from 5:00, 0 to 1439.
public func minuteOfDay(hour: Int, minute: Int) -> Int {
  ((hour - dayStartHour + 24) % 24) * 60 + minute
}
