import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findLiterals, maskSwift } from './check-literals.ts'

/**
 * The kinds and the code of what a source holds.
 * @param source - Swift source.
 * @returns One line per finding.
 */
function found(source: string): string[] {
  return findLiterals(source).map(
    (f) => `${f.kind} ${f.line}:${f.column} ${f.code}`,
  )
}

test('words in views and modifiers are found', () => {
  assert.deepEqual(
    found(
      [
        'Text("日々")',
        '  Text(verbatim: "1.0")',
        'Button("保存") { save() }',
        '.navigationTitle("好み")',
        '.accessibilityLabel(Text("記録する"))',
        'let s = String(localized: "tabs.days")',
        'SwiftUI.Text(#"raw"#)',
        'Label("""',
        '  long',
        '  """, systemImage: "plus")',
      ].join('\n'),
    ),
    [
      'words 1:1 Text("',
      'words 2:3 Text(verbatim: "',
      'words 3:1 Button("',
      'words 4:1 .navigationTitle("',
      'words 5:21 Text("',
      'words 6:9 String(localized: "',
      'words 7:1 SwiftUI.Text(#"',
      'words 8:1 Label("',
    ],
  )
})

test('colors made from components are found', () => {
  assert.deepEqual(
    found(
      [
        'Color(red: 0.1, green: 0.2, blue: 0.3)',
        'Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 1)',
        'UIColor(white: 0.5, alpha: 1)',
        'let c = #colorLiteral(red: 1, green: 0, blue: 0, alpha: 1)',
        'Color(hue: 0.5, saturation: 1, brightness: 1)',
      ].join('\n'),
    ).map((l) => l.split(' ').slice(0, 2).join(' ')),
    ['color 1:1', 'color 2:1', 'color 3:1', 'color 4:9', 'color 5:1'],
  )
})

test('what the String Catalog and the asset catalog give is not found', () => {
  assert.deepEqual(
    found(
      [
        'Text(.tabsDays)',
        'Text(tab.name)',
        'Text(verbatim: build.number)',
        'Text(date, format: .dateTime)',
        '.accessibilityLabel(Text(.logo))',
        '.foregroundStyle(.gold)',
        'Color.paper',
        'Image(systemName: "plus")',
        'Image("paperGrain")',
        'MyText("x")',
        'view.Text("x")',
      ].join('\n'),
    ),
    [],
  )
})

test('comments and the insides of strings are not read', () => {
  assert.deepEqual(
    found(
      [
        '// Text("in a comment")',
        '/* Color(red: 1, green: 1, blue: 1) /* nested */ Text("x") */',
        'let s = "Text(\\"in a string\\")"',
        'let t = #"Text("in a raw string")"#',
        'let u = """',
        '  Text("in a long string")',
        '  """',
        'let url = "https://example.com" // Text("after")',
      ].join('\n'),
    ),
    [],
  )
})

test('interpolations are read as code', () => {
  assert.deepEqual(found('let s = "a \\(Text("b")) c"'), ['words 1:14 Text("'])
  assert.deepEqual(found('let s = "a \\(f(g(1))) Text(x"'), [])
})

test('the mask keeps the length and the line breaks', () => {
  const source = 'a /* b\nc */ "d\\(e)" // f\ng'
  const masked = maskSwift(source)
  assert.equal(masked.length, source.length)
  assert.equal(masked.split('\n').length, source.split('\n').length)
  assert.match(masked, /^a {5}\n {5}" {2}\(e\)" {5}\ng$/)
})
