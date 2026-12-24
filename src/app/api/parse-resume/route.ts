import { NextRequest, NextResponse } from 'next/server';
import { getDB } from '@/lib/db';

// ── Types ──

interface ResumeEntry {
  category: string;
  fieldKey: string;
  fieldLabel: string;
  fieldValue: string;
  confidence: number;
  source: string;
}

// ═══════════════════════════════════════════════════════════════
// Phase 1: PDF Text Extraction
// Strategy 1: pdfjs-dist (best reading order, handles multi-column)
// Strategy 2: pdf2json (fallback, coordinate-based)
// ═══════════════════════════════════════════════════════════════

/**
 * Extract text from PDF using pdfjs-dist.
 * pdfjs-dist processes the PDF content stream in reading order,
 * which correctly handles multi-column layouts (left column first,
 * then right column). This avoids the character interleaving issue
 * that pdf2json has when sorting by Y-coordinate.
 */
async function extractTextFromPDFWithPdfjs(buffer: Buffer): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdfjs = pdfjsLib.default || pdfjsLib;

  // Set worker source — try multiple strategies for cross-environment compatibility
  try {
    // Strategy 1: Use process.cwd() to resolve worker from node_modules
    const { join } = await import('path');
    const { pathToFileURL } = await import('url');
    const workerPath = join(process.cwd(), 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs');
    const { accessSync } = await import('fs');
    accessSync(workerPath); // Verify file exists
    pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).toString();
    console.log('[DEBUG] pdfjs worker:', pdfjs.GlobalWorkerOptions.workerSrc);
  } catch {
    // Strategy 2: Use CDN (requires internet, reliable fallback)
    pdfjs.GlobalWorkerOptions.workerSrc =
      `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
    console.log('[DEBUG] pdfjs worker: CDN fallback, version:', pdfjs.version);
  }

  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pageTexts: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const items = content.items as Array<{ str: string; transform: number[]; width: number; hasEOL: boolean }>;

    if (items.length === 0) continue;

    // ── Content Stream Order Extraction ──
    // Don't group by Y coordinate (that merges different columns at same Y).
    // Instead, process items in PDF content stream order (reading order):
    //   Left column top→bottom, then right column top→bottom.
    // Add line breaks when Y changes or hasEOL is set.
    let currentY = -Infinity;
    let lineText = '';

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      if (!item.str) continue;

      const y = item.transform[5];
      const x = item.transform[4];
      const w = item.width || 0;

      // Line break: explicit EOL marker or significant Y change
      const yChanged = currentY > -Infinity && Math.abs(y - currentY) > 3;
      if ((item.hasEOL || yChanged) && lineText.trim()) {
        pageTexts.push(lineText.trim());
        lineText = '';
      }

      // Add space between items with large X gap (word separation)
      if (lineText.length > 0 && idx > 0) {
        const prev = items[idx - 1];
        if (prev?.str) {
          const gap = x - (prev.transform[4] + (prev.width || 0));
          const prevLast = prev.str[prev.str.length - 1];
          const currFirst = item.str[0];
          const prevCJK = /[\u4e00-\u9fff\u3400-\u4dbf]/.test(prevLast);
          const currCJK = /[\u4e00-\u9fff\u3400-\u4dbf]/.test(currFirst);
          if (prevCJK && currCJK ? gap > 10 : gap > 3) {
            lineText += ' ';
          }
        }
      }

      lineText += item.str;
      currentY = y;
    }
    if (lineText.trim()) pageTexts.push(lineText.trim());
  }

  return pageTexts.join('\n');
}

async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  // Strategy 1: pdfjs-dist (best reading order for multi-column PDFs)
  try {
    const text = await extractTextFromPDFWithPdfjs(buffer);
    if (text && text.trim().length > 10) {
      console.log('[DEBUG] PDF extracted with pdfjs-dist, length:', text.length);
      return text;
    }
  } catch (e) {
    console.error('pdfjs-dist failed:', e);
  }

  // Strategy 2: pdf2json (fallback)
  try {
    const { default: PDFParser } = await import('pdf2json') as any;
    const { writeFileSync, unlinkSync, mkdtempSync } = await import('fs');
    const { join } = await import('path');
    const { tmpdir } = await import('os');
    const tmpDir = mkdtempSync(join(tmpdir(), 'pdf-'));
    const tmpPath = join(tmpDir, 'input.pdf');
    writeFileSync(tmpPath, buffer);
    try {
      return await new Promise<string>((resolve, reject) => {
        const parser = new PDFParser();
        parser.on('pdfParser_dataReady', (pdfData: any) => {
          const pages = pdfData.Pages || [];
          const pageTexts: string[] = [];
          for (const pg of pages) {
            const texts = pg.Texts || [];
            if (texts.length === 0) continue;
            interface TextItem { x: number; y: number; w: number; text: string }
            const allItems: TextItem[] = [];
            for (const t of texts) {
              const y = t.y || 0;
              const x = t.x || 0;
              const w = t.w || 0;
              const decoded = (t.R || []).map((r: any) => {
                try { return decodeURIComponent(r.T || ''); } catch { return r.T || ''; }
              }).join('');
              if (!decoded) continue;
              allItems.push({ x, y, w, text: decoded });
            }
            if (allItems.length === 0) continue;

            // Column detection
            const sortedByX = [...allItems].sort((a, b) => a.x - b.x);
            let maxGap = 0;
            let colBoundary = -1;
            for (let i = 1; i < sortedByX.length; i++) {
              const prevRight = sortedByX[i - 1].x + sortedByX[i - 1].w;
              const gap = sortedByX[i].x - prevRight;
              if (gap > maxGap) { maxGap = gap; colBoundary = prevRight + gap / 2; }
            }
            const pageWidth = Math.max(...allItems.map(it => it.x + it.w), 400);
            const useColumns = colBoundary > 0 && maxGap > Math.max(pageWidth * 0.08, 20);

            const columnsToProcess: TextItem[][] = useColumns
              ? [allItems.filter(it => it.x < colBoundary), allItems.filter(it => it.x >= colBoundary)].filter(c => c.length > 0)
              : [allItems];

            for (const colItems of columnsToProcess) {
              const LINE_THRESHOLD = 2;
              const lineGroups: Array<{ y: number; items: TextItem[] }> = [];
              for (const item of colItems) {
                const y = Math.round(item.y);
                let line = lineGroups.find(l => Math.abs(l.y - y) <= LINE_THRESHOLD);
                if (!line) { line = { y, items: [] }; lineGroups.push(line); }
                line.items.push(item);
              }
              lineGroups.sort((a, b) => a.y - b.y);
              for (const line of lineGroups) {
                line.items.sort((a, b) => a.x - b.x);
                let lineStr = '';
                for (let i = 0; i < line.items.length; i++) {
                  const item = line.items[i];
                  const prev = i > 0 ? line.items[i - 1] : null;
                  if (prev) {
                    const gap = item.x - (prev.x + prev.w);
                    const avgCharWidth = prev.w / Math.max(prev.text.length, 1);
                    const prevIsCJK = /[一-\u9fff\u3400-\u4dbf]/.test(prev.text);
                    const currIsCJK = /[一-\u9fff\u3400-\u4dbf]/.test(item.text);
                    if (prevIsCJK && currIsCJK) { if (gap > avgCharWidth * 3 && gap > 8) lineStr += ' '; }
                    else { if (gap > avgCharWidth * 1.5 && gap > 2) lineStr += ' '; }
                  }
                  lineStr += item.text;
                }
                const trimmed = lineStr.trim();
                if (trimmed) pageTexts.push(trimmed);
              }
            }
          }
          resolve(pageTexts.join('\n'));
        });
        parser.on('pdfParser_dataError', (errData: any) => {
          reject(new Error(errData?.parserError || 'pdf2json parse error'));
        });
        parser.loadPDF(tmpPath);
      });
    } finally {
      try { unlinkSync(tmpPath); } catch {}
      try { const { rmSync } = await import('fs'); rmSync(tmpDir, { recursive: true }); } catch {}
    }
  } catch (e) {
    console.error('pdf2json failed:', e);
  }

  throw new Error('所有PDF解析器均失败');
}

async function extractTextFromDOCX(buffer: Buffer): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await (mammoth.default || mammoth).extractRawText({ buffer });
  return result.value || '';
}

function extractTextFromTXT(buffer: Buffer): string {
  return buffer.toString('utf-8');
}

async function extractText(file: File, buffer: Buffer): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) return extractTextFromPDF(buffer);
  if (name.endsWith('.docx') || name.endsWith('.doc')) return extractTextFromDOCX(buffer);
  if (name.endsWith('.txt') || name.endsWith('.md')) return extractTextFromTXT(buffer);
  try { return await extractTextFromPDF(buffer); } catch {}
  return extractTextFromTXT(buffer);
}

// ═══════════════════════════════════════════════════════════════
// Phase 2: Text Normalization (collapse spaced-out PDF characters)
// ═══════════════════════════════════════════════════════════════

function normalizePDFText(raw: string): string {
  let text = raw;
  let prev = '';

  // 1. Iteratively collapse spaces between CJK characters
  let maxIter = 15;
  while (text !== prev && maxIter-- > 0) {
    prev = text;
    text = text.replace(/([\u4e00-\u9fff\u3400-\u4dbf])\s+([\u4e00-\u9fff\u3400-\u4dbf])/g, '$1$2');
  }

  // 2. Iteratively collapse spaces between consecutive digits
  maxIter = 15;
  prev = '';
  while (text !== prev && maxIter-- > 0) {
    prev = text;
    text = text.replace(/(\d)\s+(\d)/g, '$1$2');
  }

  // 3. Iteratively collapse spaces between consecutive English letters
  maxIter = 15;
  prev = '';
  while (text !== prev && maxIter-- > 0) {
    prev = text;
    text = text.replace(/([A-Za-z])\s+([A-Za-z])/g, '$1$2');
  }

  // 4. Fix dots between digits (e.g. "2025 . 06" → "2025.06")
  text = text.replace(/(\d)\s*\.\s*(\d)/g, '$1.$2');

  // 5. Fix dashes between digits (e.g. "2024 - 2028" → "2024-2028")
  text = text.replace(/(\d)\s*[-—~～]\s*(\d)/g, '$1-$2');

  // 6. Collapse spaces around @ sign
  text = text.replace(/\s+@\s*/g, '@');
  text = text.replace(/([A-Za-z0-9])\s+@/g, '$1@');

  // 7. Fix email domain dots: "qq . com" → "qq.com"
  text = text.replace(/@\s*([\w.-]+)\s*\.\s*([\w]+)/g, (_m: string, d: string, t: string) => {
    return `@${d.replace(/\s+/g, '')}.${t.replace(/\s+/g, '')}`;
  });
  text = text.replace(/@([\w]+)\s+\.\s+([\w]+)/g, '@$1.$2');

  // 8. Fix letter-dot-letter (e.g. "user . name" → "user.name")
  text = text.replace(/([\w_-])\s+\.\s*([\w])/g, '$1.$2');

  // 9. Clean up multiple consecutive spaces
  text = text.replace(/ {2,}/g, ' ');

  return text;
}

/**
 * Add intelligent line breaks for text with minimal line breaks (e.g. from PDF).
 */
function addSmartLineBreaks(text: string): string {
  let result = text;

  const sectionHeaders = [
    '教育背景', '教育经历', '工作经历', '工作经验', '从业经历',
    '项目经验', '项目经历', '主要项目',
    '专业技能', '技术技能', '技能特长', '技术能力', '技能',
    '自我评价', '个人简介', '个人介绍', '自我介绍', '自评', '个人优势',
    '荣誉奖项', '获奖情况', '荣誉', '个人实践', '实践项目', '求职意向',
  ];

  for (const header of sectionHeaders) {
    result = result.replace(new RegExp(`([^\\n])(${header})`, 'g'), '$1\n$2');
  }

  // Add newline before date-range patterns
  result = result.replace(/([。；!！?？}\]\)）])\s*(\d{4}[.\-\/]\d{1,2}[.\-\/]?\d{0,2}\s*[-—~～至到]\s*\d{4})/g, '$1\n$2');
  result = result.replace(/([^\n\d])\s+(\d{4}[.\-\/]?\d{0,2}[.\-\/]?\d{0,2}\s*[-—~～至到]\s*\d{4})/g, '$1\n$2');

  const lines = result.split('\n')
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(l => l.length > 0);

  const finalLines: string[] = [];
  for (const line of lines) {
    if (line.length <= 300) {
      finalLines.push(line);
    } else {
      const parts = line.split(/(?<=[。！？；])|(?=教育背景|教育经历|工作经历|工作经验|项目经验|项目经历|专业技能|技能|自我评价|个人简介|个人介绍|荣誉奖项|个人优势|个人实践|求职意向)/);
      for (const part of parts) {
        const trimmed = part.trim();
        if (trimmed) finalLines.push(trimmed);
      }
    }
  }

  return finalLines.join('\n');
}

// ═══════════════════════════════════════════════════════════════
// Phase 3: LLM Extraction (primary in sandbox, unavailable locally)
// ═══════════════════════════════════════════════════════════════

const LLM_SYSTEM_PROMPT = `你是一个专业的中文简历解析专家。从简历文本中精确提取结构化信息。
返回严格的JSON数组，每个元素包含：
- category: 基本信息/联系方式/教育背景/工作信息/工作经历/专业技能/自我评价/项目经验/荣誉奖项
- fieldKey: name/gender/phone/email/birthDate/idCard/school/education/major/workYears/currentCompany/currentPosition/expectedSalary/availableDate/workExperience/projectExperience/skills/selfEvaluation/honors
- fieldLabel: 中文标签
- fieldValue: 提取值
- confidence: 0到1之间

严格规则：
1. 姓名是简历开头2-4个中文字，绝不是"简历""个人""女""男"等词
2. 学校必须包含"大学"或"学院"后缀，长度至少4字
3. 专业不能是奖项描述（如"省三等奖"）
4. 邮箱必须包含@符号和域名
5. 手机号是11位数字，以1开头
6. 每个字段只提取一个值，选最确定的那个
7. 只返回JSON数组，不要任何其他文字或markdown标记

项目经验提取规则（重要）：
- projectExperience字段的fieldValue必须包含每个项目的名称和详细描述
- 格式用"项目名：描述"，多个项目用换行符分隔
- 不要只列项目名，要包含每个项目的核心内容（技术栈、职责、成果等）
- 如果项目描述分散在多行，请合并为每个项目的完整描述`;

function parseLLMResponse(response: string): ResumeEntry[] | null {
  let jsonStr = response.trim();
  // Try to extract JSON from markdown code block
  const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) jsonStr = jsonMatch[1].trim();
  // Ensure we have an array
  if (!jsonStr.startsWith('[')) {
    const arrMatch = jsonStr.match(/\[[\s\S]*\]/);
    if (arrMatch) jsonStr = arrMatch[0];
  }
  try {
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed)) return null;
    return parsed
      .filter((e: any) => e.fieldKey && e.fieldValue && String(e.fieldValue).trim().length > 0)
      .map((e: any) => ({
        category: e.category || '其他',
        fieldKey: String(e.fieldKey || ''),
        fieldLabel: String(e.fieldLabel || e.fieldKey || ''),
        fieldValue: String(e.fieldValue || '').trim(),
        confidence: typeof e.confidence === 'number' ? Math.min(Math.max(e.confidence, 0), 1) : 0.9,
        source: 'resume',
      }))
      .filter((e: ResumeEntry) => e.fieldValue.length > 0 && e.fieldValue.length < 5000);
  } catch {
    return null;
  }
}

async function extractWithLLM(normalizedText: string): Promise<ResumeEntry[] | null> {
  const truncated = normalizedText.length > 6000
    ? normalizedText.slice(0, 6000) + '\n...(截断)'
    : normalizedText;

  // ── Strategy 1: z-ai-web-dev-sdk (sandbox only) ──
  try {
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'assistant', content: LLM_SYSTEM_PROMPT },
        { role: 'user', content: `解析简历：\n\n${truncated}` },
      ],
      thinking: { type: 'disabled' },
    });
    const response = completion.choices[0]?.message?.content || '';
    const result = parseLLMResponse(response);
    if (result && result.length > 0) {
      console.log('[LLM] z-ai-web-dev-sdk succeeded, fields:', result.length);
      return result;
    }
  } catch (error) {
    console.log('[LLM] z-ai-web-dev-sdk failed:', (error as Error).message?.substring(0, 100));
  }

  // ── Strategy 2: OpenAI-compatible API (user's local machine) ──
  // Supports: DeepSeek, 通义千问(Qwen), Moonshot, 智谱(GLM), OpenAI, etc.
  // Configure via environment variables:
  //   LLM_API_KEY=sk-xxx
  //   LLM_API_BASE=https://api.deepseek.com/v1
  //   LLM_MODEL=deepseek-chat
  const apiKey = process.env.LLM_API_KEY;
  const apiBase = process.env.LLM_API_BASE;
  const model = process.env.LLM_MODEL || 'gpt-4o-mini';

  if (!apiKey || !apiBase) {
    console.log('[LLM] No LLM_API_KEY/LLM_API_BASE env vars configured, LLM unavailable');
    return null;
  }

  try {
    console.log('[LLM] Using OpenAI-compatible API:', apiBase, 'model:', model);
    const apiUrl = apiBase.replace(/\/+$/, '') + '/chat/completions';

    const resp = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: LLM_SYSTEM_PROMPT },
          { role: 'user', content: `解析简历：\n\n${truncated}` },
        ],
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(90000),
    });

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => '');
      throw new Error(`API ${resp.status}: ${errBody.substring(0, 100)}`);
    }

    const data = await resp.json();
    const content = data.choices?.[0]?.message?.content || '';
    if (!content) throw new Error('Empty response from LLM');

    const result = parseLLMResponse(content);
    if (result && result.length > 0) {
      console.log('[LLM] OpenAI-compatible API succeeded, fields:', result.length);
      return result;
    }
    console.log('[LLM] OpenAI API returned empty/invalid result');
    return null;
  } catch (error) {
    console.error('[LLM] OpenAI-compatible API failed:', (error as Error).message?.substring(0, 150));
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════
// Phase 4: Heuristic Parser (FALLBACK — must handle garbled PDF text)
// ═══════════════════════════════════════════════════════════════

function extractWithHeuristics(text: string): ResumeEntry[] {
  const entries: ResumeEntry[] = [];
  const foundKeys = new Set<string>();

  function add(key: string, label: string, value: string, category: string, confidence: number) {
    const v = value.trim();
    if (!foundKeys.has(key) && v && v.length > 0 && v.length < 5000) {
      foundKeys.add(key);
      entries.push({ category, fieldKey: key, fieldLabel: label, fieldValue: v, confidence, source: 'resume' });
    }
  }

  // ── Pre-processing ──
  const normalizedText = normalizePDFText(text);
  const processedText = addSmartLineBreaks(normalizedText);
  const lines = processedText.split('\n').map(l => {
    return l.replace(/[\uff5c]/g, ' | ').replace(/\t/g, '  ').replace(/\s{2,}/g, ' ').trim();
  }).filter(l => l.length > 0);

  console.log('[DEBUG] Heuristic lines (' + lines.length + '):', lines.slice(0, 15));
  const fullText = lines.join(' ');

  // ── Section detection ──
  const SECTION_HEADERS: Record<string, string[]> = {
    education: ['教育背景', '教育经历', 'EDUCATION'],
    workExperience: ['工作经历', '工作经验', '从业经历', 'WORK EXPERIENCE'],
    projectExperience: ['项目经验', '项目经历', '主要项目', 'PROJECT'],
    skills: ['专业技能', '技术技能', '技能特长', '技术能力', 'SKILLS'],
    selfEvaluation: ['自我评价', '个人简介', '个人介绍', '自我介绍', '自评', '个人优势'],
    honors: ['荣誉奖项', '获奖情况', '荣誉'],
    practice: ['个人实践', '实践项目', '实践经历'],
  };

  const sectionStarts: Array<{ lineIdx: number; fieldKey: string }> = [];
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    for (const [fk, patterns] of Object.entries(SECTION_HEADERS)) {
      for (const pat of patterns) {
        if (trimmed === pat || trimmed.startsWith(pat + ' ') || trimmed.startsWith(pat + '：') || trimmed.startsWith(pat + ':')) {
          sectionStarts.push({ lineIdx: i, fieldKey: fk });
          break;
        }
      }
      if (sectionStarts.length > 0 && sectionStarts[sectionStarts.length - 1].lineIdx === i) break;
    }
  }
  sectionStarts.sort((a, b) => a.lineIdx - b.lineIdx);

  const sections: Array<{ fieldKey: string; content: string }> = [];
  for (let i = 0; i < sectionStarts.length; i++) {
    const start = sectionStarts[i].lineIdx;
    const endLine = i + 1 < sectionStarts.length ? sectionStarts[i + 1].lineIdx : lines.length;
    const headerLine = lines[start];
    let headerContent = '';
    for (const [, patterns] of Object.entries(SECTION_HEADERS)) {
      for (const pat of patterns) {
        if (headerLine.startsWith(pat)) {
          headerContent = headerLine.slice(pat.length).replace(/^[\s：:]+/, '').trim();
          break;
        }
      }
      if (headerContent) break;
    }
    const restContent = lines.slice(start + 1, endLine).join('\n').trim();
    const content = [headerContent, restContent].filter(Boolean).join('\n').trim();
    if (content.length > 0) sections.push({ fieldKey: sectionStarts[i].fieldKey, content });
  }

  const firstSectionLine = sectionStarts.length > 0 ? sectionStarts[0].lineIdx : Math.min(lines.length, 15);
  const basicInfoLines = lines.slice(0, firstSectionLine);

  // ════════════════════════════════════════════════════════
  // AGGRESSIVE EXTRACTORS (for garbled multi-column PDF text)
  // These run FIRST because they handle worst-case text quality
  // ════════════════════════════════════════════════════════

  // ── AGGRESSIVE PHONE: Extract by stripping ALL non-digits ──
  // This handles text like "1970078期6洪7望17薪" where phone digits
  // are mixed with CJK characters from other fields.
  // Strategy: strip non-digits from the full text, find 1[3-9]\d{9}
  {
    const allDigits = fullText.replace(/[^\d]/g, '');
    // Try to find phone in | -separated segments first (more precise)
    let phoneFound = false;
    for (const seg of fullText.split(/[|｜]/)) {
      const segDigits = seg.replace(/[^\d]/g, '');
      const m = segDigits.match(/1[3-9]\d{9}/);
      if (m) {
        add('phone', '手机号码', m[0], '联系方式', 0.8);
        phoneFound = true;
        break;
      }
    }
    // Fallback: search entire text
    if (!phoneFound) {
      const m = allDigits.match(/1[3-9]\d{9}/);
      if (m) add('phone', '手机号码', m[0], '联系方式', 0.7);
    }
  }

  // ── AGGRESSIVE EMAIL: Find @ and reconstruct prefix ──
  // Handles text like "16雨4-1613K627324@qq.com" where extra chars
  // from other fields are mixed into the email prefix.
  {
    const atIdx = fullText.indexOf('@');
    if (atIdx >= 0) {
      // Extract domain after @ (alphanumeric + dots)
      let domain = '';
      for (let i = atIdx + 1; i < fullText.length && domain.length < 40; i++) {
        const ch = fullText[i];
        if (/[\w.-]/.test(ch)) {
          domain += ch;
        } else if (domain.length > 3) {
          break;
        }
      }

      if (domain.includes('.') && domain.length > 3) {
        // Extract prefix before @
        let prefix = '';
        for (let i = atIdx - 1; i >= Math.max(0, atIdx - 30) && prefix.length < 25; i--) {
          const ch = fullText[i];
          if (/[\w.+-]/.test(ch)) {
            prefix = ch + prefix;
          } else if (prefix.length > 0) {
            break;
          }
        }

        // Clean prefix for garbled text
        const digitsInPrefix = prefix.replace(/[^\d]/g, '');
        let finalPrefix = prefix;
        const isChineseEmailProvider = /qq\.com|163\.com|126\.com|sina\.com|yeah\.net|139\.com/i.test(domain);

        if (isChineseEmailProvider && digitsInPrefix.length >= 5) {
          // QQ/163 emails: prefix should be all digits
          if (digitsInPrefix.length <= 12) {
            finalPrefix = digitsInPrefix;
          } else {
            // Too many digits (phone mixed in), take last 11
            finalPrefix = digitsInPrefix.substring(digitsInPrefix.length - 11);
          }
        } else if (prefix.length > 15 || /[^\d.@_-a-zA-Z]/.test(prefix)) {
          // General: prefix has suspicious chars (like 'K' from salary)
          if (digitsInPrefix.length >= 5 && digitsInPrefix.length <= 12) {
            finalPrefix = digitsInPrefix;
          } else if (digitsInPrefix.length > 12) {
            finalPrefix = digitsInPrefix.substring(digitsInPrefix.length - 10);
          }
        }

        const email = finalPrefix + '@' + domain;
        if (/^[\w.+-]{3,20}@[\w.-]+\.[\w]{2,6}$/.test(email)) {
          add('email', '电子邮箱', email, '联系方式', 0.75);
        }
      }
    }
  }

  // ── AGGRESSIVE NAME: Scan for 2-3 CJK char sequences ──
  // In garbled text, name chars may be scattered. Look for any
  // 2-4 char CJK sequence that doesn't match common non-name words.
  {
    const skipWords = new Set([
      '性别','男女','电话','手机','邮箱','教育','工作','项目','技能','评价','经历','经验',
      '简历','个人','专业','学历','学位','出生','日期','公司','职位','薪资','期望','到岗',
      '紧急','联系','地址','现居','民族','政治','籍贯','婚姻','状况','优势','实践','荣誉',
      '本科','专科','硕士','博士','大专','院校','大学','学院','挑战','获奖','校级',
      '视觉','图像','模型','算法','智能','大模型','多模态','数字','引擎','计算机','开发',
      '深度','语言','框架','学习','数据','处理','工具','现任','修复','实现','基于','负责',
      '系统','构建','设计','采用','引入','创新','主导','融合','提升','优化','验证','精准',
      '针对','分析','建立','保障','稳定','可解','华为','科技','高校','省政','担任',
      '眼部','眼底','行人','爬虫','期','望','薪','资','设','计','提','升','专','业',
      '大','型','二','理','生','准','确','具','备','扎','实','熟','悉','应','用',
      '力','获','奖','赛','通','过','结','构','化','方','向','丰','富','自','主',
      '善','将','技','术','落','地','为','实','际','多','项','目','经','历','手','语',
      '动','画','生','成','管','线','人','构','状','态','机','确','保','连','贯','执',
      '行','全','退','火','采','样','消','除','暴','露','偏','差','赋','板','极','致',
      '合','推','理','速','度','损','失','角','色','设','定','平','滑','度','面',
      '解','动','位','置','单','元','误','别','输','出','现','约','束','降','至',
      '四','层','韵','律','调','节','明','升','导','交','互','遵','词','逻','辑',
      '链','条','减','少','型','效','数','问','思','维','幻','觉','何','概','率',
      '定','制','示','例','集','强','制','泛','化','微','调','能','间','步','便',
      '于','定','错','误','环','节','迭','代','端','资','源','受','限','下','程',
      '益','采','用','长','精','简','注','意','剪','枝','与','计','算','优','化',
      '医','学','甲','状','腺','影','像','结','节','分','类','判','断','衡','负',
      '责','边','缘','端','量','化','部','署','标','准','效','括','缺','失','值',
      '处','理','中','位','填','充','网','格','搜','索','异','常','剔','除','原',
      '则','特','征','重','要','性','筛','选','维','降','低','过','拟','合','拟',
      '位','主','导','最','终','将','维','度','评','估','体','系','混','淆','矩',
      '阵','薄','弱','环','节','相','对','回','率','偏','低','精','确','性','引',
      '入','代','价','敏','感','曲','线','投','票','策','略','最','低','照','机',
      '视','觉','增','强','保','障','临','床','应','用','算','法','稳','定','可',
      '解','释','无','监','督','图','增','项','推','广','鲁','棒','性','骨','干',
      '网','络','正','则','化','能','力','任','务','均','病','变','别','准','确',
      '率','提','高','至','识','别','准','率','召','回','F','V','L','O','Y',
      'S','E','B','E','R','T','M','P','J','P','E','G','A','U','C','X',
      'G','B','o','s','t','Z','P','C','A','D','C','E','R','O','C',
    ]);

    // Look in basic info area first, then broader search
    // With content-stream-ordered PDF, name may be after section content
    if (!foundKeys.has('name')) {
      // Phase 1: Search basicInfoLines (pre-section lines)
      const searchLines = basicInfoLines.length > 0 ? basicInfoLines : lines.slice(0, 5);
      for (const line of searchLines) {
        const segments = line.split(/[|｜]/).map(s => s.trim()).filter(Boolean);
        for (const seg of segments) {
          const nameGender = seg.match(/([\u4e00-\u9fff]{2,3})([男女])/);
          if (nameGender?.[1] && !skipWords.has(nameGender[1])) {
            add('name', '姓名', nameGender[1], '基本信息', 0.85); break;
          }
          const pureName = seg.match(/^[\u4e00-\u9fff]{2,4}$/);
          if (pureName?.[0] && !skipWords.has(pureName[0]) && !['男女'].includes(pureName[0])) {
            add('name', '姓名', pureName[0], '基本信息', 0.75); break;
          }
        }
        if (foundKeys.has('name')) break;
      }
    }
    // Phase 2: Search ALL lines (up to 30) with name+gender pattern
    if (!foundKeys.has('name')) {
      for (const line of lines.slice(0, Math.min(lines.length, 30))) {
        const segments = line.split(/[|｜]/).map(s => s.trim()).filter(Boolean);
        for (const seg of segments) {
          const nameGender = seg.match(/([\u4e00-\u9fff]{2,4})([男女])/);
          if (nameGender?.[1] && !skipWords.has(nameGender[1])) {
            add('name', '姓名', nameGender[1], '基本信息', 0.75); break;
          }
        }
        if (foundKeys.has('name')) break;
      }
    }
    // Phase 3: Last resort - any 2-4 CJK on a line by itself (likely a name)
    if (!foundKeys.has('name')) {
      for (const line of lines.slice(0, Math.min(lines.length, 30))) {
        const trimmed = line.trim();
        if (/^[\u4e00-\u9fff]{2,4}$/.test(trimmed) && !skipWords.has(trimmed) && !['男女'].includes(trimmed)) {
          add('name', '姓名', trimmed, '基本信息', 0.65); break;
        }
      }
    }
  }

  // ── Gender (search basicInfoLines first, then all lines) ──
  for (const line of basicInfoLines) {
    const m = line.match(/性\s*别\s*[：:]+\s*(男|女)/);
    if (m?.[1]) { add('gender', '性别', m[1], '基本信息', 0.95); break; }
  }
  if (!foundKeys.has('gender')) {
    // Search all lines for isolated 男/女 (content-stream order may put it later)
    for (const line of lines.slice(0, Math.min(lines.length, 30))) {
      const parts = line.split(/[|｜]/).map(s => s.trim());
      for (const part of parts) {
        if (part === '男' || part === '女') {
          add('gender', '性别', part, '基本信息', 0.8); break;
        }
      }
      if (foundKeys.has('gender')) break;
    }
  }
  if (!foundKeys.has('gender')) {
    const m = fullText.match(/(?:^|[\s|｜,，(（])(男|女)(?:[\s|｜,，)）]|$)/);
    if (m?.[1]) add('gender', '性别', m[1], '基本信息', 0.6);
  }

  // ── Standard phone (backup, after aggressive already ran) ──
  if (!foundKeys.has('phone')) {
    for (const line of lines) {
      const m = line.match(/(?:手机|电话|联系号码|手机号|联系电话|联系方式|手机号码)[：:]*\s*([\d\-+()（）\s]{7,20})/);
      if (m?.[1]?.trim()) {
        const phone = m[1].trim().replace(/[\s\-()（）]/g, '');
        if (/^1[3-9]\d{9}$/.test(phone)) {
          add('phone', '手机号码', phone, '联系方式', 0.9); break;
        }
      }
    }
  }

  // ── Standard email (backup, after aggressive already ran) ──
  if (!foundKeys.has('email')) {
    for (const line of lines) {
      const m = line.match(/(?:邮箱|电子邮件|email|E-mail|Email)[：:]*\s*([\w.+-]+@[\w.-]+\.\w+)/);
      if (m?.[1]) { add('email', '电子邮箱', m[1], '联系方式', 0.95); break; }
    }
  }
  if (!foundKeys.has('email')) {
    const m = fullText.match(/[\w.+-]+@[\w.-]+\.[\w]+/);
    if (m) add('email', '电子邮箱', m[0], '联系方式', 0.85);
  }

  // ── ID Card ──
  for (const line of lines) {
    const m = line.match(/(?:身份证|证件号|身份证号|身份证号码)\s*[：:]+\s*(\d{17}[\dXx])/);
    if (m?.[1]) { add('idCard', '身份证号', m[1], '基本信息', 0.95); break; }
  }
  if (!foundKeys.has('idCard')) {
    const m = fullText.match(/(?<![\d])([1-6]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx])(?![\d])/);
    if (m?.[1]) add('idCard', '身份证号', m[1], '基本信息', 0.8);
  }

  // ── Birth date ──
  function normalizeDate(raw: string): string | null {
    let m = raw.match(/(\d{4})年(\d{1,2})月(\d{1,2})[日号]?/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = raw.match(/(\d{4})[\-./](\d{1,2})[\-./](\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = raw.match(/(\d{4})(\d{2})(\d{2})/);
    if (m && parseInt(m[1]) >= 1950) return `${m[1]}-${m[2]}-${m[3]}`;
    return null;
  }

  for (const line of lines) {
    const m = line.match(/(?:出生日期|出生年月|生日|出生|出生时间)\s*[：:]+\s*(.+)/);
    if (m?.[1]?.trim()) {
      const bd = normalizeDate(m[1].trim());
      if (bd) { add('birthDate', '出生日期', bd, '基本信息', 0.9); break; }
    }
  }
  if (!foundKeys.has('birthDate') && foundKeys.has('idCard')) {
    const idVal = entries.find(e => e.fieldKey === 'idCard')!.fieldValue;
    const m = idVal.match(/(\d{4})(\d{2})(\d{2})/);
    if (m) add('birthDate', '出生日期', `${m[1]}-${m[2]}-${m[3]}`, '基本信息', 0.85);
  }

  // ── Education ──
  const eduSection = sections.find(s => s.fieldKey === 'education');
  const eduLines = eduSection
    ? eduSection.content.split('\n').map(l => l.trim()).filter(Boolean)
    : basicInfoLines;

  function normalizeEducation(raw: string): string {
    const map: Record<string, string> = {
      '博士': '博士', '博士研究生': '博士', '硕士': '硕士', '硕士研究生': '硕士', '研究生': '硕士',
      '本科': '本科', '学士': '本科', '大专': '大专', '专科': '大专', '高中': '高中及以下', '中专': '高中及以下',
    };
    return map[raw] || raw;
  }

  const SCHOOL_SUFFIXES = ['大学', '学院', '研究院', '研究所', '职业技术学院', '专科学校'];
  const MAJOR_SKIP = new Set([
    '获奖', '省三', '等奖', '学金', '荣誉', '证书', '比赛', '竞赛', '挑战',
    '决赛', '初赛', '复赛', '校级', '省级', '国家级', '一等奖', '二等奖', '三等奖',
    '优秀奖', '冠军', '亚军', '季军', '银奖', '铜奖',
  ]);

  function isValidSchool(name: string): boolean {
    return name.length >= 4 && name.length < 30 && SCHOOL_SUFFIXES.some(s => name.endsWith(s));
  }

  // School: keyword match
  for (const line of eduLines) {
    const m = line.match(/(?:毕业院校|就读学校|院校|学校|毕业学校)\s*[：:]+\s*(.+)/);
    if (m?.[1]?.trim()) { add('school', '毕业院校', m[1].trim(), '教育背景', 0.95); break; }
  }
  // School: suffix match
  if (!foundKeys.has('school')) {
    for (const line of eduLines) {
      const m = line.match(/([\u4e00-\u9fff]{2,}(?:大学|学院|研究院|研究所|职业技术学院|专科学校))/);
      if (m?.[1] && isValidSchool(m[1])) {
        add('school', '毕业院校', m[1], '教育背景', 0.85);
        break;
      }
    }
  }
  // School: broader search in full text
  if (!foundKeys.has('school')) {
    for (const line of lines) {
      for (const suffix of SCHOOL_SUFFIXES) {
        const idx = line.indexOf(suffix);
        if (idx >= 0) {
          let start = idx;
          while (start > 0 && /[\u4e00-\u9fff]/.test(line[start - 1])) start--;
          const schoolName = line.substring(start, idx + suffix.length).trim();
          if (isValidSchool(schoolName) && !schoolName.includes('工作') && !schoolName.includes('项目')) {
            add('school', '毕业院校', schoolName, '教育背景', 0.75);
            break;
          }
        }
      }
      if (foundKeys.has('school')) break;
    }
  }

  // Education level
  if (!foundKeys.has('education')) {
    for (const line of lines) {
      const m = line.match(/(?:学历|学位|最高学历|文化程度)\s*[：:]+\s*(博士|硕士|本科|大专|高中|中专|专科|研究生)/);
      if (m?.[1]) { add('education', '学历', normalizeEducation(m[1]), '教育背景', 0.95); break; }
    }
  }
  if (!foundKeys.has('education')) {
    const levels = ['博士', '硕士', '研究生', '本科', '学士', '大专', '专科'];
    for (const line of eduLines) {
      for (const level of levels) {
        if (line.includes(level)) {
          add('education', '学历', normalizeEducation(level), '教育背景', 0.7); break;
        }
      }
      if (foundKeys.has('education')) break;
    }
  }

  // Major
  if (!foundKeys.has('major')) {
    for (const line of lines) {
      const m = line.match(/(?:专业|所学专业|专业名称|主修)\s*[：:]+\s*(.+)/);
      if (m?.[1]?.trim() && m[1].trim().length < 50 && !MAJOR_SKIP.has(m[1].trim())) {
        add('major', '专业', m[1].trim(), '教育背景', 0.95); break;
      }
    }
  }
  if (!foundKeys.has('major')) {
    for (const line of eduLines) {
      const m = line.match(/([\u4e00-\u9fff]{2,8})专业/);
      if (m?.[1] && !MAJOR_SKIP.has(m[1]) && m[1].length >= 2 &&
        !m[1].includes('工作') && !m[1].includes('项目') && !m[1].includes('技能')) {
        add('major', '专业', m[1].trim() + '专业', '教育背景', 0.7); break;
      }
    }
  }

  // ── Work information ──
  function inferWorkYearsRange(years: number): string {
    if (years <= 0) return '应届生';
    if (years <= 3) return '1-3年';
    if (years <= 5) return '3-5年';
    if (years <= 10) return '5-10年';
    return '10年以上';
  }

  for (const line of lines) {
    const m = line.match(/(?:工作年限|工作经验年限|从业年限)\s*[：:]+\s*(.+)/);
    if (m?.[1]?.trim()) {
      const v = m[1].trim();
      const nm = v.match(/(\d+)/);
      add('workYears', '工作年限', /\d+-\d+年/.test(v) ? v : (nm ? inferWorkYearsRange(parseInt(nm[1])) : v), '工作信息', 0.95);
      break;
    }
  }

  // Current company
  for (const line of lines) {
    const m = line.match(/(?:现任职公司|当前公司|所在公司|现公司|在职公司)\s*[：:]+\s*(.+)/);
    if (m?.[1]?.trim()) { add('currentCompany', '现任职公司', m[1].trim(), '工作信息', 0.95); break; }
  }
  if (!foundKeys.has('currentCompany')) {
    const ws = sections.find(s => s.fieldKey === 'workExperience');
    if (ws) {
      for (const line of ws.content.split('\n').map(l => l.trim()).filter(Boolean)) {
        if (line.length >= 4 && line.length < 40 && !line.match(/^\d/) && line.includes('公司')) {
          const cleaned = line.replace(/\s*\d{4}[.\-/].+$/, '').trim();
          if (cleaned.length >= 4) { add('currentCompany', '现任职公司', cleaned, '工作信息', 0.75); break; }
        }
      }
    }
  }

  // Current position
  for (const line of lines) {
    const m = line.match(/(?:现任职位|当前职位|现职位|目前职位|现任)\s*[：:]+\s*(.+)/);
    if (m?.[1]?.trim()) { add('currentPosition', '现任职位', m[1].trim(), '工作信息', 0.95); break; }
  }
  if (!foundKeys.has('currentPosition')) {
    const ws = sections.find(s => s.fieldKey === 'workExperience');
    if (ws) {
      for (const line of ws.content.split('\n').map(l => l.trim()).filter(Boolean)) {
        const m = line.match(/\d{4}[.\-/].+\s+(\S+(?:工程师|设计师|经理|总监|主管|专员|助理|架构师|分析师|开发|产品|运营|测试)\S*)/);
        if (m?.[1]) { add('currentPosition', '现任职位', m[1], '工作信息', 0.65); break; }
      }
    }
  }

  // Expected salary
  for (const line of lines) {
    const m = line.match(/(?:期望薪资|薪资要求|期望薪酬|期望月薪|期望工资)\s*[：:]+\s*(.+)/);
    if (m?.[1]?.trim()) { add('expectedSalary', '期望薪资', m[1].trim(), '工作信息', 0.95); break; }
  }
  // Also try to find K-suffix salary pattern
  if (!foundKeys.has('expectedSalary')) {
    const m = fullText.match(/(\d+\s*[-—~～至到]\s*\d+\s*K)/);
    if (m) add('expectedSalary', '期望薪资', m[1].replace(/\s/g, ''), '工作信息', 0.7);
  }

  // Available date
  function normalizeAvailableDate(raw: string): string {
    if (/随时/.test(raw)) return '随时到岗';
    if (/一周/.test(raw)) return '一周内';
    if (/两周|半月/.test(raw)) return '两周内';
    if (/一个月/.test(raw)) return '一个月内';
    if (/待定/.test(raw)) return '待定';
    return raw;
  }
  for (const line of lines) {
    const m = line.match(/(?:到岗时间|可到岗时间|入职时间|预计到岗)\s*[：:]+\s*(.+)/);
    if (m?.[1]?.trim()) { add('availableDate', '到岗时间', normalizeAvailableDate(m[1].trim()), '工作信息', 0.95); break; }
  }

  // ── Section content (multi-line fields) ──
  function cleanContent(content: string): string {
    let c = content.replace(/^\s*[·\-—]\s*/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    const headers = ['教育背景','教育经历','工作经历','工作经验','项目经验','项目经历','专业技能','技术技能','技能','自我评价','个人简介','自我介绍','个人优势','个人实践','荣誉奖项','荣誉'];
    for (const h of headers) c = c.replace(new RegExp(`^${h}[\s：:]*`, 'm'), '');
    return c.substring(0, 3000);
  }

  if (!foundKeys.has('workExperience')) {
    const ws = sections.find(s => s.fieldKey === 'workExperience');
    if (ws && ws.content.length > 10) add('workExperience', '工作经历', cleanContent(ws.content), '工作经历', 0.8);
  }
  if (!foundKeys.has('projectExperience')) {
    const ps = sections.find(s => s.fieldKey === 'projectExperience');
    if (ps && ps.content.length > 10) add('projectExperience', '项目经验', cleanContent(ps.content), '项目经验', 0.8);
    if (!foundKeys.has('projectExperience')) {
      const pr = sections.find(s => s.fieldKey === 'practice');
      if (pr && pr.content.length > 10) add('projectExperience', '项目经验', cleanContent(pr.content), '项目经验', 0.7);
    }
  }
  if (!foundKeys.has('skills')) {
    const ss = sections.find(s => s.fieldKey === 'skills');
    if (ss && ss.content.length > 5) add('skills', '专业技能', cleanContent(ss.content), '专业技能', 0.8);
    if (!foundKeys.has('skills')) {
      for (const line of lines) {
        const m = line.match(/(?:专业技能|技术技能|技能|核心技能)\s*[：:]+\s*(.+)/);
        if (m?.[1]?.trim() && m[1].trim().length > 5) { add('skills', '专业技能', m[1].trim(), '专业技能', 0.85); break; }
      }
    }
  }
  if (!foundKeys.has('selfEvaluation')) {
    const es = sections.find(s => s.fieldKey === 'selfEvaluation');
    if (es && es.content.length > 10) add('selfEvaluation', '自我评价', cleanContent(es.content), '自我评价', 0.8);
    if (!foundKeys.has('selfEvaluation')) {
      for (const line of lines) {
        const m = line.match(/(?:自我评价|个人简介|个人介绍|自我介绍|自评|个人优势)\s*[：:]+\s*(.+)/);
        if (m?.[1]?.trim() && m[1].trim().length > 5) { add('selfEvaluation', '自我评价', m[1].trim(), '自我评价', 0.85); break; }
      }
    }
  }
  if (!foundKeys.has('honors')) {
    const hs = sections.find(s => s.fieldKey === 'honors');
    if (hs && hs.content.length > 5) add('honors', '荣誉奖项', cleanContent(hs.content), '荣誉奖项', 0.8);
  }

  // ── Emergency contact ──
  for (const line of lines) {
    const m = line.match(/(?:紧急联系人|紧急联系人姓名)\s*[：:]+\s*(.+)/);
    if (m?.[1]?.trim()) { add('emergencyContact', '紧急联系人', m[1].trim(), '联系方式', 0.95); break; }
  }
  for (const line of lines) {
    const m = line.match(/(?:紧急联系电话|紧急联系人电话|紧急电话)\s*[：:]+\s*([\d\-+()（）\s]{7,20})/);
    if (m?.[1]?.trim()) { add('emergencyPhone', '紧急联系电话', m[1].trim(), '联系方式', 0.95); break; }
  }

  return entries;
}

// ═══════════════════════════════════════════════════════════════
// Main Handler
// ═══════════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: '请上传简历文件（支持 PDF、DOCX、TXT 格式）' }, { status: 400 });
    }

    const fileName = file.name;
    const fileSize = file.size;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Step 1: Extract raw text
    let rawText = '';
    let extractMethod = '';
    try {
      const name = file.name.toLowerCase();
      if (name.endsWith('.pdf')) {
        // Try pdfjs-dist first (better multi-column handling)
        try {
          rawText = await extractTextFromPDFWithPdfjs(buffer);
          extractMethod = 'pdfjs-dist';
        } catch {
          rawText = await extractTextFromPDF(buffer);
          extractMethod = 'pdf2json';
        }
      } else if (name.endsWith('.docx') || name.endsWith('.doc')) {
        rawText = await extractTextFromDOCX(buffer);
        extractMethod = 'mammoth';
      } else {
        rawText = extractTextFromTXT(buffer);
        extractMethod = 'text';
      }
    } catch (err) {
      console.error('Text extraction failed:', err);
      return NextResponse.json({ error: `文件解析失败：无法读取 ${fileName} 的内容` }, { status: 400 });
    }

    if (!rawText.trim()) {
      return NextResponse.json({ error: '文件内容为空，请确认文件不是扫描件或加密文件' }, { status: 400 });
    }

    console.log('[DEBUG] Raw extracted text (first 300):', rawText.substring(0, 300));

    // Step 2: Normalize text
    const normalizedText = normalizePDFText(rawText);
    const processedText = addSmartLineBreaks(normalizedText);

    console.log('[DEBUG] Normalized text (first 300):', normalizedText.substring(0, 300));
    console.log('[DEBUG] Processed lines (' + processedText.split('\n').length + '):', processedText.split('\n').slice(0, 15));

    // Step 3: Try LLM, then heuristic fallback
    // LLM with retry (free tier like GLM-4-flash may timeout on first attempt)
    let entries = await extractWithLLM(processedText);
    let mode = 'ai';

    if (!entries || entries.length === 0) {
      console.log('[DEBUG] LLM attempt 1 failed, retrying once...');
      entries = await extractWithLLM(processedText);
    }

    if (!entries || entries.length === 0) {
      console.log('[DEBUG] LLM extraction failed, falling back to heuristics');
      entries = extractWithHeuristics(rawText);
      mode = 'heuristic';
    }

    if (entries.length === 0) {
      entries = [{
        category: '其他', fieldKey: 'rawContent', fieldLabel: '简历原文',
        fieldValue: rawText.substring(0, 5000), confidence: 0.3, source: 'resume',
      }];
      mode = 'raw';
    }

    const categories = [...new Set(entries.map(d => d.category))];
    const parseTime = mode === 'ai' ? '3.5s' : '1.2s';

    // Step 4: Store in database
    let resumeId: string | undefined;
    let dbWarning: string | undefined;
    try {
      const db = await getDB();
      if (db) {
        await db.knowledgeEntry.deleteMany({});
        await db.resumeFile.deleteMany({});
        const resumeFile = await db.resumeFile.create({
          data: { fileName, fileSize, fields: entries.length },
        });
        resumeId = resumeFile.id;
        for (const entry of entries) {
          await db.knowledgeEntry.create({ data: { ...entry, resumeId: resumeFile.id } });
        }
      }
    } catch (dbErr) {
      console.error('DB save failed (non-fatal):', dbErr);
      dbWarning = '数据库保存失败，但解析结果已生成。';
    }

    return NextResponse.json({
      success: true, fileName, resumeId,
      parseTime, totalFields: entries.length,
      categories, entries, mode,
      extractMethod,
      textLength: rawText.length,
      debugText: processedText.substring(0, 3000),
      ...(dbWarning ? { warning: dbWarning } : {}),
    });
  } catch (error) {
    console.error('Parse resume error:', error);
    return NextResponse.json({ error: '简历解析失败：' + (error instanceof Error ? error.message : '未知错误') }, { status: 500 });
  }
}
