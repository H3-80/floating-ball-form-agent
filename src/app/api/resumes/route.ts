import { NextRequest, NextResponse } from 'next/server';
import { getDB } from '@/lib/db';

export async function GET() {
  try {
    const db = await getDB();
    if (!db) return NextResponse.json([], { status: 503 });

    const resumes = await db.resumeFile.findMany({
      orderBy: { parsedAt: 'desc' },
    });
    return NextResponse.json(resumes);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch resumes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDB();
    if (!db) return NextResponse.json({ error: '数据库未初始化' }, { status: 503 });

    const body = await request.json();
    const { fileName, fileSize, fields } = body;

    if (!fileName) {
      return NextResponse.json({ error: 'fileName is required' }, { status: 400 });
    }

    const resume = await db.resumeFile.create({
      data: { fileName, fileSize: fileSize ?? 0, fields: fields ?? 0 },
    });

    return NextResponse.json(resume);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create resume' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const db = await getDB();
    if (!db) return NextResponse.json({ error: '数据库未初始化' }, { status: 503 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Resume ID is required' }, { status: 400 });
    }

    await db.knowledgeEntry.deleteMany({ where: { resumeId: id } });
    await db.resumeFile.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete resume' }, { status: 500 });
  }
}
