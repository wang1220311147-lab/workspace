(function () {
  "use strict";

  const REQUIRED_TALENT_HEADERS = [
    "工号","姓名","花名","一级部门","二级部门","三级部门","四级部门","五级部门","六级部门",
    "员工类型","标签","职务","职级","入职日期","司龄","学历","盘点角色","直接上级","一级部门负责人",
    "HRBP","HRBPLeader","2025H1绩效","2025H2绩效","2026H1绩效","盘点-绩效表现","关键业绩说明（选填）",
    "盘点-发展潜力","潜力关键行为说明（选填）","九宫格落位（自动生成）","离职风险（高中低）",
    "发展建议（晋升/优化/暂无）","拟晋升职级","拟晋升职务","岗位胜任力"
  ];

  const PROMOTION_HEADERS = ["工号","姓名","一级部门","晋升时间","原职级","晋升后职级","晋升类型","晋升依据"];

  const esc = (value) => String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");

  function colToIndex(ref) {
    const letters = String(ref).match(/[A-Z]+/i)?.[0]?.toUpperCase() || "A";
    let index = 0;
    for (const char of letters) index = index * 26 + char.charCodeAt(0) - 64;
    return index - 1;
  }

  function indexToCol(index) {
    let n = index + 1;
    let value = "";
    while (n) {
      const mod = (n - 1) % 26;
      value = String.fromCharCode(65 + mod) + value;
      n = Math.floor((n - 1) / 26);
    }
    return value;
  }

  function textOf(node) {
    if (!node) return "";
    return [...node.getElementsByTagNameNS("*", "t")].map(item => item.textContent || "").join("");
  }

  function parseXml(text, label) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error(`${label} 解析失败`);
    return doc;
  }

  function resolveTarget(base, target) {
    const stack = base.split("/").filter(Boolean);
    for (const part of target.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") stack.pop(); else stack.push(part);
    }
    return stack.join("/");
  }

  async function readXlsx(file) {
    if (!window.JSZip) throw new Error("本地 XLSX 组件未加载");
    if (!file || !/\.xlsx$/i.test(file.name || "")) throw new Error("请选择 XLSX 文件");
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const workbookFile = zip.file("xl/workbook.xml");
    if (!workbookFile) throw new Error("不是有效的 XLSX 工作簿");

    const workbookDoc = parseXml(await workbookFile.async("string"), "工作簿");
    const relFile = zip.file("xl/_rels/workbook.xml.rels");
    const relMap = {};
    if (relFile) {
      const relDoc = parseXml(await relFile.async("string"), "工作簿关系");
      [...relDoc.getElementsByTagNameNS("*", "Relationship")].forEach(rel => {
        relMap[rel.getAttribute("Id")] = rel.getAttribute("Target");
      });
    }
    const firstSheet = workbookDoc.getElementsByTagNameNS("*", "sheet")[0];
    if (!firstSheet) throw new Error("工作簿中没有工作表");
    const relId = firstSheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || firstSheet.getAttribute("r:id");
    let target = relMap[relId] || "worksheets/sheet1.xml";
    if (target.startsWith("/")) target = target.slice(1); else target = resolveTarget("xl", target);
    if (!target.startsWith("xl/")) target = `xl/${target}`;
    const sheetFile = zip.file(target) || zip.file("xl/worksheets/sheet1.xml");
    if (!sheetFile) throw new Error("找不到首个工作表数据");

    const shared = [];
    const sharedFile = zip.file("xl/sharedStrings.xml");
    if (sharedFile) {
      const sharedDoc = parseXml(await sharedFile.async("string"), "共享文本");
      [...sharedDoc.getElementsByTagNameNS("*", "si")].forEach(si => shared.push(textOf(si)));
    }

    const sheetDoc = parseXml(await sheetFile.async("string"), "工作表");
    const matrix = [];
    [...sheetDoc.getElementsByTagNameNS("*", "row")].forEach((rowNode, rowOffset) => {
      const rowNumber = Number(rowNode.getAttribute("r") || rowOffset + 1) - 1;
      const row = matrix[rowNumber] || [];
      [...rowNode.getElementsByTagNameNS("*", "c")].forEach((cellNode, cellOffset) => {
        const col = colToIndex(cellNode.getAttribute("r") || indexToCol(cellOffset));
        const type = cellNode.getAttribute("t");
        const valueNode = cellNode.getElementsByTagNameNS("*", "v")[0];
        let value = "";
        if (type === "s") value = shared[Number(valueNode?.textContent || 0)] ?? "";
        else if (type === "inlineStr") value = textOf(cellNode);
        else if (type === "b") value = valueNode?.textContent === "1" ? "TRUE" : "FALSE";
        else value = valueNode?.textContent ?? textOf(cellNode);
        row[col] = value;
      });
      matrix[rowNumber] = row;
    });

    const nonEmpty = matrix.map((row, index) => ({ row: row || [], index })).filter(item => item.row.some(v => String(v ?? "").trim()));
    if (!nonEmpty.length) throw new Error("工作表没有可读取的数据");
    let headerItem = nonEmpty[0];
    for (const item of nonEmpty.slice(0, 15)) {
      const normalized = item.row.map(v => String(v ?? "").trim());
      const score = ["工号","姓名","一级部门"].filter(h => normalized.includes(h)).length;
      if (score >= 2) { headerItem = item; break; }
    }
    const headers = headerItem.row.map((v, i) => String(v ?? "").trim() || `未命名字段${i + 1}`);
    const rows = matrix.slice(headerItem.index + 1)
      .filter(row => row && row.some(v => String(v ?? "").trim()))
      .map(row => Object.fromEntries(headers.map((header, i) => [header, normalizeValue(header, row[i])])))
      .filter(row => Object.values(row).some(v => String(v ?? "").trim()));
    return { sheetName: firstSheet.getAttribute("name") || "Sheet1", headers, rows };
  }

  function normalizeValue(header, value) {
    const raw = String(value ?? "").trim();
    if ((header.includes("日期") || header.includes("时间")) && /^\d+(\.\d+)?$/.test(raw)) {
      const serial = Number(raw);
      if (serial > 20000 && serial < 90000) {
        const date = new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
        return date.toISOString().slice(0, 10);
      }
    }
    return raw;
  }

  function buildSheetXml(headers, rows) {
    const allRows = [Object.fromEntries(headers.map(h => [h, h])), ...rows];
    const sheetRows = allRows.map((row, r) => {
      const cells = headers.map((header, c) => {
        const ref = `${indexToCol(c)}${r + 1}`;
        const value = r === 0 ? header : row[header];
        return `<c r="${ref}" t="inlineStr" s="${r === 0 ? 1 : 0}"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
      }).join("");
      return `<row r="${r + 1}"${r === 0 ? ' ht="28" customHeight="1"' : ""}>${cells}</row>`;
    }).join("");
    const lastCell = `${indexToCol(Math.max(0, headers.length - 1))}${Math.max(1, allRows.length)}`;
    const cols = headers.map((header, i) => {
      const width = Math.max(10, Math.min(28, [...String(header)].length * 1.8));
      return `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`;
    }).join("");
    const headerIndex = Object.fromEntries(headers.map((h, i) => [h, i]));
    const maxRow = Math.max(rows.length + 1, 1001);
    const validations = [];
    const addValidation = (header, values) => {
      if (headerIndex[header] === undefined) return;
      const col = indexToCol(headerIndex[header]);
      validations.push(`<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${col}2:${col}${maxRow}"><formula1>&quot;${esc(values.join(","))}&quot;</formula1></dataValidation>`);
    };
    addValidation("盘点-绩效表现", ["高","中","低"]);
    addValidation("盘点-发展潜力", ["高","中","低"]);
    addValidation("离职风险（高中低）", ["高","中","低"]);
    addValidation("岗位胜任力", ["高","中","低"]);
    addValidation("发展建议（晋升/优化/暂无）", ["晋升","优化","暂无"]);
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<dimension ref="A1:${lastCell}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${cols}</cols><sheetData>${sheetRows}</sheetData>
<autoFilter ref="A1:${indexToCol(Math.max(0, headers.length - 1))}${Math.max(1, rows.length + 1)}"/>
${validations.length ? `<dataValidations count="${validations.length}">${validations.join("")}</dataValidations>` : ""}
<pageMargins left="0.4" right="0.4" top="0.6" bottom="0.6" header="0.2" footer="0.2"/>
</worksheet>`;
  }

  async function exportRowsToXlsx({ headers, rows, filename = "数据导出.xlsx", sheetName = "数据" }) {
    if (!window.JSZip) throw new Error("本地 XLSX 组件未加载");
    const zip = new JSZip();
    const now = new Date().toISOString();
    zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`);
    zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`);
    zip.file("docProps/core.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>Talent OS</dc:creator><cp:lastModifiedBy>Talent OS</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`);
    zip.file("docProps/app.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Talent OS</Application></Properties>`);
    zip.file("xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="${esc(sheetName.slice(0,31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`);
    zip.file("xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    zip.file("xl/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="Microsoft YaHei"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="10"/><name val="Microsoft YaHei"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF7030A0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFE2E0E8"/></left><right style="thin"><color rgb="FFE2E0E8"/></right><top style="thin"><color rgb="FFE2E0E8"/></top><bottom style="thin"><color rgb="FFE2E0E8"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
    zip.file("xl/worksheets/sheet1.xml", buildSheetXml(headers, rows));
    const blob = await zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", compression: "DEFLATE" });
    downloadBlob(blob, filename);
    return blob;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  window.TalentXlsx = { REQUIRED_TALENT_HEADERS, PROMOTION_HEADERS, readXlsx, exportRowsToXlsx, downloadBlob };
})();
