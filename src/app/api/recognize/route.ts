import { NextResponse } from 'next/server';

const DEMO_FIELDS = [
  { id: 'f1', name: '姓名', type: 'text', required: true, format: null, htmlType: 'input', placeholder: '请输入您的真实姓名' },
  { id: 'f2', name: '性别', type: 'radio', required: true, format: null, htmlType: 'radio', options: ['男', '女'] },
  { id: 'f3', name: '出生日期', type: 'date', required: true, format: 'YYYY-MM-DD', htmlType: 'input' },
  { id: 'f4', name: '手机号码', type: 'tel', required: true, format: 'mobile', htmlType: 'input', placeholder: '请输入11位手机号' },
  { id: 'f5', name: '电子邮箱', type: 'email', required: true, format: 'email', htmlType: 'input', placeholder: '请输入邮箱地址' },
  { id: 'f6', name: '身份证号', type: 'text', required: true, format: 'idcard', htmlType: 'input', placeholder: '请输入18位身份证号' },
  { id: 'f7', name: '毕业院校', type: 'text', required: true, format: null, htmlType: 'input', placeholder: '请输入最高学历毕业院校' },
  { id: 'f8', name: '学历', type: 'select', required: true, format: null, htmlType: 'select', options: ['博士', '硕士', '本科', '大专', '高中及以下'] },
  { id: 'f9', name: '专业', type: 'text', required: true, format: null, htmlType: 'input', placeholder: '请输入所学专业' },
  { id: 'f10', name: '工作年限', type: 'select', required: true, format: null, htmlType: 'select', options: ['应届生', '1-3年', '3-5年', '5-10年', '10年以上'] },
  { id: 'f11', name: '现任职公司', type: 'text', required: false, format: null, htmlType: 'input', placeholder: '请输入当前所在公司' },
  { id: 'f12', name: '现任职位', type: 'text', required: false, format: null, htmlType: 'input', placeholder: '请输入当前职位' },
  { id: 'f13', name: '期望薪资', type: 'text', required: false, format: null, htmlType: 'input', placeholder: '请输入期望月薪(元)' },
  { id: 'f14', name: '工作经历', type: 'textarea', required: true, format: null, htmlType: 'textarea', placeholder: '请详细描述您的工作经历' },
  { id: 'f15', name: '项目经验', type: 'textarea', required: false, format: null, htmlType: 'textarea', placeholder: '请描述主要项目经验' },
  { id: 'f16', name: '专业技能', type: 'textarea', required: true, format: null, htmlType: 'textarea', placeholder: '请列举您的专业技能' },
  { id: 'f17', name: '自我评价', type: 'textarea', required: false, format: null, htmlType: 'textarea', placeholder: '请简要自我评价' },
  { id: 'f18', name: '紧急联系人', type: 'text', required: false, format: null, htmlType: 'input', placeholder: '请输入紧急联系人姓名' },
  { id: 'f19', name: '紧急联系电话', type: 'tel', required: false, format: 'mobile', htmlType: 'input', placeholder: '请输入紧急联系人电话' },
  { id: 'f20', name: '到岗时间', type: 'select', required: true, format: null, htmlType: 'select', options: ['随时到岗', '一周内', '两周内', '一个月内', '待定'] },
];

export async function GET() {
  const recognizeResult = {
    url: 'https://careers.example.com/apply/frontend-engineer',
    title: '前端开发工程师 - 某科技有限公司',
    scanTime: new Date().toISOString(),
    totalFields: DEMO_FIELDS.length,
    requiredFields: DEMO_FIELDS.filter(f => f.required).length,
    optionalFields: DEMO_FIELDS.filter(f => !f.required).length,
    fields: DEMO_FIELDS,
  };

  await new Promise(resolve => setTimeout(resolve, 1200));

  return NextResponse.json(recognizeResult);
}
