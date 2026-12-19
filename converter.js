const VOID_TAGS = new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
const INDENT = "    ";

export function elementToJson(el) {
  const obj = { type: el.tagName.toLowerCase() };
  if (el.attributes.length > 0) {
    obj.attributes = {};
    for (const attr of el.attributes) {
      obj.attributes[attr.name] = attr.value;
    }
  }
  const children = [...el.childNodes].filter((n) => {
    return n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim() !== "");
  });
  if (children.length === 1 && children[0].nodeType === 3) {
    obj.text = children[0].textContent.trim();
  } else if (children.length > 0) {
    obj.children = children.filter((n) => n.nodeType === 1).map(elementToJson);
  }
  return obj;
}

export function htmlToJson(htmlText) {
  if (!htmlText || !htmlText.trim()) {
    throw new Error("Paste HTML first");
  }
  const doc = new DOMParser().parseFromString(htmlText, "text/html");
  const root = elementToJson(doc.documentElement);
  return { html: { children: root.children || [] } };
}

export function isFullDocument(htmlText) {
  return /<html[\s>]/i.test(htmlText);
}

function escapeAttr(value) {
  return value.replace(/"/g, "&quot;");
}

export function formatHtml(htmlText) {
  if (!htmlText || !htmlText.trim()) {
    throw new Error("Paste HTML first");
  }
  const trimmed = htmlText.trim();
  const hasDoctype = /^<!doctype[^>]*>/i.test(trimmed);
  const doc = new DOMParser().parseFromString(htmlText, "text/html");
  const lines = [];
  if (hasDoctype) lines.push("<!doctype html>");

  function pushOpenTag(node, level, shouldBreak) {
    const pad = INDENT.repeat(level);
    const attrPad = INDENT.repeat(level + 1);
    const tag = node.tagName.toLowerCase();
    const attrs = [...node.attributes].map((a) => a.name + '="' + escapeAttr(a.value) + '"');
    if (!shouldBreak) {
      const open = attrs.length ? "<" + tag + " " + attrs.join(" ") + ">" : "<" + tag + ">";
      lines.push(pad + open);
      return;
    }
    // Broken style, exactly like your example:
    // <div
    //     class="..."
    //     style="..."
    // >
    lines.push(pad + "<" + tag);
    for (const attr of attrs) lines.push(attrPad + attr);
    lines.push(pad + ">");
  }

  function formatNode(node, level) {
    const pad = INDENT.repeat(level);
    if (node.nodeType === 3) {
      const text = node.textContent.trim();
      if (text) lines.push(pad + text);
      return;
    }
    if (node.nodeType === 8) {
      lines.push(pad + "<!--" + node.data + "-->");
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    const attrs = [...node.attributes];
    const singleLineOpen = attrs.length
      ? "<" + tag + " " + attrs.map((a) => a.name + '="' + escapeAttr(a.value) + '"').join(" ") + ">"
      : "<" + tag + ">";
    // Break rule: 2+ attributes, or line would be longer than 80 chars.
    // This keeps <meta charset="utf-8"> on one line, but breaks
    // Fusion Builder divs with long class / style / data-* attributes.
    const shouldBreak = attrs.length >= 2 || (pad.length + singleLineOpen.length > 80);

    if (VOID_TAGS.has(tag)) {
      pushOpenTag(node, level, shouldBreak);
      return;
    }

    const children = [...node.childNodes].filter((n) => {
      return n.nodeType === 1 || n.nodeType === 8 || (n.nodeType === 3 && n.textContent.trim() !== "");
    });

    if (children.length === 0) {
      if (shouldBreak) {
        pushOpenTag(node, level, true);
        lines.push(pad + "</" + tag + ">");
      } else {
        lines.push(pad + singleLineOpen + "</" + tag + ">");
      }
      return;
    }

    if (children.length === 1 && children[0].nodeType === 3) {
      const text = children[0].textContent.trim();
      if (shouldBreak) {
        pushOpenTag(node, level, true);
        lines.push(INDENT.repeat(level + 1) + text);
        lines.push(pad + "</" + tag + ">");
      } else {
        lines.push(pad + singleLineOpen + text + "</" + tag + ">");
      }
      return;
    }

    pushOpenTag(node, level, shouldBreak);
    for (const child of node.childNodes) formatNode(child, level + 1);
    lines.push(pad + "</" + tag + ">");
  }

  if (isFullDocument(htmlText)) {
    formatNode(doc.documentElement, 0);
  } else {
    for (const child of doc.body.childNodes) formatNode(child, 0);
  }
  return lines.join("\n");
}
