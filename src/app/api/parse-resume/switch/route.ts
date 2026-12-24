import { NextRequest, NextResponse } from 'next/server';
import { getDB } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const db = await getDB();
    if (!db) return NextResponse.json({ error: '数据库未初始化' }, { status: 503 });

    const body = await request.json();
    const { fileName, resumeData } = body;

    if (!Array.isArray(resumeData)) {
      return NextResponse.json({ error: 'resumeData must be an array' }, { status: 400 });
    }

    // Clear old entries so the switched resume replaces previous data
    await db.knowledgeEntry.deleteMany({});
    await db.resumeFile.deleteMany({});

    const resumeFile = await db.resumeFile.create({
      data: { fileName: fileName || 'resume.pdf', fileSize: 0, fields: resumeData.length },
    });

    for (const entry of resumeData) {
      await db.knowledgeEntry.create({
        data: {
          category: entry.category, fieldKey: entry.fieldKey,
          fieldLabel: entry.fieldLabel, fieldValue: entry.fieldValue,
          confidence: entry.confidence ?? 0.95, source: entry.source ?? 'resume',
          resumeId: resumeFile.id,
        },
      });
    }

    return NextResponse.json({ success: true, totalFields: resumeData.length, resumeId: resumeFile.id });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to switch resume' }, { status: 500 });
  }
}
