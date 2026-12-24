import { NextRequest, NextResponse } from 'next/server';
import { getDB } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const db = await getDB();
    if (!db) return NextResponse.json([], { status: 503 });

    const { searchParams } = new URL(request.url);
    const resumeId = searchParams.get('resumeId');

    const entries = await db.knowledgeEntry.findMany({
      where: resumeId ? { resumeId } : {},
      orderBy: { category: 'asc' },
    });
    return NextResponse.json(entries);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch knowledge entries' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDB();
    if (!db) return NextResponse.json({ error: '数据库未初始化' }, { status: 503 });

    const body = await request.json();
    const { category, fieldKey, fieldLabel, fieldValue, confidence, source, resumeId } = body;

    const existing = await db.knowledgeEntry.findFirst({
      where: { fieldKey, resumeId: resumeId ?? null },
    });

    let entry;
    if (existing) {
      entry = await db.knowledgeEntry.update({
        where: { id: existing.id },
        data: { fieldValue, fieldLabel, category, confidence, source, resumeId: resumeId ?? null },
      });
    } else {
      entry = await db.knowledgeEntry.create({
        data: { category, fieldKey, fieldLabel, fieldValue, confidence: confidence ?? 0.95, source: source ?? 'manual', resumeId: resumeId ?? null },
      });
    }

    return NextResponse.json(entry);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save knowledge entry' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const db = await getDB();
    if (!db) return NextResponse.json({ error: '数据库未初始化' }, { status: 503 });

    const body = await request.json();
    const { id, fieldValue, fieldLabel, category } = body;

    const entry = await db.knowledgeEntry.update({
      where: { id },
      data: { fieldValue, fieldLabel, category },
    });

    return NextResponse.json(entry);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update knowledge entry' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const db = await getDB();
    if (!db) return NextResponse.json({ error: '数据库未初始化' }, { status: 503 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await db.knowledgeEntry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete knowledge entry' }, { status: 500 });
  }
}
