// Localize rendered text consistently across public, student and admin views.
// Only visible text and descriptive attributes are localized. Form values,
// URLs, account identifiers and event handlers are never rewritten.
export default function localizedUi({ types: t }) {
  return { visitor: { Program(path, state) {
    const filename = state.filename?.replaceAll('\\', '/') || '';
    if (!filename.includes('/src/') || filename.includes('/context/') || filename.endsWith('/LocalizedText.jsx')) return;
    let used = false;
    const component = path.scope.generateUidIdentifier('LocalizedText');
    const languageHook = path.scope.generateUidIdentifier('useUiLanguage');
    const hooks = new Map();
    const wrap = value => {
      used = true;
      const attributes = [t.jsxAttribute(t.jsxIdentifier('value'), t.jsxExpressionContainer(value))];
      if ((t.isMemberExpression(value) || t.isOptionalMemberExpression(value)) && !value.computed) {
        attributes.push(t.jsxAttribute(t.jsxIdentifier('translations'), t.jsxExpressionContainer(t.optionalMemberExpression(t.cloneNode(value.object), t.identifier('translations'), false, true))));
        attributes.push(t.jsxAttribute(t.jsxIdentifier('field'), t.stringLiteral(value.property.name)));
      }
      return t.jsxElement(t.jsxOpeningElement(t.jsxIdentifier(component.name), attributes, true), null, [], true);
    };
    path.traverse({
      JSXAttribute(attribute) {
        if (!t.isJSXIdentifier(attribute.node.name) || !['title','placeholder','aria-label','alt','label','description'].includes(attribute.node.name.name)) return;
        const value = attribute.node.value;
        if (!value || (t.isStringLiteral(value) && !value.value.trim())) return;
        let fn = attribute.getFunctionParent();
        while (fn) {
          const name = fn.node.id?.name || (fn.parentPath.isVariableDeclarator() ? fn.parentPath.node.id.name : '');
          if (/^[A-Z]/.test(name)) break;
          fn = fn.getFunctionParent();
        }
        if (!fn) return;
        let translator = hooks.get(fn.node);
        if (!translator) {
          translator = fn.scope.generateUidIdentifier('translateAttribute');
          hooks.set(fn.node, translator);
          if (!t.isBlockStatement(fn.node.body)) fn.node.body = t.blockStatement([t.returnStatement(fn.node.body)]);
          fn.node.body.body.unshift(t.variableDeclaration('const', [t.variableDeclarator(t.objectPattern([t.objectProperty(t.identifier('t'), translator)]), t.callExpression(languageHook, []))]));
        }
        const expression = t.isJSXExpressionContainer(value) ? value.expression : value;
        attribute.node.value = t.jsxExpressionContainer(t.callExpression(translator, [expression]));
      },
      JSXText(child) {
        const lines = child.node.value.split(/\r?\n/);
        const value = lines.map((line, index) => {
          let text = line.replace(/\t/g, ' ');
          if (index) text = text.replace(/^ +/, '');
          if (index < lines.length - 1) text = text.replace(/ +$/, '');
          return text;
        }).filter(Boolean).join(' ');
        if (value.trim()) child.replaceWith(wrap(t.stringLiteral(value)));
      },
      JSXExpressionContainer: { exit(child) {
        if (!child.listKey || child.listKey !== 'children' || t.isJSXEmptyExpression(child.node.expression)) return;
        const expression = child.node.expression;
        const textual = node => t.isStringLiteral(node) || t.isTemplateLiteral(node) ||
          ((t.isMemberExpression(node) || t.isOptionalMemberExpression(node)) && !node.computed && /^(label|title|description|body|category|eyebrow|accent|buttonLabel|hint|short|heading|message)$/.test(node.property.name)) ||
          (t.isIdentifier(node) && /^(label|title|description|eyebrow|accent|buttonLabel|text|error|success|message|heading|paragraph|limit|column|kicker|note|caption|hint)$/.test(node.name)) ||
          (t.isConditionalExpression(node) && textual(node.consequent) && textual(node.alternate)) ||
          (t.isLogicalExpression(node) && textual(node.left) && textual(node.right)) ||
          (t.isCallExpression(node) && t.isMemberExpression(node.callee) && node.callee.property.name === 'toUpperCase' && textual(node.callee.object));
        // Structural children (Routes, options arrays, render callbacks, etc.)
        // must remain direct children of their parent component.
        if (!textual(expression)) return;
        child.replaceWith(wrap(expression));
        child.skip();
      } }
    });
    if (used) path.unshiftContainer('body', t.importDeclaration([t.importDefaultSpecifier(component)], t.stringLiteral('/src/components/LocalizedText.jsx')));
    if (hooks.size) path.unshiftContainer('body', t.importDeclaration([t.importSpecifier(languageHook, t.identifier('useLanguage'))], t.stringLiteral('/src/context/LanguageContext.jsx')));
  } } };
}
