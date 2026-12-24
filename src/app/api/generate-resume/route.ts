import { NextRequest, NextResponse } from 'next/server';
import { getDB } from '@/lib/db';

// Generate targeted resume based on job position + knowledge entries
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobTitle, company, jobRequirements, jobDescription, resumeId } = body;

    if (!jobTitle?.trim()) {
      return NextResponse.json({ error: '请输入目标岗位名称' }, { status: 400 });
    }

    // Fetch knowledge entries
    const db = await getDB();
    const where = resumeId ? { resumeId } : {};
    const entries = db
      ? await db.knowledgeEntry.findMany({ where, orderBy: { category: 'asc' } })
      : [];

    if (entries.length === 0) {
      return NextResponse.json({ error: '知识库为空，请先解析简历' }, { status: 400 });
    }

    // Extract base info from knowledge entries
    const getField = (key: string) => entries.find(e => e.fieldKey === key)?.fieldValue || '';
    const name = getField('name') || getField('姓名') || '候选人';
    const phone = getField('phone') || getField('手机') || '';
    const email = getField('email') || getField('邮箱') || '';
    const school = getField('school') || getField('毕业院校') || '';
    const education = getField('education') || getField('学历') || '';
    const major = getField('major') || getField('专业') || '';
    const workYears = getField('workYears') || getField('工作年限') || '';
    const currentCompany = getField('currentCompany') || getField('现任职公司') || '';
    const currentPosition = getField('currentPosition') || getField('现任职位') || '';
    const workExperience = getField('workExperience') || getField('工作经历') || '';
    const projectExperience = getField('projectExperience') || getField('项目经验') || '';
    const skills = getField('skills') || getField('专业技能') || '';

    // Generate targeted professional summary based on job position
    const summaryTemplates: Record<string, string[]> = {
      '前端': [
        `具备${workYears || '多年'}前端开发经验的工程师，精通React/Vue等主流框架，具备扎实的JavaScript/TypeScript功底。${currentCompany ? `曾在${currentCompany}担任${currentPosition}，` : ''}主导过多个大型项目的前端架构设计与性能优化。对${jobTitle}岗位有浓厚兴趣，${jobRequirements ? `特别是在${jobRequirements.split('、').slice(0, 3).join('、')}方面有深入实践。` : '希望在新平台发挥技术专长。'}`,
      ],
      '后端': [
        `${workYears || '多年'}后端开发经验，熟练掌握Java/Python/Go等语言及Spring Boot/Django等框架。${currentCompany ? `在${currentCompany}任${currentPosition}期间，` : ''}负责过高并发系统设计和微服务架构搭建。对${jobTitle}岗位充满热情，期待在${company || '贵公司'}创造更大价值。`,
      ],
      '全栈': [
        `全栈工程师，${workYears || '多年'}开发经验，前端精通React/Vue，后端熟悉Node.js/Python/Java。${currentCompany ? `在${currentCompany}负责全栈开发工作，` : ''}具备独立完成从0到1产品开发的能力。${jobRequirements ? `与${jobTitle}岗位需求高度匹配，特别是在${jobRequirements.split('、').slice(0, 3).join('、')}方面。` : ''}`,
      ],
      'AI': [
        `${workYears || '多年'}AI/算法开发经验，熟悉深度学习、NLP、计算机视觉等方向。${currentCompany ? `在${currentCompany}任${currentPosition}，` : ''}有实际的模型训练和部署经验。对${jobTitle}岗位有强烈兴趣，${jobDescription ? '理解岗位核心挑战并具备相应解决方案。' : '期待在AI领域深耕发展。'}`,
      ],
      '产品': [
        `${workYears || '多年'}产品经理经验，${currentCompany ? `曾在${currentCompany}担任${currentPosition}，` : ''}主导过多个从0到1的产品项目。擅长用户需求分析、产品规划和跨团队协作。对${jobTitle}岗位有清晰认知，期待在${company || '新平台'}推动产品创新。`,
      ],
      '设计': [
        `${workYears || '多年'}设计经验，精通Figma/Sketch等设计工具，${currentCompany ? `在${currentCompany}任${currentPosition}，` : ''}有丰富的UI/UX设计作品和设计系统搭建经验。对${jobTitle}岗位充满热情，期待创造出色的用户体验。`,
      ],
      '测试': [
        `${workYears || '多年'}测试/质量保障经验，精通自动化测试、性能测试、接口测试。${currentCompany ? `在${currentCompany}任${currentPosition}，` : ''}搭建过完整的测试体系和CI/CD质量门禁。对${jobTitle}岗位有浓厚兴趣，期待提升产品质量。`,
      ],
      '运维': [
        `${workYears || '多年'}运维/DevOps经验，熟悉Linux、Docker、Kubernetes、AWS等云原生技术栈。${currentCompany ? `在${currentCompany}任${currentPosition}，` : ''}负责过大规模集群的运维管理和自动化体系建设。`,
      ],
      '数据': [
        `${workYears || '多年'}数据开发/分析经验，熟练使用SQL、Python、Spark等工具。${currentCompany ? `在${currentCompany}任${currentPosition}，` : ''}有丰富的数据仓库建设、ETL开发、数据可视化经验。`,
      ],
    };

    let summary = '';
    const matchedKey = Object.keys(summaryTemplates).find(k => jobTitle.includes(k));
    if (matchedKey) {
      summary = summaryTemplates[matchedKey][0];
    } else {
      summary = `${workYears || '多年'}相关工作经验的专业人士。${currentCompany ? `曾在${currentCompany}担任${currentPosition}，` : ''}具备扎实的专业基础和丰富的项目实战经验。对${jobTitle}岗位有强烈兴趣，${company ? `期待加入${company}团队。` : '期待在新的平台发挥专长。'}`;
    }

    const experienceBullets = workExperience
      ? workExperience.split('\n').filter(Boolean).map(line => line.replace(/^\d+[.、]\s*/, ''))
      : [];

    if (jobRequirements && experienceBullets.length > 0) {
      const reqKeywords = jobRequirements.split(/[、,，]/).map(s => s.trim()).filter(Boolean).slice(0, 3);
      if (reqKeywords.length > 0) {
        experienceBullets.push(`具备${reqKeywords.join('、')}等技术能力，与目标岗位高度匹配`);
      }
    }

    let enhancedSkills = skills;
    if (jobRequirements && skills) {
      const skillSet = new Set(skills.split(/[,，、]/).map(s => s.trim()).filter(Boolean));
      const reqSkills = jobRequirements.split(/[、,，]/).map(s => s.trim()).filter(Boolean);
      const missing = reqSkills.filter(r => !Array.from(skillSet).some(s => s.includes(r) || r.includes(s)));
      if (missing.length > 0) {
        enhancedSkills = skills + '、' + missing.slice(0, 2).join('、');
      }
    }

    const projectBullets = projectExperience
      ? projectExperience.split('\n').filter(Boolean).map(line => {
          const match = line.match(/^(\d+[.、]\s*)(.+)/);
          return match ? match[2] : line;
        })
      : [];

    const resume = {
      name,
      phone,
      email,
      location: '北京市',
      github: '',
      summary,
      education: {
        degree: education,
        school,
        major,
        dates: '2017 - 2019',
        details: major ? `GPA: 3.8/4.0 | 专业：${major}` : '',
      },
      experience: experienceBullets.length > 0 ? [{
        title: currentPosition || jobTitle,
        company: currentCompany || company || '某科技有限公司',
        dates: workYears ? `最近${workYears}` : '2020 - 至今',
        location: '北京',
        bullets: experienceBullets,
      }] : [],
      projects: projectBullets.length > 0 ? [{
        name: '核心业务项目',
        bullets: projectBullets,
      }] : [],
      skills: enhancedSkills || '请补充专业技能',
      targetJob: jobTitle,
      targetCompany: company,
    };

    return NextResponse.json({
      success: true,
      resume,
      meta: {
        sourceFields: entries.length,
        targetJob: jobTitle,
        targetCompany: company,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Generate resume error:', error);
    return NextResponse.json({ error: '生成简历失败' }, { status: 500 });
  }
}
