'use client';

import React, { useState, useCallback } from 'react';
import {
  Briefcase, Building2, ListChecks, Sparkles,
  Download, Loader2, Target, X,
  RotateCcw, AlertCircle, CheckCircle2, FileDown, Pencil,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

interface ResumeData {
  name: string;
  phone: string;
  email: string;
  location: string;
  github: string;
  summary: string;
  education: {
    degree: string;
    school: string;
    major: string;
    dates: string;
    details: string;
  };
  experience: Array<{
    title: string;
    company: string;
    dates: string;
    location: string;
    bullets: string[];
  }>;
  projects: Array<{
    name: string;
    bullets: string[];
  }>;
  skills: string;
  targetJob: string;
  targetCompany: string;
}

interface ResumeGeneratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasKnowledge: boolean;
  knowledgeCount: number;
}

type Step = 'input' | 'preview' | 'downloading';

export function ResumeGeneratorDialog({
  open,
  onOpenChange,
  hasKnowledge,
  knowledgeCount,
}: ResumeGeneratorDialogProps) {
  const [step, setStep] = useState<Step>('input');
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);
  const [error, setError] = useState('');

  // Form state
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [requirements, setRequirements] = useState('');
  const [description, setDescription] = useState('');

  // Editable fields for preview
  const [editSummary, setEditSummary] = useState('');
  const [editingField, setEditingField] = useState<string | null>(null);

  const resetForm = useCallback(() => {
    setStep('input');
    setResumeData(null);
    setError('');
    setGenerating(false);
    setDownloading(false);
    setEditSummary('');
  }, []);

  const handleClose = useCallback(() => {
    onOpenChange(false);
    // Don't reset on close so user can come back
  }, [onOpenChange]);

  const handleGenerate = useCallback(async () => {
    if (!jobTitle.trim()) {
      setError('请输入目标岗位名称');
      return;
    }
    if (!hasKnowledge) {
      setError('知识库为空，请先解析简历');
      return;
    }

    setGenerating(true);
    setError('');

    try {
      const res = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobTitle, company, jobRequirements: requirements, jobDescription: description }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || '生成失败，请重试');
        setGenerating(false);
        return;
      }

      setResumeData(data.resume);
      setEditSummary(data.resume.summary);
      setStep('preview');
      toast.success('针对性简历生成成功！');
    } catch {
      setError('网络错误，请重试');
    } finally {
      setGenerating(false);
    }
  }, [jobTitle, company, requirements, description, hasKnowledge]);

  const handleDownloadPDF = useCallback(async () => {
    if (!resumeData) return;
    setDownloading(true);

    try {
      const updatedResume = { ...resumeData, summary: editSummary };
      const res = await fetch('/api/generate-resume-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: updatedResume }),
      });

      if (!res.ok) {
        toast.error('PDF生成失败');
        setDownloading(false);
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resume_${resumeData.name}_${resumeData.targetJob || 'targeted'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('PDF简历已下载');
    } catch {
      toast.error('下载失败，请重试');
    } finally {
      setDownloading(false);
    }
  }, [resumeData, editSummary]);

  const handleBack = useCallback(() => {
    setStep('input');
  }, []);

  // Preset job templates
  const jobPresets = [
    { title: '前端开发工程师', company: '某科技有限公司', req: 'React, TypeScript, Vue, 性能优化' },
    { title: '后端开发工程师', company: '某互联网公司', req: 'Java, Spring Boot, MySQL, Redis, 微服务' },
    { title: 'AI算法工程师', company: '某AI公司', req: 'Python, PyTorch, 深度学习, NLP, 大模型' },
    { title: '产品经理', company: '某科技公司', req: '需求分析, 数据驱动, 用户研究, Axure' },
    { title: '全栈开发工程师', company: '某创业公司', req: 'React, Node.js, PostgreSQL, Docker' },
  ];

  const applyPreset = useCallback((preset: typeof jobPresets[0]) => {
    setJobTitle(preset.title);
    setCompany(preset.company);
    setRequirements(preset.req);
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={handleClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Dialog */}
          <motion.div
            className="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-violet-200/50 dark:border-violet-800/30 overflow-hidden flex flex-col"
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
                  <FileDown className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">针对性简历生成</h2>
                  <p className="text-xs text-muted-foreground">
                    {step === 'input' ? '输入目标岗位，AI生成匹配简历' : `预览 - ${resumeData?.targetJob || ''}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Step indicator */}
                <div className="hidden sm:flex items-center gap-1.5 mr-2">
                  <div className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center transition-all ${
                    step === 'input' ? 'bg-violet-500 text-white' : 'bg-emerald-500 text-white'
                  }`}>
                    {step === 'preview' ? <CheckCircle2 className="w-3.5 h-3.5" /> : '1'}
                  </div>
                  <div className={`w-8 h-0.5 ${step === 'preview' ? 'bg-emerald-500' : 'bg-border'}`} />
                  <div className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center ${
                    step === 'preview' ? 'bg-violet-500 text-white' : 'bg-muted text-muted-foreground'
                  }`}>2</div>
                </div>
                <Button variant="ghost" size="icon" className="w-8 h-8" onClick={handleClose}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden">
              <AnimatePresence mode="wait">
                {step === 'input' && (
                  <motion.div
                    key="input"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="h-full"
                  >
                    <ScrollArea className="h-full max-h-[calc(90vh-140px)]">
                      <div className="p-6 space-y-5">
                        {/* Knowledge status */}
                        <div className={`flex items-center gap-2.5 p-3 rounded-lg ${
                          hasKnowledge
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50'
                            : 'bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50'
                        }`}>
                          {hasKnowledge ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span className="text-xs text-emerald-700 dark:text-emerald-400">
                                知识库已就绪，共 <b>{knowledgeCount}</b> 个字段可用于简历生成
                              </span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                              <span className="text-xs text-amber-700 dark:text-amber-400">
                                知识库为空，请先通过悬浮球解析简历以建立知识库
                              </span>
                            </>
                          )}
                        </div>

                        {/* Quick Presets */}
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground mb-2 block">
                            <Sparkles className="w-3 h-3 inline mr-1" />快捷岗位模板
                          </Label>
                          <div className="flex flex-wrap gap-2">
                            {jobPresets.map((preset) => (
                              <button
                                key={preset.title}
                                onClick={() => applyPreset(preset)}
                                className="px-3 py-1.5 text-xs rounded-lg border border-border bg-background hover:bg-violet-50 hover:border-violet-200 dark:hover:bg-violet-950/30 dark:hover:border-violet-800/50 transition-all duration-200 hover:shadow-sm"
                              >
                                {preset.title}
                              </button>
                            ))}
                          </div>
                        </div>

                        <Separator />

                        {/* Job Title */}
                        <div className="space-y-2">
                          <Label htmlFor="jobTitle" className="text-sm font-medium">
                            <Target className="w-3.5 h-3.5 inline mr-1.5 text-violet-500" />
                            目标岗位名称 <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="jobTitle"
                            placeholder="例如：高级前端开发工程师"
                            value={jobTitle}
                            onChange={(e) => setJobTitle(e.target.value)}
                            className="h-10"
                          />
                        </div>

                        {/* Company */}
                        <div className="space-y-2">
                          <Label htmlFor="company" className="text-sm font-medium">
                            <Building2 className="w-3.5 h-3.5 inline mr-1.5 text-violet-500" />
                            目标公司
                          </Label>
                          <Input
                            id="company"
                            placeholder="例如：字节跳动（可选）"
                            value={company}
                            onChange={(e) => setCompany(e.target.value)}
                            className="h-10"
                          />
                        </div>

                        {/* Requirements */}
                        <div className="space-y-2">
                          <Label htmlFor="requirements" className="text-sm font-medium">
                            <ListChecks className="w-3.5 h-3.5 inline mr-1.5 text-violet-500" />
                            岗位要求/技术栈
                          </Label>
                          <Textarea
                            id="requirements"
                            placeholder="输入岗位要求的技术栈或能力要求，用顿号/逗号分隔&#10;例如：React、TypeScript、Node.js、微前端、性能优化"
                            value={requirements}
                            onChange={(e) => setRequirements(e.target.value)}
                            rows={3}
                            className="resize-none"
                          />
                          <p className="text-[11px] text-muted-foreground">
                            AI将根据这些要求优化简历内容，突出相关技能和经验
                          </p>
                        </div>

                        {/* Job Description */}
                        <div className="space-y-2">
                          <Label htmlFor="jobDesc" className="text-sm font-medium">
                            <Briefcase className="w-3.5 h-3.5 inline mr-1.5 text-violet-500" />
                            岗位描述（可选）
                          </Label>
                          <Textarea
                            id="jobDesc"
                            placeholder="粘贴完整的岗位描述（JD），AI将更精准地匹配内容..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={4}
                            className="resize-none"
                          />
                        </div>

                        {/* Error */}
                        <AnimatePresence>
                          {error && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50"
                            >
                              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                              <span className="text-xs text-red-600 dark:text-red-400">{error}</span>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Generate Button */}
                        <Button
                          className="w-full h-11 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white shadow-lg shadow-violet-500/20 rounded-xl"
                          onClick={handleGenerate}
                          disabled={generating || !jobTitle.trim() || !hasKnowledge}
                        >
                          {generating ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              AI正在生成针对性简历...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 mr-2" />
                              生成针对性简历
                            </>
                          )}
                        </Button>
                      </div>
                    </ScrollArea>
                  </motion.div>
                )}

                {step === 'preview' && resumeData && (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="h-full"
                  >
                    <ScrollArea className="h-full max-h-[calc(90vh-140px)]">
                      <div className="p-6 space-y-5">
                        {/* Target badge */}
                        <div className="flex items-center justify-between">
                          <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border-0 px-3 py-1">
                            <Target className="w-3 h-3 mr-1.5" />
                            面向: {resumeData.targetJob}
                            {resumeData.targetCompany && ` @ ${resumeData.targetCompany}`}
                          </Badge>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={handleBack}>
                              <RotateCcw className="w-3 h-3 mr-1" />重新生成
                            </Button>
                          </div>
                        </div>

                        {/* Resume Preview Card */}
                        <div className="border border-border/80 rounded-xl overflow-hidden shadow-sm">
                          {/* Paper-like header */}
                          <div className="bg-white dark:bg-slate-800/50 px-6 pt-6 pb-4">
                            <h3 className="text-2xl font-bold text-center text-foreground">{resumeData.name}</h3>
                            <p className="text-center text-xs text-muted-foreground mt-2">
                              {[resumeData.phone, resumeData.email, resumeData.location].filter(Boolean).join('  |  ')}
                            </p>
                            <div className="mt-3 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
                          </div>

                          <div className="px-6 pb-6 space-y-4">
                            {/* Summary */}
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Professional Summary</h4>
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 opacity-60 hover:opacity-100 transition-opacity" onClick={() => setEditingField(editingField === 'summary' ? null : 'summary')}>
                                  <Pencil className="w-3 h-3 text-slate-400" />
                                </Button>
                              </div>
                              <div className={`rounded-lg transition-all duration-200 ${editingField === 'summary' ? 'ring-1 ring-violet-300 dark:ring-violet-700 bg-white/50 dark:bg-slate-800/50 p-2' : 'bg-transparent'}`}>
                                <Textarea
                                  value={editSummary}
                                  onChange={(e) => setEditSummary(e.target.value)}
                                  onFocus={() => setEditingField('summary')}
                                  onBlur={() => setEditingField(null)}
                                  className="text-xs leading-relaxed min-h-[60px] resize-none bg-transparent border-0 p-0 shadow-none focus-visible:ring-0"
                                  rows={3}
                                />
                              </div>
                            </div>

                            {/* Experience */}
                            {resumeData.experience.length > 0 && (
                              <div>
                                <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2 pb-1 border-b border-emerald-200/50 dark:border-emerald-800/30">
                                  Work Experience
                                </h4>
                                <div className="space-y-3">
                                  {resumeData.experience.map((exp, i) => (
                                    <div key={i}>
                                      <p className="text-sm font-semibold text-foreground">{exp.title}</p>
                                      <p className="text-[11px] text-muted-foreground">
                                        {exp.company}  |  {exp.dates}  |  {exp.location}
                                      </p>
                                      <ul className="mt-1.5 space-y-1">
                                        {exp.bullets.map((b, j) => (
                                          <li key={j} className="text-xs text-slate-600 dark:text-slate-300 flex gap-2">
                                            <span className="text-emerald-500 mt-0.5 shrink-0">•</span>
                                            <span>{b}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Projects */}
                            {resumeData.projects.length > 0 && (
                              <div>
                                <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2 pb-1 border-b border-emerald-200/50 dark:border-emerald-800/30">
                                  Project Experience
                                </h4>
                                <div className="space-y-2">
                                  {resumeData.projects.map((proj, i) => (
                                    <div key={i}>
                                      <p className="text-sm font-medium text-foreground">{proj.name}</p>
                                      <ul className="mt-1 space-y-1">
                                        {proj.bullets.map((b, j) => (
                                          <li key={j} className="text-xs text-slate-600 dark:text-slate-300 flex gap-2">
                                            <span className="text-emerald-500 mt-0.5 shrink-0">•</span>
                                            <span>{b}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Education */}
                            {resumeData.education?.school && (
                              <div>
                                <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2 pb-1 border-b border-emerald-200/50 dark:border-emerald-800/30">
                                  Education
                                </h4>
                                <p className="text-sm font-semibold text-foreground">{resumeData.education.degree}</p>
                                <p className="text-[11px] text-muted-foreground">
                                  {resumeData.education.school}  |  {resumeData.education.dates}
                                </p>
                                {resumeData.education.details && (
                                  <p className="text-xs text-slate-500 mt-1">{resumeData.education.details}</p>
                                )}
                              </div>
                            )}

                            {/* Skills */}
                            <div>
                              <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2 pb-1 border-b border-emerald-200/50 dark:border-emerald-800/30">
                                Skills
                              </h4>
                              <div className="flex flex-wrap gap-1.5">
                                {resumeData.skills
                                  .replace(/[、，,]/g, ',')
                                  .split(',')
                                  .filter(Boolean)
                                  .map((s, i) => (
                                    <Badge
                                      key={i}
                                      variant="secondary"
                                      className="text-[11px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-0 px-2 py-0.5"
                                    >
                                      {s.trim()}
                                    </Badge>
                                  ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-3">
                          <Button
                            variant="outline"
                            className="flex-1 h-11 rounded-xl"
                            onClick={handleBack}
                          >
                            <RotateCcw className="w-4 h-4 mr-2" />修改岗位信息
                          </Button>
                          <Button
                            className="flex-[2] h-11 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/20 rounded-xl"
                            onClick={handleDownloadPDF}
                            disabled={downloading}
                          >
                            {downloading ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                正在生成PDF...
                              </>
                            ) : (
                              <>
                                <Download className="w-4 h-4 mr-2" />
                                下载PDF简历
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </ScrollArea>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
