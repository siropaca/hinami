import SwiftUI

extension View {
  /// Lets the development build show its screen over the window. The app of every day has no
  /// such screen.
  /// - Parameter shownAtLaunch: Whether to show it at once (`-route /developer`).
  /// - Returns: The view.
  func developerScreen(shownAtLaunch: Bool) -> some View {
    #if INTERNAL
      modifier(DeveloperScreenPresenter(shownAtLaunch: shownAtLaunch))
    #else
      self
    #endif
  }
}

#if INTERNAL
  import HONOMEDesign
  import HONOMEShell

  /// Shows the development screen when it is asked for.
  struct DeveloperScreenPresenter: ViewModifier {
    let shownAtLaunch: Bool
    @State private var request = DeveloperScreenRequest.shared

    func body(content: Content) -> some View {
      content
        .sheet(isPresented: $request.isShown) {
          DeveloperScreen()
        }
        .onAppear {
          if shownAtLaunch { request.isShown = true }
        }
    }
  }

  /// The development screen: the build that is running, the builds opened on this phone, the
  /// reports MetricKit delivered, and a way to end the app on purpose to see that a report comes
  /// (docs/stages/0/tech.md "落ちたときの報告").
  struct DeveloperScreen: View {
    @Environment(\.dismiss) private var dismiss
    @State private var crashAsked = false
    private let build = BuildRecorder.current

    var body: some View {
      NavigationStack {
        List {
          Section {
            LabeledContent {
              Text(verbatim: build.number)
            } label: {
              Text(.Development.buildNumber)
            }
            LabeledContent {
              Text(verbatim: build.commit)
                .monospaced()
                .textSelection(.enabled)
            } label: {
              Text(.Development.commit)
            }
          } header: {
            Text(.Development.build)
          }
          Section {
            NavigationLink {
              BuildHistoryList()
            } label: {
              Text(.Development.history)
            }
            NavigationLink {
              ReportList()
            } label: {
              Text(.Development.reports)
            }
          }
          Section {
            Button(role: .destructive) {
              crashAsked = true
            } label: {
              Text(.Development.crash)
            }
          }
        }
        .navigationTitle(Text(.Development.title))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
          ToolbarItem(placement: .topBarTrailing) {
            Button(role: .close) { dismiss() }
          }
        }
        .confirmationDialog(
          Text(.Development.crashQuestion), isPresented: $crashAsked, titleVisibility: .visible
        ) {
          Button(role: .destructive) {
            fatalError("Ended on purpose from the development screen")
          } label: {
            Text(.Development.crashConfirm)
          }
        }
      }
    }
  }

  /// The builds opened on this phone, newest first, and when the app was first opened.
  struct BuildHistoryList: View {
    @State private var history: BuildHistory?

    var body: some View {
      List {
        if let history {
          LabeledContent {
            Text(history.firstOpened, format: .dateTime)
          } label: {
            Text(.Development.firstOpened)
          }
          ForEach(Array(history.entries.reversed().enumerated()), id: \.offset) { _, entry in
            VStack(alignment: .leading, spacing: Tokens.Space.space1) {
              HStack {
                Text(verbatim: entry.build.number)
                  .font(.headline)
                Text(verbatim: entry.build.commit)
                  .monospaced()
                  .foregroundStyle(.inkSecondary)
              }
              Text(entry.firstOpened, format: .dateTime)
                .font(.footnote)
                .foregroundStyle(.inkSecondary)
            }
          }
        }
      }
      .navigationTitle(Text(.Development.history))
      .task {
        history = try? AppFiles.buildHistory.read()
      }
    }
  }

  /// The reports MetricKit delivered, newest first.
  struct ReportList: View {
    @State private var reports: [DiagnosticStore.Report] = []

    var body: some View {
      List {
        if reports.isEmpty {
          Text(.Development.noReports)
            .foregroundStyle(.inkSecondary)
        }
        ForEach(reports) { report in
          NavigationLink {
            ReportText(report: report)
          } label: {
            VStack(alignment: .leading, spacing: Tokens.Space.space1) {
              Text(verbatim: report.kind)
                .font(.headline)
              Text(report.received, format: .dateTime)
                .font(.footnote)
                .foregroundStyle(.inkSecondary)
            }
          }
        }
      }
      .navigationTitle(Text(.Development.reports))
      .task {
        reports = AppFiles.diagnostics.reports()
      }
    }
  }

  /// A report as it was written.
  struct ReportText: View {
    let report: DiagnosticStore.Report
    @State private var text = ""

    var body: some View {
      ScrollView([.vertical, .horizontal]) {
        Text(verbatim: text)
          .font(.caption.monospaced())
          .textSelection(.enabled)
          .padding()
      }
      .navigationTitle(Text(verbatim: report.kind))
      .navigationBarTitleDisplayMode(.inline)
      .task {
        text = (try? String(contentsOf: report.file, encoding: .utf8)) ?? ""
      }
    }
  }
#endif
