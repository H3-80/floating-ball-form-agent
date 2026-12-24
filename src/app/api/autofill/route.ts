import { NextRequest, NextResponse } from 'next/server';
import { getDB } from '@/lib/db';

const FIELD_ALIASES: Record<string, string[]> = {
  name: ['姓名', '名字', '真实姓名', '您的姓名', 'name', 'fullname'],
  gender: ['性别'],
  birthDate: ['出生日期', '生日', '出生年月', '出生日期(年月日)', 'birthday', 'dob', 'dateOfBirth'],
  phone: ['手机号码', '手机号', '联系电话', '电话', '手机', '联系方式'],
  email: ['电子邮箱', '邮箱', 'email', '电子邮件', '邮箱地址'],
  idCard: ['身份证号', '身份证', '证件号', '身份证号码'],
  school: ['毕业院校', '就读学校', '院校', '学校', '毕业学校'],
  education: ['学历', '学位', '最高学历', '文化程度', 'degree', 'educationLevel'],
  major: ['专业', '所学专业', '专业名称'],
  workYears: ['工作年限', '工作经验年限', '从业年限', 'experienceYears', 'yearsOfExperience'],
  currentCompany: ['现任职公司', '当前公司', '所在公司', '现公司', 'company', 'lastCompany'],
  currentPosition: ['现任职位', '当前职位', '现职位', '目前职位', 'position', 'lastPosition', 'title', 'jobTitle'],
  expectedSalary: ['期望薪资', '期望月薪', '薪资要求', '期望薪酬'],
  workExperience: ['工作经历', '从业经历', '工作经历描述', 'workDesc', 'workDescription', 'workHistory', 'jobHistory'],
  projectExperience: ['项目经验', '项目经历', '主要项目', 'projects', 'projectList'],
  skills: ['专业技能', '技术技能', '技能', '核心技能', 'techSkills', 'skillList', 'technicalSkills'],
  selfEvaluation: ['自我评价', '个人简介', '个人介绍', '自我介绍', '自评', 'summary', 'personalSummary', 'aboutMe'],
  emergencyContact: ['紧急联系人', '紧急联系人姓名'],
  emergencyPhone: ['紧急联系电话', '紧急联系人电话', '紧急电话', '紧急人电话'],
  availableDate: ['到岗时间', '可到岗时间', '入职时间', 'startDate', 'onboardingDate'],
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const fields = body.fields || body;

    const db = await getDB();
    const knowledgeEntries = db ? await db.knowledgeEntry.findMany() : [];
    const knowledgeMap: Record<string, { value: string; confidence: number }> = {};
    knowledgeEntries.forEach(entry => {
      knowledgeMap[entry.fieldKey] = { value: entry.fieldValue, confidence: entry.confidence };
    });

    const fillResults = fields.map((field: { id: string; name?: string; label?: string; type: string; required: boolean }) => {
      const fieldName = field.name || field.label || '';

      if (!fieldName) {
        return {
          fieldId: field.id, fieldName: '未知字段', fieldType: field.type,
          required: field.required, matched: false, matchedKey: '',
          filledValue: '', confidence: 0, status: field.required ? 'missing' : 'skipped',
        };
      }

      let bestMatch: { key: string; score: number } | null = null;
      for (const [key, aliases] of Object.entries(FIELD_ALIASES)) {
        if (!knowledgeMap[key]) continue;
        for (const alias of aliases) {
          const exactMatch = fieldName === alias;
          const nameInAlias = alias.includes(fieldName) && alias !== fieldName;
          const aliasInName = fieldName.includes(alias) && alias !== fieldName;
          let score = 0;
          if (exactMatch) score = 100;
          else if (nameInAlias && alias.length <= fieldName.length * 1.5) score = 80;
          else if (aliasInName && fieldName.length <= alias.length * 1.5) score = 70;
          else if (nameInAlias) score = 50;
          else if (aliasInName) score = 40;
          if (score > 0 && (!bestMatch || score > bestMatch.score)) {
            bestMatch = { key, score };
          }
        }
      }

      const matched = !!bestMatch;
      const matchedKey = bestMatch?.key || '';
      const matchedValue = bestMatch ? knowledgeMap[bestMatch.key].value : '';
      const confidence = bestMatch ? knowledgeMap[bestMatch.key].confidence : 0;

      return {
        fieldId: field.id, fieldName, fieldType: field.type,
        required: field.required, matched, matchedKey,
        filledValue: matchedValue, confidence,
        status: matched ? 'filled' : (field.required ? 'missing' : 'skipped'),
      };
    });

    const filled = fillResults.filter(r => r.status === 'filled').length;
    const missing = fillResults.filter(r => r.status === 'missing').length;
    const skipped = fillResults.filter(r => r.status === 'skipped').length;

    if (db) {
      try {
        await db.fillRecord.create({
          data: {
            formUrl: 'https://careers.example.com/apply/frontend-engineer',
            totalFields: fields.length, filledFields: filled, emptyFields: missing,
            duration: Math.floor(Math.random() * 3000) + 5000,
            status: missing > 0 ? 'partial' : 'success',
            details: { filled, missing, skipped, fillRate: Math.round((filled / fields.length) * 100) },
          },
        });
      } catch { /* non-critical */ }
    }

    await new Promise(resolve => setTimeout(resolve, 800));

    return NextResponse.json({
      results: fillResults,
      summary: { total: fields.length, filled, missing, skipped, fillRate: Math.round((filled / fields.length) * 100) },
    });
  } catch (error) {
    console.error('Autofill error:', error);
    return NextResponse.json({ error: 'Failed to auto-fill' }, { status: 500 });
  }
}
