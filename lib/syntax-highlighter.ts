interface Token {
  type: "keyword" | "string" | "comment" | "number" | "tag" | "attribute" | "text" | "punctuation"
  value: string
}

export function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = []
  let i = 0

  while (i < line.length) {
    const remaining = line.slice(i)

    // Skip whitespace but preserve it
    if (remaining.match(/^\s/)) {
      const whitespaceMatch = remaining.match(/^\s+/)
      if (whitespaceMatch) {
        tokens.push({ type: "text", value: whitespaceMatch[0] })
        i += whitespaceMatch[0].length
        continue
      }
    }

    // JavaScript keywords
    const keywordMatch = remaining.match(
      /^(import|export|from|const|let|var|function|return|if|else|for|while|class|interface|type|async|await|try|catch|finally|default|extends|implements|public|private|protected|static|readonly|enum|namespace|declare|module|require|typeof|instanceof|new|this|super|null|undefined|true|false|break|continue|switch|case|do|throw|delete|void|in|of)\b/,
    )
    if (keywordMatch) {
      tokens.push({ type: "keyword", value: keywordMatch[0] })
      i += keywordMatch[0].length
      continue
    }

    // String literals
    const stringMatch = remaining.match(/^(['"`])((?:\\.|(?!\1)[^\\])*?)\1/)
    if (stringMatch) {
      tokens.push({ type: "string", value: stringMatch[0] })
      i += stringMatch[0].length
      continue
    }

    // Template literals
    const templateMatch = remaining.match(/^`((?:\\.|[^\\`])*?)`/)
    if (templateMatch) {
      tokens.push({ type: "string", value: templateMatch[0] })
      i += templateMatch[0].length
      continue
    }

    // Comments
    const commentMatch = remaining.match(/^(\/\/.*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)/)
    if (commentMatch) {
      tokens.push({ type: "comment", value: commentMatch[0] })
      i += commentMatch[0].length
      continue
    }

    // Numbers
    const numberMatch = remaining.match(/^\d+(\.\d+)?([eE][+-]?\d+)?/)
    if (numberMatch) {
      tokens.push({ type: "number", value: numberMatch[0] })
      i += numberMatch[0].length
      continue
    }

    // JSX/HTML tags
    const tagMatch = remaining.match(/^<\/?[a-zA-Z][a-zA-Z0-9-]*/)
    if (tagMatch) {
      tokens.push({ type: "tag", value: tagMatch[0] })
      i += tagMatch[0].length
      continue
    }

    // HTML/JSX attributes
    const attributeMatch = remaining.match(/^[a-zA-Z][a-zA-Z0-9-]*(?=\s*=)/)
    if (attributeMatch) {
      tokens.push({ type: "attribute", value: attributeMatch[0] })
      i += attributeMatch[0].length
      continue
    }

    // Functions and method calls
    const functionMatch = remaining.match(/^[a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*\()/)
    if (functionMatch) {
      tokens.push({ type: "keyword", value: functionMatch[0] })
      i += functionMatch[0].length
      continue
    }

    // Punctuation and operators
    const punctMatch = remaining.match(/^[{}()[\];,.<>=!&|+\-*/%?:~^]/)
    if (punctMatch) {
      tokens.push({ type: "punctuation", value: punctMatch[0] })
      i += punctMatch[0].length
      continue
    }

    // Default: single character as text
    tokens.push({ type: "text", value: remaining[0] })
    i++
  }

  return tokens
}
