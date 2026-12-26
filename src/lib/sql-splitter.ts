/**
 * Split a SQL string into individual statements.
 * Handles $$ dollar-quoted blocks correctly (e.g., PL/pgSQL functions).
 */
export function splitSQL(sql: string): string[] {
  const statements: string[] = []
  let current = ''
  let i = 0
  let inDollarQuote = false
  let dollarTag = ''

  while (i < sql.length) {
    // Detect start/end of $$ or $tag$ dollar-quoting
    if (!inDollarQuote && sql[i] === '$') {
      const tagEnd = sql.indexOf('$', i + 1)
      if (tagEnd !== -1) {
        const tag = sql.slice(i, tagEnd + 1)
        // Valid dollar-quote tag: $$ or $identifier$
        if (/^\$[a-zA-Z0-9_]*\$$/.test(tag)) {
          inDollarQuote = true
          dollarTag = tag
          current += tag
          i = tagEnd + 1
          continue
        }
      }
    }

    if (inDollarQuote) {
      // Check for closing dollar-quote tag
      if (sql.startsWith(dollarTag, i)) {
        current += dollarTag
        i += dollarTag.length
        inDollarQuote = false
        dollarTag = ''
        continue
      }
      current += sql[i]
      i++
      continue
    }

    // Handle single-line comments
    if (sql[i] === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i)
      if (end === -1) {
        current += sql.slice(i)
        i = sql.length
      } else {
        current += sql.slice(i, end + 1)
        i = end + 1
      }
      continue
    }

    // Handle block comments
    if (sql[i] === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2)
      if (end === -1) {
        current += sql.slice(i)
        i = sql.length
      } else {
        current += sql.slice(i, end + 2)
        i = end + 2
      }
      continue
    }

    // Handle single-quoted strings
    if (sql[i] === "'") {
      let j = i + 1
      while (j < sql.length) {
        if (sql[j] === "'" && sql[j + 1] === "'") {
          j += 2 // escaped quote
        } else if (sql[j] === "'") {
          j++
          break
        } else {
          j++
        }
      }
      current += sql.slice(i, j)
      i = j
      continue
    }

    // Statement terminator
    if (sql[i] === ';') {
      current += ';'
      const trimmed = current.trim()
      if (trimmed && trimmed !== ';') {
        statements.push(trimmed)
      }
      current = ''
      i++
      continue
    }

    current += sql[i]
    i++
  }

  // Handle any trailing statement without a semicolon
  const trimmed = current.trim()
  if (trimmed) {
    statements.push(trimmed)
  }

  return statements.filter(
    (s) => s.replace(/;$/, '').trim().length > 0
  )
}
