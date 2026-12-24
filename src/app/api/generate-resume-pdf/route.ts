import { NextRequest, NextResponse } from 'next/server';
import { execSync } from 'child_process';
import { writeFileSync, readFileSync, unlinkSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { resume } = body;

    if (!resume?.name) {
      return NextResponse.json({ error: '简历数据无效' }, { status: 400 });
    }

    // Create temp dir
    const tmpDir = join(process.cwd(), 'tmp', 'resume-pdf');
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true });

    const id = randomUUID();
    const jsonPath = join(tmpDir, `${id}.json`);
    const pdfPath = join(tmpDir, `${id}.pdf`);

    try {
      // Write JSON input
      writeFileSync(jsonPath, JSON.stringify(resume, null, 2), 'utf-8');

      // Generate PDF via Python script
      const scriptPath = join(process.cwd(), 'scripts', 'generate_resume_pdf.py');
      execSync(`python3 "${scriptPath}" "${jsonPath}" "${pdfPath}"`, {
        timeout: 15000,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      // Read PDF
      const pdfBuffer = readFileSync(pdfPath);

      // Clean up
      try { unlinkSync(jsonPath); } catch {}
      try { unlinkSync(pdfPath); } catch {}

      // Return PDF with proper headers
      const fileName = `resume_${resume.name}_${resume.targetJob || 'targeted'}.pdf`;
      return new NextResponse(pdfBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(fileName)}"`,
          'Content-Length': pdfBuffer.length.toString(),
        },
      });
    } catch (execError) {
      // Clean up on error
      try { unlinkSync(jsonPath); } catch {}
      try { unlinkSync(pdfPath); } catch {}
      console.error('PDF generation error:', execError);
      return NextResponse.json({ error: 'PDF生成失败' }, { status: 500 });
    }
  } catch (error) {
    console.error('Generate resume PDF error:', error);
    return NextResponse.json({ error: 'PDF生成失败' }, { status: 500 });
  }
}
