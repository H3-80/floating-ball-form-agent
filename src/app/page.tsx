'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, FileText, ScanSearch, Wand2, Database, CheckCircle2,
  XCircle, Sparkles, Shield, Zap, Eye,
  Upload, Download, RotateCcw, Trash2, Edit3, Plus, History, HelpCircle,
  Sun, Moon, Clock, AlertTriangle, ChevronDown, TrendingUp,
  Layers, Target, BarChart3, Monitor, Globe, Lock, Cpu,
  FileUp, Play, CircleDot, Timer, Search, ChevronRight, ArrowUp, ChevronUp,
  Info, ArrowLeftRight, ListChecks, CheckSquare, SkipForward, ChevronLeft, Copy, Check,
  Volume2, VolumeX, Keyboard, ChevronDown as ChevronDownIcon, Sparkle,
  Bell, LayoutTemplate, Github, Twitter, MessageCircle, Mail,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger, ContextMenuSeparator } from '@/components/ui/context-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useAgentStore, type ResumeFile } from '@/store/agent-store';
import { toast } from 'sonner';
import { FillHistoryPanel } from '@/components/agent/fill-history-panel';

const STATUS_CONFIG: Record<string, { icon: any; color: string; label: string; pulse: boolean }> = {
  idle: { icon: CircleDot, color: 'text-emerald-500', label: '就绪', pulse: false },
  parsing: { icon: FileUp, color: 'text-amber-500', label: '解析中', pulse: true },
  recognizing: { icon: ScanSearch, color: 'text-blue-500', label: '识别中', pulse: true },
  filling: { icon: Wand2, color: 'text-purple-500', label: '填表中', pulse: true },
  success: { icon: CheckCircle2, color: 'text-emerald-500', label: '完成', pulse: false },
  error: { icon: XCircle, color: 'text-red-500', label: '异常', pulse: false },
};

const FEATURES = [
  { icon: Monitor, title: '悬浮球轻量入口', desc: '全局置顶悬浮球，自由拖拽、即用即走，占用资源极低' },
  { icon: FileText, title: '拖拽建库', desc: '拖入简历文件自动解析，结构化提取个人核心信息' },
  { icon: Eye, title: '智能识页', desc: '一键扫描网页表单，精准识别所有字段类型与规则' },
  { icon: Brain, title: 'AI自动填表', desc: '语义匹配知识库，同义字段智能适配，全表单自动填入' },
  { icon: Database, title: '私有知识库', desc: '本地存储、手动编辑、版本切换，数据不上传云端' },
  { icon: Shield, title: '隐私安全保障', desc: '全程本地运行，加密存储，支持一键清空数据' },
];

const STEPS = [
  { num: '01', title: '拖拽建库', desc: '将简历文件拖入悬浮球' },
  { num: '02', title: '打开网页', desc: '进入招聘报名页面' },
  { num: '03', title: '一键识别', desc: '点击悬浮球扫描表单' },
  { num: '04', title: '智能填表', desc: 'AI自动匹配并填入' },
  { num: '05', title: '核对提交', desc: '检查后直接提交' },
];

const FAQS = [
  { q: '支持哪些简历格式？', a: '支持 PDF、DOC、DOCX、TXT 标准简历文档。系统会自动识别文件格式并提取结构化信息，无需手动录入。' },
  { q: '填表数据会上传到云端吗？', a: '不会。所有数据仅保存在本地，不经过任何云服务器。支持加密存储和一键清空数据，完全保障个人隐私安全。' },
  { q: '为什么有些字段无法自动填充？', a: '可能原因：1) 知识库中缺少对应内容，建议手动补充；2) 表单字段使用了特殊加密或动态脚本，需要手动填写。系统会高亮标记所有未填充的必填字段。' },
  { q: '悬浮球消失了怎么办？', a: '可以在系统托盘（任务栏右下角）中找到程序图标，右键点击即可重新唤起悬浮球。如仍无法解决，重启程序即可恢复。' },
  { q: '可以同时管理多份简历吗？', a: '支持。通过知识库管理面板，您可以导入多份简历文件。系统会自动合并和更新信息，也支持在不同简历版本之间切换。' },
  { q: '如何安装悬浮球AI填表Agent？', a: '目前提供 Chrome/Edge 浏览器扩展和独立桌面客户端两种安装方式。浏览器扩展可在 Chrome Web Store 一键安装；桌面客户端支持 Windows 10/11 和 macOS 10.15+ 系统。' },
  { q: '支持哪些招聘网站？', a: '理论上支持所有基于网页的招聘表单，包括但不限于：BOSS直聘、智联招聘、前程无忧、拉勾网、企业官网招聘页等。系统通过智能识别表单结构，无需针对特定网站适配。' },
  { q: '数据迁移到新电脑怎么做？', a: '使用知识库管理中的「导出备份」功能将数据导出为 JSON 文件，在新电脑安装后通过「导入恢复」功能加载即可。所有数据均以标准 JSON 格式存储，不依赖特定设备。' },
  { q: '如何自定义字段映射规则？', a: '在知识库管理面板中，您可以手动添加、编辑、删除任意字段。系统内置了智能语义匹配引擎，支持同义词识别（如“手机”与“联系电话”），也可通过自定义字段键名精确控制映射关系。' },
  { q: '填表出错会影响原表单数据吗？', a: '不会。AI填表Agent仅在空白表单字段中填入数据，不会修改已有内容。每次填表操作都可一键撤销，也可以手动编辑任何已填入的字段，确保数据准确性。' },
];

function AnimatedCounter({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0);
  const prevValue = useRef(0);
  useEffect(() => {
    if (value === prevValue.current) return;
    prevValue.current = value;
    const start = display;
    const duration = 600;
    const startTime = performance.now();
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (value - start) * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value]);
  return <span className={className}>{display}</span>;
}

function HeroParticles() {
  const particles = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: `${5 + Math.random() * 90}%`,
    y: `${10 + Math.random() * 80}%`,
    size: 3 + Math.random() * 5,
    duration: 4 + Math.random() * 6,
    delay: Math.random() * 3,
    opacity: 0.08 + Math.random() * 0.18,
    color: i % 3 === 0 ? 'bg-emerald-400' : i % 3 === 1 ? 'bg-teal-400' : 'bg-cyan-400',
  }));
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <div
          key={p.id}
          className={`absolute rounded-full ${p.color} animate-[float-particle_${p.duration}s_ease-in-out_infinite]`}
          style={{
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function Home() {
  const store = useAgentStore();
  const ballRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const actionRef = useRef<() => void>(() => {});
  const [showKnowledge, setShowKnowledge] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState({ category: '', fieldKey: '', fieldLabel: '', fieldValue: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const fillTimerRef = useRef<number[]>([]);
  const [currentResumeName, setCurrentResumeName] = useState('');
  const [knowledgeSearch, setKnowledgeSearch] = useState('');
  const [fillElapsed, setFillElapsed] = useState(0);
  const fillStartTimeRef = useRef<number | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [showDiffView, setShowDiffView] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [selectedEntries, setSelectedEntries] = useState<Set<string>>(new Set());
  const [copiedAll, setCopiedAll] = useState(false);
  const [tiltStyle, setTiltStyle] = useState<Record<string, React.CSSProperties>>({});
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [expandedResults, setExpandedResults] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<{ id: string; message: string; type: string; time: string }[]>([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [showResumeSelector, setShowResumeSelector] = useState(false);
  const [fillSpeed, setFillSpeed] = useState(150);
  const fillSpeedRef = useRef(150);
  const { theme, setTheme } = useTheme();

  // Notification helper (defined early for dependency ordering)
  const addNotification = useCallback((message: string, type: string) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setNotifications((prev) => {
      const next = [{ id: `${Date.now()}-${Math.random()}`, message, type, time }, ...prev].slice(0, 5);
      return next;
    });
  }, []);

  const fetchResumes = useCallback(async () => {
    try {
      const res = await fetch('/api/resumes');
      const data = await res.json();
      const { activeResumeId } = useAgentStore.getState();
      useAgentStore.getState().setResumes(data);
      if (data.length > 0 && !activeResumeId) {
        useAgentStore.getState().setActiveResumeId(data[0].id);
      }
    } catch {
      // silently fail
    }
  }, []);

  const loadKnowledgeForResume = useCallback(async (resumeId: string | null) => {
    const url = resumeId ? `/api/knowledge?resumeId=${resumeId}` : '/api/knowledge';
    const kbRes = await fetch(url);
    const kbData = await kbRes.json();
    useAgentStore.getState().setKnowledgeEntries(kbData);
  }, []);

  const handleSelectResume = useCallback(async (resumeId: string) => {
    store.setActiveResumeId(resumeId);
    await loadKnowledgeForResume(resumeId);
    const resume = store.resumes.find((r: ResumeFile) => r.id === resumeId);
    if (resume) {
      setCurrentResumeName(resume.fileName);
    }
  }, [store, loadKnowledgeForResume]);

  const handleDeleteResume = useCallback(async (resumeId: string) => {
    await fetch(`/api/resumes?id=${resumeId}`, { method: 'DELETE' });
    store.removeResume(resumeId);
    // Reload knowledge for current active resume or all
    if (store.activeResumeId === resumeId) {
      const remaining = store.resumes.filter((r: ResumeFile) => r.id !== resumeId);
      if (remaining.length > 0) {
        store.setActiveResumeId(remaining[0].id);
        setCurrentResumeName(remaining[0].fileName);
        await loadKnowledgeForResume(remaining[0].id);
      } else {
        store.setActiveResumeId(null);
        setCurrentResumeName('');
        await loadKnowledgeForResume(null);
      }
    }
    toast.success('简历已删除');
  }, [store, loadKnowledgeForResume]);

  useEffect(() => { fetchResumes(); }, [fetchResumes]);

  // Clear pending fill timers when status leaves 'filling'
  useEffect(() => {
    if (store.ballStatus !== 'filling') {
      fillTimerRef.current.forEach((id) => clearTimeout(id));
      fillTimerRef.current = [];
      store.setCurrentlyFillingFieldId(null);
    }
  }, [store.ballStatus, store.setCurrentlyFillingFieldId]);

  // Fill elapsed timer
  useEffect(() => {
    if (store.ballStatus === 'filling') {
      fillStartTimeRef.current = Date.now();
      setFillElapsed(0);
      const interval = setInterval(() => {
        setFillElapsed(Math.round((Date.now() - (fillStartTimeRef.current || Date.now())) / 100) / 10);
      }, 100);
      return () => clearInterval(interval);
    } else {
      setFillElapsed(0);
    }
  }, [store.ballStatus]);

  const handleParseResume = useCallback(async (fileOrName?: File | string) => {
    store.setBallStatus('parsing');
    store.setActivePanel('drop');
    store.setDraggingFile(false);
    const isFile = fileOrName instanceof File;
    const fileName = isFile ? fileOrName.name : (typeof fileOrName === 'string' ? fileOrName : 'demo_resume.pdf');
    store.addActivityLog(`开始解析简历${isFile ? ': ' + fileName : '...'}${isFile ? '' : '（演示模式）'}`, 'info');
    try {
      let res: Response;
      if (isFile) {
        // Real file upload via FormData
        const formData = new FormData();
        formData.append('file', fileOrName);
        res = await fetch('/api/parse-resume', {
          method: 'POST',
          body: formData,
        });
      } else {
        // Demo mode or filename-only (backward compat)
        res = await fetch('/api/parse-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName }),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        store.addActivityLog(`解析失败: ${data.error || res.statusText}`, 'error');
        toast.error(`解析失败: ${data.error || '未知错误'}`);
        store.setBallStatus('error');
        return;
      }
      if (data.success) {
        playTone(523, 0.15, 'sine');
        setTimeout(() => playTone(659, 0.15, 'sine'), 100);
        setTimeout(() => playTone(784, 0.2, 'sine'), 200);
        const modeLabel = data.mode === 'ai' ? 'AI智能' : data.mode === 'heuristic' ? '规则匹配' : '原文';
        store.addActivityLog(`${modeLabel}解析完成，提取 ${data.totalFields} 个字段 (${data.extractMethod || ''})`, 'success');
        // Log debug text to browser console for debugging
        if (data.debugText) {
          console.log('[简历解析调试] 提取的原始文本:\n', data.debugText);
          store.addActivityLog(`[调试] 提取文本长度: ${data.textLength || 0}字符`, 'info');
        }
        setCurrentResumeName(fileName);
        if (data.resumeId) {
          store.setActiveResumeId(data.resumeId);
        }
        await loadKnowledgeForResume(data.resumeId || null);
        await fetchResumes();
        store.setBallStatus('idle');
        addNotification(`${modeLabel}解析完成！提取 ${data.totalFields} 个字段`, 'success');
        toast.success(`${modeLabel}解析完成！成功提取 ${data.totalFields} 个字段`);
      }
    } catch {
      store.setBallStatus('error');
      addNotification('简历解析失败，请重试', 'error');
      toast.error('简历解析失败，请重试');
    }
  }, [store, addNotification]);

  const handleRecognize = useCallback(async () => {
    store.setBallStatus('recognizing');
    store.setActivePanel('recognizing');
    store.addActivityLog('正在识别表单结构...', 'info');
    try {
      const res = await fetch('/api/recognize');
      const data = await res.json();
      store.setRecognizedFields(data.fields);
      playTone(440, 0.1, 'triangle');
      setTimeout(() => playTone(554, 0.15, 'triangle'), 80);
      store.setBallStatus('idle');
      store.addActivityLog(`发现 ${data.totalFields} 个字段, ${data.requiredFields} 个必填`, 'success');
      addNotification(`识别完成！${data.totalFields} 个字段`, 'success');
      toast.success(`识别完成！发现 ${data.totalFields} 个字段，${data.requiredFields} 个必填`);
    } catch {
      store.setBallStatus('error');
      addNotification('表单识别失败，请重试', 'error');
      toast.error('表单识别失败，请重试');
    }
  }, [store, addNotification]);

  const handleAutoFill = useCallback(async () => {
    store.setBallStatus('filling');
    store.setActivePanel('filling');
    store.addActivityLog('开始智能填表...', 'info');
    try {
      const res = await fetch('/api/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: store.recognizedFields }),
      });
      const data = await res.json();
      if (!data.results) {
        store.setBallStatus('error');
        addNotification(data.error || '自动填表失败', 'error');
        toast.error(data.error || '自动填表失败');
        return;
      }
      const newFormValues: Record<string, string> = {};
      for (const result of data.results) {
        if (result.status === 'filled') {
          newFormValues[result.fieldId] = result.filledValue;
        }
      }
      // Staggered fill animation - one field at a time with tracking
      fillTimerRef.current.forEach((id) => clearTimeout(id));
      fillTimerRef.current = [];
      const entries = Object.entries(newFormValues);
      entries.forEach(([fieldId, value], index) => {
        const delay = index * fillSpeedRef.current;
        const highlightTimer = window.setTimeout(() => {
          store.setCurrentlyFillingFieldId(fieldId);
        }, delay);
        const fillTimer = window.setTimeout(() => {
          store.updateFormValue(fieldId, value);
          if (index === entries.length - 1) {
            store.setCurrentlyFillingFieldId(null);
            store.setFillResults(data.results, data.summary);
            const demoEl = document.getElementById('demo-section');
            if (demoEl) demoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            store.setBallStatus('success');
            playTone(523, 0.1, 'sine');
            setTimeout(() => playTone(659, 0.1, 'sine'), 100);
            setTimeout(() => playTone(784, 0.1, 'sine'), 200);
            setTimeout(() => playTone(1047, 0.3, 'sine'), 300);
            store.addActivityLog(`填表完成, 填充率 ${data.summary.fillRate}%`, 'success');
            addNotification(`填表完成！填充率 ${data.summary.fillRate}%`, 'success');
            if (data.summary.missing > 0) {
              store.addActivityLog(`有 ${data.summary.missing} 个字段待手动补充`, 'warning');
              addNotification(`有 ${data.summary.missing} 个字段待手动补充`, 'warning');
            }
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 2000);
            toast.success(`填表完成！填充率 ${data.summary.fillRate}%`);
          }
        }, delay + 80);
        fillTimerRef.current.push(highlightTimer, fillTimer);
      });
    } catch {
      store.setBallStatus('error');
      toast.error('自动填表失败，请重试');
    }
  }, [store, addNotification]);

  const handleBallClick = useCallback(() => {
    if (store.ballStatus === 'idle' && store.knowledgeEntries.length === 0) {
      handleParseResume();
    } else if (store.ballStatus === 'idle' && store.recognizedFields.length === 0 && store.knowledgeEntries.length > 0) {
      handleRecognize();
    } else if (store.ballStatus === 'idle' && store.recognizedFields.length > 0 && store.fillResults.length === 0) {
      handleAutoFill();
    } else if (store.ballStatus === 'success') {
      store.resetDemo();
      toast.info('Demo已重置，可重新体验完整流程');
    }
  }, [store, handleParseResume, handleRecognize, handleAutoFill]);

  useEffect(() => { actionRef.current = handleBallClick; }, [handleBallClick]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '?') {
        setShowShortcuts((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowShortcuts(false);
      } else if (e.key === ' ' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        actionRef.current();
      } else if ((e.key === 'r' || e.key === 'R') && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        store.resetDemo();
        toast.info('Demo已重置，可重新体验完整流程');
      } else if ((e.key === 'k' || e.key === 'K') && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        setShowKnowledge(true);
      } else if ((e.key === 'h' || e.key === 'H') && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        setShowHistory(true);
      } else if ((e.key === 'd' || e.key === 'D') && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        if (store.fillResults.length > 0) setShowDiffView((prev) => !prev);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [store.resetDemo]);

  const handleBallMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    isDragging.current = false;
    const bx = store.ballPosition.x;
    const by = store.ballPosition.y;
    dragOffset.current = {
      x: e.clientX - bx,
      y: e.clientY - by,
    };
    const handleMouseMove = (me: MouseEvent) => {
      isDragging.current = true;
      const ballSize = window.innerWidth < 640 ? 48 : 56;
      store.setBallPosition({
        x: Math.max(0, Math.min(me.clientX - dragOffset.current.x, window.innerWidth - ballSize)),
        y: Math.max(0, Math.min(me.clientY - dragOffset.current.y, window.innerHeight - ballSize)),
      });
    };
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      if (isDragging.current) return;
      actionRef.current();
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [store]);

  const handleBallTouchStart = useCallback((e: React.TouchEvent) => {
    isDragging.current = false;
    const touch = e.touches[0];
    const bx = store.ballPosition.x;
    const by = store.ballPosition.y;
    dragOffset.current = {
      x: touch.clientX - bx,
      y: touch.clientY - by,
    };
    const handleTouchMove = (me: TouchEvent) => {
      isDragging.current = true;
      const t = me.touches[0];
      const ballSize = window.innerWidth < 640 ? 48 : 56;
      store.setBallPosition({
        x: Math.max(0, Math.min(t.clientX - dragOffset.current.x, window.innerWidth - ballSize)),
        y: Math.max(0, Math.min(t.clientY - dragOffset.current.y, window.innerHeight - ballSize)),
      });
    };
    const handleTouchEnd = () => {
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      if (isDragging.current) return;
      actionRef.current();
    };
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);
  }, [store]);

  const handleDeleteEntry = useCallback(async (id: string) => {
    await fetch(`/api/knowledge?id=${id}`, { method: 'DELETE' });
    await loadKnowledgeForResume(store.activeResumeId);
    toast.success('字段已删除');
  }, [store, loadKnowledgeForResume]);

  const handleEditEntry = useCallback(async (id: string) => {
    await fetch('/api/knowledge', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, fieldValue: editValue }),
    });
    await loadKnowledgeForResume(store.activeResumeId);
    setEditingId(null);
    toast.success('字段已更新');
  }, [editValue, store, loadKnowledgeForResume]);

  const handleAddField = useCallback(async () => {
    if (!newField.fieldKey.trim() || !newField.fieldLabel.trim() || !newField.fieldValue.trim()) {
      toast.error('请填写完整的字段信息');
      return;
    }
    await fetch('/api/knowledge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newField, confidence: 1.0, source: 'manual', resumeId: store.activeResumeId }),
    });
    await loadKnowledgeForResume(store.activeResumeId);
    setNewField({ category: '', fieldKey: '', fieldLabel: '', fieldValue: '' });
    setShowAddField(false);
    toast.success('字段已添加');
  }, [newField, store, loadKnowledgeForResume]);

  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    store.setDragHover(false);
    store.setDraggingFile(false);
    if (store.ballStatus === 'idle') {
      const file = e.dataTransfer.files[0];
      if (file) {
        handleParseResume(file);
      }
    }
  }, [store, handleParseResume]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleParseResume(file);
    }
  }, [handleParseResume]);

  const handleExportKnowledge = useCallback(async () => {
    try {
      const url = store.activeResumeId ? `/api/knowledge?resumeId=${store.activeResumeId}` : '/api/knowledge';
      const res = await fetch(url);
      const entries = await res.json();
      const now = new Date();
      const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
      const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
      const url2 = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url2;
      a.download = `knowledge_backup_${ts}.json`;
      a.click();
      URL.revokeObjectURL(url2);
      toast.success(`已导出 ${entries.length} 条知识库记录`);
    } catch {
      toast.error('导出失败，请重试');
    }
  }, [store.activeResumeId]);

  const handleImportKnowledge = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const entries = JSON.parse(text);
      if (!Array.isArray(entries)) {
        toast.error('无效的JSON格式：期望数组');
        return;
      }
      let successCount = 0;
      for (const entry of entries) {
        const res = await fetch('/api/knowledge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...entry, resumeId: store.activeResumeId }),
        });
        if (res.ok) successCount++;
      }
      await loadKnowledgeForResume(store.activeResumeId);
      toast.success(`导入完成！成功导入 ${successCount}/${entries.length} 条记录`);
    } catch {
      toast.error('导入失败，请检查JSON文件格式');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  }, [store, loadKnowledgeForResume]);

  const handleSwitchResume = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    store.setBallStatus('parsing');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/parse-resume', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setCurrentResumeName(file.name);
        const rid = data.resumeId;
        if (rid) {
          store.setActiveResumeId(rid);
        }
        await loadKnowledgeForResume(rid || null);
        await fetchResumes();
        store.setBallStatus('idle');
        const modeLabel = data.mode === 'ai' ? 'AI智能' : data.mode === 'heuristic' ? '规则匹配' : '原文';
        toast.success(`简历切换成功！${modeLabel}解析 ${file.name}，提取 ${data.totalFields} 个字段`);
        if (data.debugText) {
          console.log('[简历解析调试] 提取的原始文本:\n', data.debugText);
        }
      }
    } catch {
      store.setBallStatus('error');
      toast.error('简历切换失败，请重试');
    }
  }, [store, loadKnowledgeForResume, fetchResumes]);

  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (store.ballStatus === 'idle') {
        store.setDraggingFile(true);
        store.setDragHover(true);
      }
    };
    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      if (e.relatedTarget === null) {
        store.setDraggingFile(false);
        store.setDragHover(false);
      }
    };
    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      store.setDragHover(false);
      store.setDraggingFile(false);
      if (store.ballStatus === 'idle' && e.dataTransfer.files[0]) {
        handleParseResume(e.dataTransfer.files[0]);
      }
    };
    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('dragleave', handleDragLeave);
    document.addEventListener('drop', handleDrop);
    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('dragleave', handleDragLeave);
      document.removeEventListener('drop', handleDrop);
    };
  }, [store.ballStatus, handleParseResume, store.setDraggingFile, store.setDragHover]);

  const tooltipHint = store.ballStatus === 'idle'
    ? store.knowledgeEntries.length === 0
      ? '点击开始解析简历'
      : store.recognizedFields.length === 0
        ? '点击识别网页表单'
        : store.fillResults.length === 0
          ? '点击开始智能填表'
          : '点击重置演示'
    : undefined;

  const statusCfg = STATUS_CONFIG[store.ballStatus] || STATUS_CONFIG.idle;
  const StatusIcon = statusCfg.icon;
  const groupedEntries = store.knowledgeEntries.reduce((acc, entry) => {
    if (!acc[entry.category]) acc[entry.category] = [];
    acc[entry.category].push(entry);
    return acc;
  }, {} as Record<string, typeof store.knowledgeEntries>);

  const filteredGroupedEntries = knowledgeSearch.trim()
    ? Object.fromEntries(
        Object.entries(groupedEntries)
          .map(([cat, entries]) => [
            cat,
            entries.filter((e) =>
              e.fieldLabel.toLowerCase().includes(knowledgeSearch.toLowerCase()) ||
              e.fieldValue.toLowerCase().includes(knowledgeSearch.toLowerCase())
            ),
          ])
          .filter(([, entries]) => entries.length > 0)
      )
    : groupedEntries;

  const progressStep = store.fillSummary
    ? 5
    : store.recognizedFields.length > 0
      ? 3
      : store.knowledgeEntries.length > 0
        ? 2
        : 1;

  const fieldHighlight = (fieldId: string) =>
    store.currentlyFillingFieldId === fieldId
      ? 'ring-2 ring-emerald-400 shadow-emerald-400/30 animate-pulse'
      : '';

  const getDiffClass = (fieldId: string) => {
    if (!showDiffView || store.fillResults.length === 0) return '';
    const result = store.fillResults.find((r: any) => r.fieldId === fieldId);
    if (!result) return '';
    if (result.status === 'filled') return 'ring-2 ring-emerald-400/40 shadow-emerald-400/10';
    if (result.status === 'missing' && result.required) return 'ring-2 ring-red-400/40 animate-[diff-pulse_2s_ease-in-out_infinite] bg-red-50/30 dark:bg-red-950/10';
    return 'opacity-50';
  };

  const formReadOnly = store.ballStatus === 'filling' || store.ballStatus === 'parsing' || store.ballStatus === 'recognizing';

  // Scroll detection for back-to-top and scroll progress
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setShowBackToTop(y > 400);
      const docHeight = document.body.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min((y / docHeight) * 100, 100) : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleSection = useCallback((key: string) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  // Onboarding
  const ONBOARDING_STEPS = [
    { title: '欢迎体验悬浮球AI填表Agent', desc: '这是一个AI驱动的智能填表助手演示。接下来将引导您了解核心功能。', target: null },
    { title: '交互式演示区', desc: '这里模拟了一个真实的招聘报名表单。您将看到AI如何自动识别并填写所有字段。', target: 'demo-section' },
    { title: '智能悬浮球', desc: '右下角的悬浮球是AI助手入口。点击它可按步骤完成：解析简历→识别表单→智能填表。也支持拖拽移动和右键菜单。', target: null },
    { title: '准备就绪', desc: '现在您可以点击「开始体验完整流程」按钮，或直接点击悬浮球开始。按 ? 键查看快捷键。', target: null },
  ];

  useEffect(() => {
    if (!sessionStorage.getItem('onboardingDone')) {
      setShowOnboarding(true);
    }
  }, []);

  const dismissOnboarding = useCallback(() => {
    sessionStorage.setItem('onboardingDone', '1');
    setShowOnboarding(false);
    setOnboardingStep(0);
  }, []);

  // Card tilt effect
  const handleCardTilt = useCallback((e: React.MouseEvent<HTMLDivElement>, idx: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTiltStyle((prev) => ({
      ...prev,
      [idx]: { transform: `perspective(1000px) rotateX(${-y * 6}deg) rotateY(${x * 6}deg)`, transition: 'transform 0.1s ease-out' },
    }));
  }, []);

  const resetCardTilt = useCallback((idx: string) => {
    setTiltStyle((prev) => ({
      ...prev,
      [idx]: { transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg)', transition: 'transform 0.3s ease-out' },
    }));
  }, []);

  // Copy all filled values
  const handleCopyAll = useCallback(async () => {
    const filled = Object.entries(store.formValues).filter(([, v]) => v);
    if (filled.length === 0) return;
    const text = filled.map(([k, v]) => `${k}: ${v}`).join('\n');
    await navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  }, [store.formValues]);

  // Batch delete knowledge entries
  const handleBatchDelete = useCallback(async () => {
    if (selectedEntries.size === 0) return;
    for (const id of selectedEntries) {
      await fetch(`/api/knowledge?id=${id}`, { method: 'DELETE' });
    }
    await loadKnowledgeForResume(store.activeResumeId);
    setSelectedEntries(new Set());
    setBatchMode(false);
    toast.success(`已删除 ${selectedEntries.size} 个字段`);
  }, [selectedEntries, store.activeResumeId, loadKnowledgeForResume]);

  const toggleEntrySelection = useCallback((id: string) => {
    setSelectedEntries((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Web Audio API sound effects
  const playTone = useCallback((freq: number, duration: number, type: OscillatorType = 'sine') => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch { /* audio not supported */ }
  }, [soundEnabled]);

  const toggleExpandedResult = useCallback((id: string) => {
    setExpandedResults((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Fill speed effect
  useEffect(() => {
    fillSpeedRef.current = fillSpeed;
  }, [fillSpeed]);

  // Quick Template Fill
  const handleTemplateFill = useCallback(() => {
    if (store.ballStatus !== 'idle') return;
    const templateValues: Record<string, string> = {
      f1: '张明远', f2: '男', f3: '1995-06-15', f4: '13812345678', f5: 'zhangmingyuan@email.com',
      f6: '110101199506150012', f7: '北京理工大学', f8: '硕士', f9: '计算机科学与技术',
      f10: '3-5年', f11: '某科技有限公司', f12: '高级前端工程师', f13: '25000-35000',
      f14: '2020.07-至今 某科技有限公司 高级前端工程师\n负责公司核心产品的前端架构设计与开发，主导技术选型和代码规范制定。',
      f15: '1. 企业级SaaS管理平台 - 技术负责人，微前端方案落地，日均50万PV。\n2. 移动端电商小程序 - 核心开发，上线首月用户突破10万。',
      f16: '精通 React、Vue、TypeScript，熟悉 Node.js、Webpack、Vite。',
      f17: '5年前端开发经验，具备扎实的技术功底和团队管理能力。',
    };
    const templateResults = [
      { fieldId: 'f1', fieldName: '姓名', fieldType: 'text', required: true, matched: true, matchedKey: 'name', filledValue: templateValues.f1, confidence: 0.98, status: 'filled' },
      { fieldId: 'f2', fieldName: '性别', fieldType: 'radio', required: true, matched: true, matchedKey: 'gender', filledValue: templateValues.f2, confidence: 0.99, status: 'filled' },
      { fieldId: 'f3', fieldName: '出生日期', fieldType: 'date', required: true, matched: true, matchedKey: 'birthDate', filledValue: templateValues.f3, confidence: 0.97, status: 'filled' },
      { fieldId: 'f4', fieldName: '手机号码', fieldType: 'tel', required: true, matched: true, matchedKey: 'phone', filledValue: templateValues.f4, confidence: 0.99, status: 'filled' },
      { fieldId: 'f5', fieldName: '电子邮箱', fieldType: 'email', required: true, matched: true, matchedKey: 'email', filledValue: templateValues.f5, confidence: 0.99, status: 'filled' },
      { fieldId: 'f6', fieldName: '身份证号', fieldType: 'text', required: true, matched: true, matchedKey: 'idCard', filledValue: templateValues.f6, confidence: 0.96, status: 'filled' },
      { fieldId: 'f7', fieldName: '毕业院校', fieldType: 'text', required: true, matched: true, matchedKey: 'school', filledValue: templateValues.f7, confidence: 0.97, status: 'filled' },
      { fieldId: 'f8', fieldName: '学历', fieldType: 'select', required: true, matched: true, matchedKey: 'education', filledValue: templateValues.f8, confidence: 0.99, status: 'filled' },
      { fieldId: 'f9', fieldName: '专业', fieldType: 'text', required: true, matched: true, matchedKey: 'major', filledValue: templateValues.f9, confidence: 0.98, status: 'filled' },
      { fieldId: 'f10', fieldName: '工作年限', fieldType: 'select', required: true, matched: true, matchedKey: 'workYears', filledValue: templateValues.f10, confidence: 0.95, status: 'filled' },
      { fieldId: 'f11', fieldName: '现任职公司', fieldType: 'text', required: false, matched: true, matchedKey: 'currentCompany', filledValue: templateValues.f11, confidence: 0.96, status: 'filled' },
      { fieldId: 'f12', fieldName: '现任职位', fieldType: 'text', required: false, matched: true, matchedKey: 'currentPosition', filledValue: templateValues.f12, confidence: 0.97, status: 'filled' },
      { fieldId: 'f13', fieldName: '期望薪资', fieldType: 'text', required: false, matched: true, matchedKey: 'expectedSalary', filledValue: templateValues.f13, confidence: 0.94, status: 'filled' },
      { fieldId: 'f14', fieldName: '工作经历', fieldType: 'textarea', required: true, matched: true, matchedKey: 'workExperience', filledValue: templateValues.f14, confidence: 0.93, status: 'filled' },
      { fieldId: 'f15', fieldName: '项目经验', fieldType: 'textarea', required: false, matched: true, matchedKey: 'projectExperience', filledValue: templateValues.f15, confidence: 0.92, status: 'filled' },
      { fieldId: 'f16', fieldName: '专业技能', fieldType: 'textarea', required: true, matched: true, matchedKey: 'skills', filledValue: templateValues.f16, confidence: 0.95, status: 'filled' },
      { fieldId: 'f17', fieldName: '自我评价', fieldType: 'textarea', required: false, matched: true, matchedKey: 'selfEvaluation', filledValue: templateValues.f17, confidence: 0.90, status: 'filled' },
      { fieldId: 'f18', fieldName: '紧急联系人', fieldType: 'text', required: false, matched: false, matchedKey: '', filledValue: '', confidence: 0, status: 'skipped' },
      { fieldId: 'f19', fieldName: '紧急联系电话', fieldType: 'tel', required: false, matched: false, matchedKey: '', filledValue: '', confidence: 0, status: 'skipped' },
      { fieldId: 'f20', fieldName: '到岗时间', fieldType: 'select', required: true, matched: true, matchedKey: 'availableDate', filledValue: '两周内', confidence: 0.88, status: 'filled' },
    ];
    const summary = { total: 20, filled: 18, missing: 0, skipped: 2, fillRate: 90 };
    store.setBallStatus('filling');
    store.setActivePanel('filling');
    store.addActivityLog('模板填表: 使用预设数据快速填充...', 'info');
    addNotification('开始模板填表...', 'info');
    const entries = Object.entries(templateValues);
    fillTimerRef.current.forEach((id) => clearTimeout(id));
    fillTimerRef.current = [];
    entries.forEach(([fieldId, value], index) => {
      const delay = index * fillSpeedRef.current;
      const highlightTimer = window.setTimeout(() => {
        store.setCurrentlyFillingFieldId(fieldId);
      }, delay);
      const fillTimer = window.setTimeout(() => {
        store.updateFormValue(fieldId, value);
        if (index === entries.length - 1) {
          store.setCurrentlyFillingFieldId(null);
          store.setFillResults(templateResults, summary);
          const demoEl = document.getElementById('demo-section');
          if (demoEl) demoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          store.setBallStatus('success');
          playTone(523, 0.1, 'sine');
          setTimeout(() => playTone(659, 0.1, 'sine'), 100);
          setTimeout(() => playTone(784, 0.1, 'sine'), 200);
          setTimeout(() => playTone(1047, 0.3, 'sine'), 300);
          store.addActivityLog(`模板填表完成, 填充率 ${summary.fillRate}%`, 'success');
          addNotification(`模板填表完成! 填充率 ${summary.fillRate}%`, 'success');
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 2000);
          toast.success(`模板填表完成！填充率 ${summary.fillRate}%`);
        }
      }, delay + 80);
      fillTimerRef.current.push(highlightTimer, fillTimer);
    });
  }, [store, playTone, addNotification]);

  // Character counter helper
  const getCharColor = useCallback((current: number, max: number) => {
    const ratio = current / max;
    if (ratio > 0.95) return 'text-red-500';
    if (ratio > 0.8) return 'text-amber-500';
    return 'text-emerald-500';
  }, []);

  return (
    <TooltipProvider>
      <div
        className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950"
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => { e.preventDefault(); store.setDragHover(false); }}
        onDrop={handleFileDrop}
      >
        {/* Header */}
        <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/80 border-b border-border/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-50 tracking-tight">悬浮球AI填表Agent</h1>
                <p className="text-xs text-slate-400 dark:text-slate-500 -mt-0.5">V1.7 · 交互式产品演示</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs border-emerald-200 text-emerald-700 bg-emerald-50 dark:border-emerald-800/60 dark:text-emerald-400 dark:bg-emerald-950/40">
                <Zap className="w-3 h-3 mr-1" />本地运行
              </Badge>
              <Badge variant="outline" className="text-xs border-border text-muted-foreground">
                <Shield className="w-3 h-3 mr-1" />隐私安全
              </Badge>
              <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => { setShowOnboarding(true); setOnboardingStep(0); }}>
                <Info className="w-4 h-4 text-slate-400" />
              </Button>
              <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => setSoundEnabled(!soundEnabled)}>
                {soundEnabled ? <Volume2 className="w-4 h-4 text-slate-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              </Button>
              <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative overflow-hidden py-16 sm:py-24">
          <HeroParticles />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.08),transparent)]" />
          <div className="absolute top-20 left-1/4 w-72 h-72 bg-emerald-200/30 dark:bg-emerald-900/20 rounded-full blur-3xl" />
          <div className="absolute top-40 right-1/4 w-96 h-96 bg-teal-200/20 dark:bg-teal-900/15 rounded-full blur-3xl" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 20 }}
              >
                <div className="relative inline-block mb-6">
                  <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgba(16,185,129,0.4),rgba(20,184,166,0.4),rgba(6,182,212,0.4),rgba(16,185,129,0.4))] animate-spin [animation-duration:3s]" style={{ margin: '-3px' }} />
                  <Badge className="relative px-4 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-0 text-sm font-medium shadow-lg shadow-emerald-500/25">
                    <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                    AI驱动的智能填表解决方案
                  </Badge>
                </div>
              </motion.div>
              <motion.h2
                className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
              >
                拖拽建库，一键识页
                <br />
                <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                  智能填表，极速求职
                </span>
              </motion.h2>
              <motion.p
                className="mt-6 text-lg sm:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.6 }}
              >
                专为求职填表场景打造的AI助手。以悬浮球为入口，自动识别网页表单，
                智能匹配个人知识库，实现全字段一键自动填入。
              </motion.p>
              <motion.div className="mt-8 flex items-center justify-center gap-8 sm:gap-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}>
                <div className="text-center">
                  <p className="text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400"><AnimatedCounter value={20} />+</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">表单字段类型</p>
                </div>
                <div className="h-8 w-px bg-gradient-to-b from-transparent via-emerald-300 dark:via-emerald-700 to-transparent" />
                <div className="text-center">
                  <p className="text-2xl sm:text-3xl font-bold text-teal-600 dark:text-teal-400"><AnimatedCounter value={95} />%</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">平均填充率</p>
                </div>
                <div className="h-8 w-px bg-gradient-to-b from-transparent via-emerald-300 dark:via-emerald-700 to-transparent" />
                <div className="text-center">
                  <p className="text-2xl sm:text-3xl font-bold text-cyan-600 dark:text-cyan-400"><AnimatedCounter value={200} />x</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">效率提升</p>
                </div>
              </motion.div>
              <motion.div
                className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.5 }}
              >
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  size="lg"
                  className="px-8 py-6 text-base bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg shadow-emerald-600/25 rounded-xl"
                  onClick={() => {
                    const el = document.getElementById('demo-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                    if (store.knowledgeEntries.length === 0) {
                      handleParseResume();
                    }
                  }}
                >
                  <Play className="w-4 h-4 mr-2" />
                  开始体验完整流程
                </Button>
                </motion.div>
                <Button
                  size="lg"
                  variant="outline"
                  className="px-8 py-6 text-base rounded-xl"
                  onClick={() => {
                    const el = document.getElementById('features-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <Layers className="w-4 h-4 mr-2" />
                  了解产品能力
                </Button>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Progress Steps Bar */}
        <section className="py-6 bg-background border-y border-border">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 overflow-x-auto">
            <div className="flex items-center justify-between relative min-w-[460px] sm:min-w-0">
              <div className="absolute top-4 left-0 right-0 h-0.5 bg-border" />
              <div
                className="absolute top-4 left-0 h-0.5 bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-700"
                style={{ width: `${((progressStep - 1) / (STEPS.length - 1)) * 100}%` }}
              />
              {STEPS.map((step, i) => {
                const isActive = i + 1 <= progressStep;
                const isCurrent = i + 1 === progressStep;
                return (
                  <div key={step.num} className="flex flex-col items-center relative z-10">
                    <motion.div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                        isActive
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/25'
                          : 'bg-background text-muted-foreground border-2 border-border'
                      } ${isCurrent ? 'ring-4 ring-emerald-500/20 scale-110 animate-[glow_2s_ease-in-out_infinite]' : ''}`}
                      animate={isCurrent ? { scale: [1, 1.15, 1] } : {}}
                      transition={isCurrent ? { repeat: Infinity, duration: 2 } : {}}
                    >
                      {isActive ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                    </motion.div>
                    <span className={`mt-2 text-xs font-medium hidden sm:block ${isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                      {step.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it Works */}
        <section className="py-8 bg-muted/30 border-b border-border">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="flex items-center justify-center gap-3 sm:gap-6">
              {[
                { icon: FileUp, label: '拖入简历', color: 'from-amber-500 to-orange-500', sublabel: 'PDF/DOC/DOCX/TXT' },
                { icon: ScanSearch, label: '扫描识别', color: 'from-blue-500 to-indigo-500', sublabel: '20+ 字段类型' },
                { icon: Wand2, label: '一键填入', color: 'from-emerald-500 to-teal-500', sublabel: '95% 平均填充率' },
              ].map((step, i) => (
                <React.Fragment key={step.label}>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.15 }}
                    className="flex items-center gap-2"
                  >
                    <motion.div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-lg`}
                      whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
                      transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                    >
                      <step.icon className="w-5 h-5 text-white" />
                    </motion.div>
                    <div className="hidden sm:block">
                      <span className="text-sm font-medium text-foreground block">{step.label}</span>
                      <span className="text-[10px] text-slate-400 block">{step.sublabel}</span>
                    </div>
                  </motion.div>
                  {i < 2 && (
                    <motion.div
                      animate={{ x: [0, 4, 0] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                    >
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    </motion.div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Demo Section */}
        <section id="demo-section" className="py-12 sm:py-16">
          <motion.div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }}>
            <div className="text-center mb-10">
              <h3 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-[gradient-shift_3s_ease_infinite]">交互式产品演示</h3>
              <p className="mt-2 text-slate-500 dark:text-slate-400">点击右下角悬浮球，体验完整AI填表流程</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Panel - Status & Actions */}
              <div className="lg:col-span-3 space-y-4">
                <div className="p-[1px] rounded-xl bg-gradient-to-br from-emerald-200/50 via-transparent to-teal-200/50 dark:from-emerald-800/20 dark:to-teal-800/20">
                <Card className="border-white/50 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-emerald-500" />
                      Agent 状态
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      <div className="relative">
                        {statusCfg.pulse && (
                          <span className="absolute inset-0 rounded-full bg-current opacity-20 animate-ping" />
                        )}
                        <StatusIcon className={`w-5 h-5 ${statusCfg.color}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">{statusCfg.label}</p>
                        <p className="text-xs text-slate-400">
                          {store.ballStatus === 'filling'
                            ? <span className="flex items-center gap-1 text-amber-600"><Timer className="w-3 h-3" />{fillElapsed.toFixed(1)}s</span>
                            : store.knowledgeEntries.length > 0
                              ? `知识库: ${store.knowledgeEntries.length} 字段`
                              : '等待操作...'}
                        </p>
                      </div>
                    </div>
                    {store.fillSummary && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">填充率</span>
                          <span className="font-semibold text-emerald-600">{store.fillSummary.fillRate}%</span>
                        </div>
                        <div className="relative overflow-hidden">
                          <Progress value={store.fillSummary.fillRate} className="h-2" />
                          {store.ballStatus === 'filling' && (
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[progress-shimmer_1.5s_ease-in-out_infinite] [background-size:200%_100%]" />
                          )}
                        </div>
                        <div className="flex justify-center my-1">
                          {store.fillSummary && (
                            <div
                              className="w-12 h-12 rounded-full relative"
                              style={{
                                background: `conic-gradient(rgb(16 185 129) 0% ${(store.fillSummary.filled / store.fillSummary.total) * 100}%, rgb(251 191 36) ${(store.fillSummary.filled / store.fillSummary.total) * 100}% ${((store.fillSummary.filled + store.fillSummary.missing) / store.fillSummary.total) * 100}%, rgb(148 163 184) ${((store.fillSummary.filled + store.fillSummary.missing) / store.fillSummary.total) * 100}% 100%)`,
                              }}
                            >
                              <div className="absolute inset-[6px] rounded-full bg-white dark:bg-slate-900/70 flex items-center justify-center">
                                <span className="text-[8px] font-bold text-emerald-600">{store.fillSummary.fillRate}%</span>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2 mt-2">
                          <div className="text-center p-2 rounded-md bg-emerald-50 dark:bg-emerald-950/30 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200">
                            <p className="text-lg font-bold text-emerald-600"><AnimatedCounter value={store.fillSummary.filled} /></p>
                            <p className="text-[10px] text-emerald-600/70">已填充</p>
                          </div>
                          <div className="text-center p-2 rounded-md bg-amber-50 dark:bg-amber-950/30 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200">
                            <p className="text-lg font-bold text-amber-600"><AnimatedCounter value={store.fillSummary.missing} /></p>
                            <p className="text-[10px] text-amber-600/70">待补充</p>
                          </div>
                          <div className="text-center p-2 rounded-md bg-muted hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200">
                            <p className="text-lg font-bold text-slate-500"><AnimatedCounter value={store.fillSummary.skipped} /></p>
                            <p className="text-[10px] text-slate-400">可跳过</p>
                          </div>
                        </div>
                      </div>
                    )}
                    {store.activityLog.length > 0 && (
                      <div className="mt-3">
                        <p className="text-[10px] font-medium text-slate-400 mb-1.5 flex items-center gap-1"><Clock className="w-3 h-3" />活动日志</p>
                        <ScrollArea className="h-32">
                          <div className="space-y-1.5">
                            {store.activityLog.map((log: any) => (
                              <div key={log.id} className="flex items-start gap-2 text-[11px]">
                                <div className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${log.type === 'success' ? 'bg-emerald-500' : log.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                                <span className="text-slate-400 shrink-0 font-mono">{log.time}</span>
                                <span className="text-slate-600 dark:text-slate-300">{log.message}</span>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                    )}
                    {/* Fill Speed Control */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-medium text-slate-400">填表速度</p>
                        <span className="text-[10px] text-slate-500 font-mono">{fillSpeed}ms</span>
                      </div>
                      <input
                        type="range"
                        min="50"
                        max="300"
                        step="50"
                        value={fillSpeed}
                        onChange={(e) => setFillSpeed(Number(e.target.value))}
                        className="w-full h-1.5 rounded-full appearance-none bg-muted accent-emerald-500 cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] text-slate-400">
                        <button onClick={() => setFillSpeed(300)} className={`px-1.5 py-0.5 rounded ${fillSpeed === 300 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : ''}`}>慢速</button>
                        <button onClick={() => setFillSpeed(150)} className={`px-1.5 py-0.5 rounded ${fillSpeed === 150 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : ''}`}>正常</button>
                        <button onClick={() => setFillSpeed(50)} className={`px-1.5 py-0.5 rounded ${fillSpeed === 50 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : ''}`}>快速</button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                </div>

                <div className="p-[1px] rounded-xl bg-gradient-to-br from-emerald-200/50 via-transparent to-teal-200/50 dark:from-emerald-800/20 dark:to-teal-800/20">
                <Card className="border-white/50 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-500" />
                      快捷操作
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-row lg:flex-col overflow-x-auto lg:overflow-visible flex-nowrap gap-2 pb-4 lg:pb-6">
                    <Button
                      variant="outline" size="sm" className="shrink-0 lg:w-full lg:justify-start text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      onClick={() => handleParseResume()}
                      disabled={store.ballStatus !== 'idle'}
                    >
                      <FileText className="w-3.5 h-3.5 mr-2" />
                      拖拽简历建库
                    </Button>
                    <Button
                      variant="outline" size="sm" className="shrink-0 lg:w-full lg:justify-start text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      onClick={handleRecognize}
                      disabled={store.ballStatus !== 'idle' || store.knowledgeEntries.length === 0}
                    >
                      <ScanSearch className="w-3.5 h-3.5 mr-2" />
                      识别网页表单
                    </Button>
                    <Button
                      variant="outline" size="sm" className="shrink-0 lg:w-full lg:justify-start text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      onClick={handleAutoFill}
                      disabled={store.ballStatus !== 'idle' || store.recognizedFields.length === 0}
                    >
                      <Wand2 className="w-3.5 h-3.5 mr-2" />
                      AI智能填表
                    </Button>
                    <Separator className="my-0 lg:my-2 w-px lg:w-auto h-auto lg:h-px bg-border shrink-0 hidden lg:block" />
                    <Button
                      variant="ghost" size="sm" className="shrink-0 lg:w-full lg:justify-start text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      onClick={() => setShowKnowledge(true)}
                    >
                      <Database className="w-3.5 h-3.5 mr-2" />
                      知识库管理
                      {store.knowledgeEntries.length > 0 && (
                        <Badge variant="secondary" className="ml-auto text-[10px] px-1.5">
                          {store.knowledgeEntries.length}
                        </Badge>
                      )}
                    </Button>
                    <Button
                      variant="ghost" size="sm" className="shrink-0 lg:w-full lg:justify-start text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      onClick={() => setShowHistory(true)}
                    >
                      <History className="w-3.5 h-3.5 mr-2" />
                      填表历史
                    </Button>
                    <Separator className="my-0 lg:my-2 w-px lg:w-auto h-auto lg:h-px bg-border shrink-0 hidden lg:block" />
                    <Button
                      variant="outline" size="sm" className="shrink-0 lg:w-full lg:justify-start text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800/50 dark:hover:bg-emerald-950/30"
                      onClick={handleTemplateFill}
                      disabled={store.ballStatus !== 'idle'}
                    >
                      <LayoutTemplate className="w-3.5 h-3.5 mr-2" />
                      模板填表
                    </Button>
                    <Button
                      variant="ghost" size="sm" className="shrink-0 lg:w-full lg:justify-start text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      onClick={() => { store.resetDemo(); toast.info('已重置Demo'); }}
                    >
                      <RotateCcw className="w-3.5 h-3.5 mr-2" />
                      重置演示
                    </Button>
                  </CardContent>
                </Card>
                </div>
              </div>

              {/* Center - Simulated Recruitment Form */}
              <div className="lg:col-span-6">
                <Card className={`border-border/80 shadow-sm overflow-hidden transition-all duration-500 ${store.ballStatus === 'filling' ? 'ring-2 ring-emerald-500/50 shadow-emerald-500/10' : ''}`}>
                  <div className="bg-gradient-to-r from-slate-700 to-slate-800 dark:from-slate-800 dark:to-slate-900 px-3 sm:px-6 py-3 sm:py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-400" />
                        <div className="w-3 h-3 rounded-full bg-amber-400" />
                        <div className="w-3 h-3 rounded-full bg-emerald-400" />
                      </div>
                      <div className="flex-1 mx-4">
                        <div className="bg-slate-600 rounded-md px-3 py-1 text-xs text-slate-300 text-center max-w-md mx-auto">
                          <Lock className="w-3 h-3 text-emerald-400 inline -mt-0.5" /> <span className="text-emerald-400">https://</span>careers.example.com/apply/frontend-engineer
                        </div>
                      </div>
                    </div>
                  </div>
                  <CardHeader className="bg-muted/50 border-b dark:bg-slate-800/80">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg">前端开发工程师 - 招聘报名表</CardTitle>
                        <div className="flex items-center gap-3 mt-1">
                          <CardDescription className="text-xs">
                            <Globe className="w-3 h-3 inline mr-1" />
                            某科技有限公司 · 北京市海淀区 · 全职
                          </CardDescription>
                          {store.resumes.length > 1 && (
                            <Popover open={showResumeSelector} onOpenChange={setShowResumeSelector}>
                              <PopoverTrigger asChild>
                                <button className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors shrink-0">
                                  <div className="w-5 h-5 rounded bg-muted flex items-center justify-center">
                                    <FileText className="w-3 h-3 text-slate-400" />
                                  </div>
                                  <span className="max-w-[100px] truncate">{currentResumeName || '选择简历'}</span>
                                  <ChevronDown className="w-3 h-3" />
                                </button>
                              </PopoverTrigger>
                              <PopoverContent className="w-56 p-1" align="start">
                                <div className="px-2 py-1.5 text-[10px] font-medium text-slate-400">切换简历</div>
                                {store.resumes.map((r: ResumeFile) => (
                                  <button
                                    key={r.id}
                                    className={`w-full text-left px-2 py-1.5 text-xs rounded-md hover:bg-muted transition-colors flex items-center gap-2 ${r.id === store.activeResumeId ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' : ''}`}
                                    onClick={() => { handleSelectResume(r.id); setShowResumeSelector(false); }}
                                  >
                                    <FileText className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">{r.fileName}</span>
                                  </button>
                                ))}
                              </PopoverContent>
                            </Popover>
                          )}
                        </div>
                      </div>
                      {store.fillResults.length > 0 && (
                        <Button
                          variant={showDiffView ? 'default' : 'outline'}
                          size="sm"
                          className={`text-xs h-7 ${showDiffView ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                          onClick={() => setShowDiffView(!showDiffView)}
                        >
                          <ArrowLeftRight className="w-3 h-3 mr-1" />
                          {showDiffView ? '关闭对比' : '变更对比'}
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  {store.ballStatus === 'success' && (
                    <div className="px-3 sm:px-4 md:px-6 pt-2">
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">✏️ 填表完成，点击任意字段可手动修改</p>
                    </div>
                  )}
                  <CardContent className="p-3 sm:p-4 md:p-6">
                    <ScrollArea className="max-h-[600px] pr-2">
                      <div className="space-y-6">
                        {/* Basic Info */}
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center justify-between cursor-pointer select-none" onClick={() => toggleSection('basic')}>
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 rounded-full bg-emerald-500 dark:opacity-70" />
                              基本信息
                            </div>
                            {collapsedSections['basic'] ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
                          </h4>
                          <AnimatePresence initial={false}>
                            {!collapsedSections['basic'] && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-1">
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">姓名 <span className="text-red-500">*</span></Label>
                              <div className="relative">
                                <Input placeholder="请输入您的真实姓名" value={store.formValues['f1'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f1', e.target.value)} className={`text-sm h-9 pr-8 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f1'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${store.fillResults.find((r: any) => r.fieldId === 'f1')?.status === 'missing' ? 'border-amber-400 bg-amber-50/30' : ''} ${fieldHighlight('f1')} ${getDiffClass('f1')}`} />
                                {store.formValues['f1'] && <CheckCircle2 className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />}
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">性别 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f2'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f2', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f2'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f2')} ${getDiffClass('f2')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">出生日期 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f3'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f3', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f3'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f3')} ${getDiffClass('f3')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">身份证号 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f6'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f6', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f6'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f6')} ${getDiffClass('f6')}`} />
                            </div>
                          </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        <Separator />
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center justify-between cursor-pointer select-none" onClick={() => toggleSection('contact')}>
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 rounded-full bg-blue-500 dark:opacity-70" />
                              联系方式
                            </div>
                            {collapsedSections['contact'] ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
                          </h4>
                          <AnimatePresence initial={false}>
                            {!collapsedSections['contact'] && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-1">
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">手机号码 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f4'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f4', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f4'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f4')} ${getDiffClass('f4')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">电子邮箱 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f5'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f5', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f5'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f5')} ${getDiffClass('f5')}`} />
                            </div>
                          </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        <Separator />
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center justify-between cursor-pointer select-none" onClick={() => toggleSection('education')}>
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 rounded-full bg-violet-500 dark:opacity-70" />
                              教育背景
                            </div>
                            {collapsedSections['education'] ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
                          </h4>
                          <AnimatePresence initial={false}>
                            {!collapsedSections['education'] && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-1">
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">毕业院校 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f7'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f7', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f7'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f7')} ${getDiffClass('f7')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">学历 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f8'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f8', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f8'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f8')} ${getDiffClass('f8')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">专业 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f9'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f9', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f9'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f9')} ${getDiffClass('f9')}`} />
                            </div>
                          </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        <Separator />
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center justify-between cursor-pointer select-none" onClick={() => toggleSection('work')}>
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 rounded-full bg-amber-500 dark:opacity-70" />
                              工作信息
                            </div>
                            {collapsedSections['work'] ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
                          </h4>
                          <AnimatePresence initial={false}>
                            {!collapsedSections['work'] && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-1">
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">工作年限 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f10'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f10', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f10'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f10')} ${getDiffClass('f10')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">到岗时间 <span className="text-red-500">*</span></Label>
                              <Input value={store.formValues['f20'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f20', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f20'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f20')} ${getDiffClass('f20')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">现任职公司</Label>
                              <Input value={store.formValues['f11'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f11', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f11'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f11')} ${getDiffClass('f11')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">现任职位</Label>
                              <Input value={store.formValues['f12'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f12', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f12'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f12')} ${getDiffClass('f12')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">期望薪资</Label>
                              <Input value={store.formValues['f13'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f13', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f13'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f13')} ${getDiffClass('f13')}`} />
                            </div>
                          </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        <Separator />
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center justify-between cursor-pointer select-none" onClick={() => toggleSection('description')}>
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 rounded-full bg-cyan-500 dark:opacity-70" />
                              详细描述
                            </div>
                            {collapsedSections['description'] ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
                          </h4>
                          <AnimatePresence initial={false}>
                            {!collapsedSections['description'] && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                          <div className="space-y-4 pb-1">
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">工作经历 <span className="text-red-500">*</span></Label>
                              <Textarea value={store.formValues['f14'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f14', e.target.value)} rows={3} className={`text-sm transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f14'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f14')} ${getDiffClass('f14')}`} />
                              <p className={`text-[10px] text-right ${getCharColor((store.formValues['f14'] || '').length, 500)}`}>{(store.formValues['f14'] || '').length}/500</p>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">项目经验</Label>
                              <Textarea value={store.formValues['f15'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f15', e.target.value)} rows={3} className={`text-sm transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f15'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f15')} ${getDiffClass('f15')}`} />
                              <p className={`text-[10px] text-right ${getCharColor((store.formValues['f15'] || '').length, 500)}`}>{(store.formValues['f15'] || '').length}/500</p>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">专业技能 <span className="text-red-500">*</span></Label>
                              <Textarea value={store.formValues['f16'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f16', e.target.value)} rows={2} className={`text-sm transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f16'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f16')} ${getDiffClass('f16')}`} />
                              <p className={`text-[10px] text-right ${getCharColor((store.formValues['f16'] || '').length, 300)}`}>{(store.formValues['f16'] || '').length}/300</p>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">自我评价</Label>
                              <Textarea value={store.formValues['f17'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f17', e.target.value)} rows={2} className={`text-sm transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f17'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f17')} ${getDiffClass('f17')}`} />
                              <p className={`text-[10px] text-right ${getCharColor((store.formValues['f17'] || '').length, 300)}`}>{(store.formValues['f17'] || '').length}/300</p>
                            </div>
                          </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        <Separator />
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center justify-between cursor-pointer select-none" onClick={() => toggleSection('emergency')}>
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 rounded-full bg-rose-400 dark:opacity-70" />
                              紧急联系人（选填）
                            </div>
                            {collapsedSections['emergency'] ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
                          </h4>
                          <AnimatePresence initial={false}>
                            {!collapsedSections['emergency'] && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-1">
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">紧急联系人</Label>
                              <Input value={store.formValues['f18'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f18', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f18'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f18')} ${getDiffClass('f18')}`} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600 dark:text-slate-400">紧急联系电话</Label>
                              <Input value={store.formValues['f19'] || ''} readOnly={formReadOnly} onChange={(e) => store.updateFormValue('f19', e.target.value)} className={`text-sm h-9 transition-all duration-200 focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-1 ${store.formValues['f19'] ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 border-l-2 border-l-emerald-500' : ''} ${fieldHighlight('f19')} ${getDiffClass('f19')}`} />
                            </div>
                          </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>

              {/* Right Panel - Recognition & Fill Results */}
              <div className="lg:col-span-3 space-y-4">
                <Card className="border-border/80 shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <ScanSearch className="w-4 h-4 text-blue-500" />
                      识别结果
                      {store.recognizedFields.length > 0 && (
                        <Badge variant="secondary" className="ml-auto text-[10px] px-1.5">
                          {store.recognizedFields.length} 个字段
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {store.recognizedFields.length === 0 ? (
                      <div className="text-center py-6">
                        <Eye className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                        <p className="text-xs text-slate-400">点击悬浮球识别表单</p>
                      </div>
                    ) : (
                      <ScrollArea className="max-h-52">
                        <div className="space-y-1.5">
                          {store.recognizedFields.map((field: any) => {
                            const fillResult = store.fillResults.find((r: any) => r.fieldId === field.id);
                            return (
                              <div
                                key={field.id}
                                className={`flex items-center justify-between text-xs px-2 py-1.5 rounded-md transition-colors ${
                                  fillResult?.status === 'filled'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : fillResult?.status === 'missing'
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                <span className="flex items-center gap-1.5">
                                  {field.required && <span className="w-1 h-1 rounded-full bg-red-400" />}
                                  {field.name}
                                </span>
                                <span className="text-[10px] opacity-60">{field.type}</span>
                              </div>
                            );
                          })}
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>

                {store.fillResults.length > 0 && (
                  <Card className="border-emerald-200/80 dark:border-emerald-800/50 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold text-foreground flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Target className="w-4 h-4 text-emerald-500" />
                          填表详情
                        </div>
                        <Button variant="outline" size="sm" className="h-6 text-[10px] px-2" onClick={handleCopyAll}>
                          {copiedAll ? <Check className="w-3 h-3 mr-1 text-emerald-500" /> : <Copy className="w-3 h-3 mr-1" />}
                          {copiedAll ? '已复制' : '复制全部'}
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {/* Mini status bar */}
                      <div className="flex gap-1 mb-3 h-2 rounded-full overflow-hidden bg-muted">
                        {store.fillSummary && (
                          <>
                            <div className="bg-emerald-500 rounded-l-full transition-all duration-500" style={{ width: `${(store.fillSummary.filled / store.fillSummary.total) * 100}%` }} />
                            <div className="bg-amber-400 transition-all duration-500" style={{ width: `${(store.fillSummary.missing / store.fillSummary.total) * 100}%` }} />
                            <div className="bg-slate-300 dark:bg-slate-600 rounded-r-full transition-all duration-500" style={{ width: `${(store.fillSummary.skipped / store.fillSummary.total) * 100}%` }} />
                          </>
                        )}
                      </div>
                      <ScrollArea className="max-h-64">
                        <div className="space-y-2">
                          {store.fillResults.map((result: any, i: number) => (
                            <motion.div
                              key={result.fieldId}
                              initial={{ opacity: 0, x: 10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.05 }}
                              className={`p-2 rounded-lg border text-xs ${
                                result.status === 'filled'
                                  ? 'border-emerald-200 bg-emerald-50/50'
                                  : result.status === 'missing'
                                    ? 'border-amber-200 bg-amber-50/50'
                                    : 'border-border bg-muted/50'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1 cursor-pointer" onClick={() => toggleExpandedResult(result.fieldId)}>
                                <span className="font-medium text-foreground">{result.fieldName}</span>
                                <div className="flex items-center gap-1.5">
                                  {result.status === 'filled' ? (
                                    <span className="text-[10px] text-emerald-600 font-medium">{Math.round(result.confidence * 100)}%</span>
                                  ) : result.status === 'missing' ? (
                                    <Badge className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-700 border-0">
                                      待补充
                                    </Badge>
                                  ) : (
                                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                      可跳过
                                    </Badge>
                                  )}
                                  <ChevronDownIcon className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${expandedResults.has(result.fieldId) ? 'rotate-180' : ''}`} />
                                </div>
                              </div>
                              {result.status === 'filled' && (
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="flex-1 h-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 overflow-hidden">
                                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500" style={{ width: `${result.confidence * 100}%` }} />
                                  </div>
                                </div>
                              )}
                              {result.status === 'filled' && (
                                <div className="flex items-center gap-1.5">
                                  <p className="text-slate-500 truncate">{result.filledValue}</p>
                                  {result.matched && result.matchedKey && (
                                    <Badge variant="outline" className="text-[9px] px-1 py-0 text-emerald-600 border-emerald-200 dark:border-emerald-800/50 dark:text-emerald-400 shrink-0">{result.matchedKey}</Badge>
                                  )}
                                </div>
                              )}
                              {result.status === 'missing' && (
                                <p className="text-amber-500">知识库中无对应内容</p>
                              )}
                              <AnimatePresence>
                                {expandedResults.has(result.fieldId) && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="mt-2 pt-2 border-t border-border/50 space-y-1 text-[10px] text-slate-400">
                                      <div className="flex justify-between"><span>字段ID</span><span className="font-mono text-slate-500">{result.fieldId}</span></div>
                                      <div className="flex justify-between"><span>字段类型</span><span>{result.fieldType}</span></div>
                                      <div className="flex justify-between"><span>必填</span><span>{result.required ? '是' : '否'}</span></div>
                                      {result.status === 'filled' && <div className="flex justify-between"><span>匹配键</span><span className="text-emerald-500">{result.matchedKey}</span></div>}
                                      {result.status === 'filled' && <div className="flex justify-between"><span>置信度</span><span>{(result.confidence * 100).toFixed(1)}%</span></div>}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}

                {store.fillSummary && (
                  <Card className="border-border/80 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-violet-500" />
                        性能数据
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">表单识别</span>
                          <span className="font-medium text-foreground">1.2s</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">字段匹配</span>
                          <span className="font-medium text-foreground">0.8s</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">自动填入</span>
                          <span className="font-medium text-foreground">0.5s</span>
                        </div>
                        <Separator />
                        <div className="flex justify-between font-medium">
                          <span className="text-foreground">总耗时</span>
                          <span className="text-emerald-600">2.5s</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          对比手动填写约需 8-15 分钟，效率提升 200 倍
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </motion.div>
        </section>

        {/* Features Section */}
        <section id="features-section" className="py-16 sm:py-20 bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800 bg-[radial-gradient(circle,_var(--color-border)_1px,_transparent_1px)] [background-size:24px_24px]">
          <motion.div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }}>
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 text-emerald-700 border-emerald-200 bg-emerald-50 dark:border-emerald-800/60 dark:text-emerald-400 dark:bg-emerald-950/40">
                <Layers className="w-3 h-3 mr-1" />
                核心能力
              </Badge>
              <h3 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-[gradient-shift_3s_ease_infinite]">五大核心能力，覆盖求职填表全流程</h3>
              <p className="mt-3 text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
                从简历解析到表单提交，AI全程智能辅助，让求职填表从繁琐变为简单
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feature, i) => {
                const Icon = feature.icon;
                return (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px 0px" }}
                    transition={{ delay: i * 0.12, duration: 0.5 }}
                  >
                    <div
                      className="h-full"
                      style={tiltStyle[`f-${i}`] || {}}
                      onMouseMove={(e) => handleCardTilt(e, `f-${i}`)}
                      onMouseLeave={() => resetCardTilt(`f-${i}`)}
                    >
                    <Card className="h-full border-border/80 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:shadow-lg hover:shadow-emerald-500/5 dark:hover:shadow-emerald-500/10 transition-all duration-300 group relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent [background-size:200%_100%] animate-[shimmer_2s_ease-in-out] pointer-events-none" />
                      <div className="absolute top-3 right-3 text-5xl font-black font-mono bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30 bg-clip-text text-transparent select-none leading-none">{String(i + 1).padStart(2, '0')}</div>
                      <CardContent className="pt-6 relative">
                        <motion.div
                          className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-50 dark:from-emerald-950/30 to-teal-50 dark:to-teal-950/30 flex items-center justify-center mb-4 group-hover:from-emerald-100 dark:group-hover:from-emerald-900/40 group-hover:to-emerald-800/30 transition-colors"
                          whileHover={{ scale: 1.05, rotate: [0, 5, -5, 0] }}
                          transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                        >
                          <Icon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                        </motion.div>
                        <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2">{feature.title}</h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{feature.desc}</p>
                      </CardContent>
                    </Card>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </section>

        {/* Tech Specs */}
        <section className="py-16 sm:py-20 bg-gradient-to-b from-background via-emerald-50/30 to-background dark:via-emerald-950/10">
          <motion.div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }}>
            <div className="text-center mb-12">
              <h3 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-[gradient-shift_3s_ease_infinite]">技术规格</h3>
              <p className="mt-3 text-slate-500 dark:text-slate-400">轻量高效，适配主流环境</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
              {[
                { icon: Monitor, label: '系统支持', value: 'Win10/11, macOS' },
                { icon: Globe, label: '浏览器', value: 'Chrome/Edge/Firefox' },
                { icon: Zap, label: '响应性能', value: '识别≤3s 填充≤8s' },
                { icon: Lock, label: '数据安全', value: '纯本地存储' },
              ].map((spec) => {
                const Icon = spec.icon;
                return (
                  <Card key={spec.label} className="border-border/80 text-center hover:border-emerald-200/50 dark:hover:border-emerald-800/50 hover:shadow-md hover:shadow-emerald-500/5 hover:-translate-y-0.5 transition-all duration-200">
                    <CardContent className="pt-5 pb-4 px-3">
                      <Icon className="w-5 h-5 text-emerald-500 dark:text-emerald-400 mx-auto mb-2" />
                      <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">{spec.label}</p>
                      <p className="text-sm font-semibold text-foreground">{spec.value}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </motion.div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 sm:py-20 bg-gradient-to-b from-slate-50 to-white dark:from-slate-800 dark:to-slate-900">
          <motion.div className="max-w-3xl mx-auto px-4 sm:px-6" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }}>
            <div className="text-center mb-10">
              <Badge variant="outline" className="mb-4 text-amber-700 border-amber-200 bg-amber-50 dark:border-amber-800/60 dark:text-amber-400 dark:bg-amber-950/40">
                <HelpCircle className="w-3 h-3 mr-1" />
                常见问题
              </Badge>
              <h3 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-[gradient-shift_3s_ease_infinite]">常见问题与解答</h3>
            </div>
            <Accordion type="single" collapsible className="w-full">
              {FAQS.map((faq, i) => (
                <div key={i} className="border-l-2 border-l-amber-400 dark:border-l-amber-600 rounded-r-lg">
                  <AccordionItem value={`faq-${i}`} className="border-border/80 hover:bg-slate-800/50 dark:hover:bg-slate-800/30 transition-colors border-l-0">
                    <AccordionTrigger className="text-sm font-medium text-foreground hover:no-underline">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                </div>
              ))}
            </Accordion>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="mt-auto border-t-0 bg-muted/30">
          <div className="h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  <Brain className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-semibold text-foreground">悬浮球AI填表Agent</span>
                <Badge variant="outline" className="text-[10px] text-slate-400 dark:text-slate-500">V1.8</Badge>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" className="w-8 h-8 text-slate-400 hover:text-emerald-500 transition-colors"><Github className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon" className="w-8 h-8 text-slate-400 hover:text-emerald-500 transition-colors"><Twitter className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon" className="w-8 h-8 text-slate-400 hover:text-emerald-500 transition-colors"><MessageCircle className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon" className="w-8 h-8 text-slate-400 hover:text-emerald-500 transition-colors"><Mail className="w-4 h-4" /></Button>
              </div>
              <p className="text-xs text-slate-400">
                专为求职填表场景优化 · 交互式演示 V1.8
              </p>
            </div>
          </div>
        </footer>

        {/* Floating Ball */}
        <Tooltip>
          <TooltipTrigger asChild>
        <ContextMenu>
          <ContextMenuTrigger>
            <motion.div
              ref={ballRef}
              className={`fixed z-50 cursor-pointer select-none ${store.dragHover ? 'scale-125' : ''}`}
              style={{ left: store.ballPosition.x, top: store.ballPosition.y }}
              onMouseDown={handleBallMouseDown}
              onTouchStart={handleBallTouchStart}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <div className="absolute -inset-3 rounded-full transition-all duration-500">
                <div className={`absolute inset-0 rounded-full blur-xl transition-all duration-500 ${
                  store.ballStatus === 'idle'
                    ? 'bg-emerald-500/20'
                    : store.ballStatus === 'success'
                      ? 'bg-emerald-400/30'
                      : store.ballStatus === 'error'
                        ? 'bg-red-400/30'
                        : 'bg-amber-400/30'
                }`} />
                {store.ballStatus === 'idle' && (
                  <div className="absolute inset-0 w-16 h-16 rounded-full bg-emerald-500/10 blur-xl animate-[idle-pulse_3s_ease-in-out_infinite] -m-1" />
                )}
              </div>
              <div className={`absolute -inset-2 rounded-full transition-all duration-300 ${
                statusCfg.pulse
                  ? 'bg-emerald-400/20 animate-ping'
                  : store.dragHover
                    ? 'bg-emerald-400/30 scale-125'
                    : 'bg-transparent'
              }`} />
              <div className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 ${
                store.ballStatus === 'idle'
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/30 animate-[idle-pulse_3s_ease-in-out_infinite]'
                  : store.ballStatus === 'success'
                    ? 'bg-gradient-to-br from-emerald-400 to-green-500 shadow-emerald-400/30'
                    : store.ballStatus === 'error'
                      ? 'bg-gradient-to-br from-red-400 to-rose-500 shadow-red-400/30'
                      : 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-amber-400/30'
              }`}>
                <StatusIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <AnimatePresence>
                {store.ballStatus !== 'idle' && (
                  <motion.div
                    initial={{ opacity: 0, y: 5, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 5, scale: 0.9 }}
                    className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full bg-slate-800 text-white text-xs font-medium shadow-lg"
                  >
                    {statusCfg.label}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </ContextMenuTrigger>
          <ContextMenuContent className="w-48">
            <ContextMenuItem onClick={() => handleParseResume()}>
              <Upload className="w-4 h-4 mr-2" />导入简历
            </ContextMenuItem>
            <ContextMenuItem onClick={handleRecognize} disabled={store.knowledgeEntries.length === 0}>
              <ScanSearch className="w-4 h-4 mr-2" />识别表单
            </ContextMenuItem>
            <ContextMenuItem onClick={handleAutoFill} disabled={store.recognizedFields.length === 0}>
              <Wand2 className="w-4 h-4 mr-2" />自动填表
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem onClick={() => setShowKnowledge(true)}>
              <Database className="w-4 h-4 mr-2" />知识库管理
            </ContextMenuItem>
            <ContextMenuItem onClick={() => { store.resetDemo(); toast.info('已重置'); }}>
              <RotateCcw className="w-4 h-4 mr-2" />重置
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
          </TooltipTrigger>
          {tooltipHint && (
            <TooltipContent side="left" className="text-xs">
              {tooltipHint}
            </TooltipContent>
          )}
        </Tooltip>

        {/* Drag Overlay */}
        <AnimatePresence>
          {store.isDraggingFile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] pointer-events-none flex items-center justify-center"
            >
              <div className="pointer-events-auto bg-slate-900/60 backdrop-blur-sm rounded-2xl p-12 text-center border-2 border-dashed border-emerald-400 animate-pulse">
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                >
                  <Upload className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                  <p className="text-lg font-medium text-white">拖拽简历文件到此处</p>
                  <p className="text-sm text-slate-300 mt-1">支持 PDF、DOC、DOCX、TXT 格式</p>
                  <div className="flex items-center justify-center gap-2 mt-4">
                    {['PDF', 'DOC', 'DOCX', 'TXT'].map((fmt) => (
                      <span key={fmt} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 text-emerald-300 text-xs font-medium">
                        <FileText className="w-3 h-3" />{fmt}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Knowledge Base Sheet */}
        <Sheet open={showKnowledge} onOpenChange={setShowKnowledge}>
          <SheetContent className="w-full sm:max-w-lg">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-500" />
                个人知识库管理
                {currentResumeName && (
                  <span className="text-xs font-normal text-slate-400 ml-1">· {currentResumeName}</span>
                )}
              </SheetTitle>
              <SheetDescription>
                查看、编辑和管理您的个人求职信息。数据仅本地存储，保障隐私安全。
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6">
              {Object.keys(groupedEntries).length === 0 ? (
                <div className="text-center py-16">
                  <Database className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-sm text-slate-400">知识库为空</p>
                  <p className="text-xs text-slate-300 mt-1">请先拖拽简历文件到悬浮球</p>
                  <Button
                    size="sm"
                    className="mt-4 bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => { setShowKnowledge(false); handleParseResume(); }}
                  >
                    <Upload className="w-3.5 h-3.5 mr-1.5" />
                    快速导入简历
                  </Button>
                </div>
              ) : (
                <>
                {/* Resume Selector Section */}
                <div className="mb-4 p-3 rounded-lg border border-border bg-muted/50">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                      <p className="text-xs text-slate-400">当前简历</p>
                      {store.resumes.length > 0 && (
                        <Badge variant="secondary" className="text-[10px] px-1.5">
                          {store.resumes.length} 份
                        </Badge>
                      )}
                    </div>
                  </div>
                  {store.resumes.length > 0 ? (
                    <div className="flex items-center gap-2">
                      <Select value={store.activeResumeId || ''} onValueChange={handleSelectResume}>
                        <SelectTrigger className="flex-1 text-xs h-8">
                          <SelectValue placeholder="选择简历" />
                        </SelectTrigger>
                        <SelectContent>
                          {store.resumes.map((resume: ResumeFile) => (
                            <SelectItem key={resume.id} value={resume.id}>
                              <span className="truncate max-w-[200px] block">{resume.fileName}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 text-xs h-8 px-2"
                        onClick={() => {
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = '.pdf,.doc,.docx,.txt';
                          input.onchange = (e) => handleSwitchResume(e as React.ChangeEvent<HTMLInputElement>);
                          input.click();
                        }}
                      >
                        <Upload className="w-3.5 h-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm" className="shrink-0 text-xs h-8 px-2 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>删除简历</AlertDialogTitle>
                            <AlertDialogDescription>
                              确定要删除「{currentResumeName}」及其所有关联的知识库字段吗？此操作不可撤销。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>取消</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-red-600 hover:bg-red-700"
                              onClick={() => store.activeResumeId && handleDeleteResume(store.activeResumeId)}
                            >
                              删除
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">暂无简历，请先导入</p>
                  )}
                </div>

                {/* Import/Export + Batch Buttons */}
                <div className="mb-4 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={handleExportKnowledge}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    导出备份
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => importInputRef.current?.click()}>
                    <Upload className="w-3.5 h-3.5 mr-1.5" />
                    导入恢复
                  </Button>
                  <Button
                    variant={batchMode ? 'default' : 'outline'}
                    size="sm"
                    className={`text-xs shrink-0 ${batchMode ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                    onClick={() => { setBatchMode(!batchMode); setSelectedEntries(new Set()); }}
                  >
                    <ListChecks className="w-3.5 h-3.5 mr-1" />
                    {batchMode ? '退出' : '批量'}
                  </Button>
                </div>

                <div className="mb-4">
                  <Button
                    variant="outline" size="sm"
                    className="w-full border-dashed border-emerald-300 text-emerald-600 hover:bg-emerald-50"
                    onClick={() => setShowAddField(!showAddField)}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    {showAddField ? '取消添加' : '添加自定义字段'}
                  </Button>
                  <AnimatePresence>
                    {showAddField && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3 p-4 rounded-lg border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">分类</Label>
                              <Input placeholder="如：自定义信息" value={newField.category} onChange={(e) => setNewField({ ...newField, category: e.target.value })} className="text-xs h-8" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">字段键名</Label>
                              <Input placeholder="如：customField" value={newField.fieldKey} onChange={(e) => setNewField({ ...newField, fieldKey: e.target.value })} className="text-xs h-8" />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">字段名称</Label>
                            <Input placeholder="如：期望工作城市" value={newField.fieldLabel} onChange={(e) => setNewField({ ...newField, fieldLabel: e.target.value })} className="text-xs h-8" />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">字段值</Label>
                            <Textarea placeholder="请输入字段内容" value={newField.fieldValue} onChange={(e) => setNewField({ ...newField, fieldValue: e.target.value })} rows={2} className="text-xs" />
                          </div>
                          <Button size="sm" className="w-full bg-emerald-600 hover:bg-emerald-700" onClick={handleAddField}>
                            <Plus className="w-3.5 h-3.5 mr-1.5" />添加字段
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="mb-3 relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="搜索字段名称或内容..."
                    value={knowledgeSearch}
                    onChange={(e) => setKnowledgeSearch(e.target.value)}
                    className="text-xs h-8 pl-8"
                  />
                  {knowledgeSearch && (
                    <button
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      onClick={() => setKnowledgeSearch('')}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <ScrollArea className="h-[calc(100vh-360px)] pr-3">
                  <div className="space-y-6">
                    {Object.entries(filteredGroupedEntries).map(([category, entries], groupIndex) => (
                      <motion.div key={category} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: groupIndex * 0.05 }}>
                        <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                          <div className="w-1.5 h-4 rounded-full bg-emerald-500" />
                          {category}
                          <Badge variant="secondary" className="text-[10px] px-1.5 ml-1">
                            {entries.length} 项
                          </Badge>
                        </h4>
                        <div className="space-y-2">
                          {(entries as any[]).map((entry: any) => (
                            <div key={entry.id} className={`group p-3 rounded-lg border transition-all duration-200 ${batchMode && selectedEntries.has(entry.id) ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-border hover:border-emerald-200/50 dark:hover:border-emerald-800/40 hover:shadow-sm hover:-translate-y-px'} ${batchMode ? 'cursor-pointer' : ''}`} onClick={() => batchMode && toggleEntrySelection(entry.id)}>
                              <div className="flex items-start justify-between mb-1">
                                {batchMode && (
                                  <CheckSquare className={`w-4 h-4 mr-2 shrink-0 transition-colors ${selectedEntries.has(entry.id) ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'}`} />
                                )}
                                <span className="text-xs font-medium text-slate-600">{entry.fieldLabel}</span>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                                  <button
                                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                                    onClick={() => { setEditingId(entry.id); setEditValue(entry.fieldValue); }}
                                  >
                                    <Edit3 className="w-3 h-3 text-slate-400" />
                                  </button>
                                  <button
                                    className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/30"
                                    onClick={() => handleDeleteEntry(entry.id)}
                                  >
                                    <Trash2 className="w-3 h-3 text-red-400" />
                                  </button>
                                </div>
                              </div>
                              {editingId === entry.id ? (
                                <div className="flex gap-2 mt-1">
                                  <Input value={editValue} onChange={(e) => setEditValue(e.target.value)} className="text-xs h-7" autoFocus />
                                  <Button size="sm" className="h-7 px-2 text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => handleEditEntry(entry.id)}>保存</Button>
                                  <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setEditingId(null)}>取消</Button>
                                </div>
                              ) : (
                                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">{entry.fieldValue}</p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-emerald-600 border-emerald-200">
                                  置信度 {Math.round(entry.confidence * 100)}%
                                </Badge>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-slate-400">
                                  {entry.source === 'resume' ? '简历解析' : '手动录入'}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    ))}
                    {knowledgeSearch.trim() && Object.keys(filteredGroupedEntries).length === 0 && (
                      <div className="text-center py-8">
                        <Search className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                        <p className="text-xs text-slate-400">未找到匹配「{knowledgeSearch}」的字段</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
                {/* Batch Action Floating Bar */}
                <AnimatePresence>
                  {batchMode && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                      className="absolute bottom-0 left-0 right-0 p-3 bg-background/95 backdrop-blur-sm border-t border-border flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => {
                          const allIds = Object.values(filteredGroupedEntries).flat().map((e: any) => e.id);
                          setSelectedEntries((prev) => prev.size === allIds.length ? new Set() : new Set(allIds));
                        }}>
                          {selectedEntries.size === Object.values(filteredGroupedEntries).flat().length ? '取消全选' : '全选'}
                        </Button>
                        <span className="text-xs text-slate-500">已选 {selectedEntries.size} 项</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="destructive" size="sm" className="text-xs h-7" disabled={selectedEntries.size === 0} onClick={handleBatchDelete}>
                          <Trash2 className="w-3 h-3 mr-1" />
                          删除所选
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Fill History Sheet */}
        <Sheet open={showHistory} onOpenChange={setShowHistory}>
          <SheetContent className="w-full sm:max-w-md">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <History className="w-5 h-5 text-violet-500" />
                填表历史记录
              </SheetTitle>
              <SheetDescription>
                查看所有自动填表的历史记录和统计数据。
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6">
              <FillHistoryPanel />
            </div>
          </SheetContent>
        </Sheet>

        <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt" className="hidden" onChange={handleFileInputChange} />
        <input ref={importInputRef} type="file" accept=".json" className="hidden" onChange={handleImportKnowledge} />

        {/* Scroll Progress Indicator */}
        <div
          className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-transparent transition-opacity duration-300"
          style={{ opacity: scrollProgress > 0 ? 1 : 0 }}
        >
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-150"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {/* Bottom Status Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-20 h-7 bg-background/80 backdrop-blur-sm border-t border-border/60 border-l-2 border-l-emerald-500/50 flex items-center justify-between px-4 text-[10px]">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <div className={`w-1.5 h-1.5 rounded-full ${store.ballStatus === 'idle' || store.ballStatus === 'success' ? 'bg-emerald-500' : store.ballStatus === 'error' ? 'bg-red-500' : 'bg-amber-500 animate-pulse'}`} />
            <span className="font-medium">Agent {store.ballStatus === 'idle' || store.ballStatus === 'success' ? '就绪' : store.ballStatus === 'error' ? '异常' : '运行中'}</span>
          </div>
          <div className="text-muted-foreground hidden sm:block">
            知识库: {store.knowledgeEntries.length} 字段 · {store.fillSummary ? `填充率 ${store.fillSummary.fillRate}%` : '已填充 0 次'}
          </div>
          <Badge variant="outline" className="text-[9px] px-1.5 py-0 text-slate-400 dark:text-slate-500 h-4">V1.8</Badge>
        </div>

        {/* Back to Top Button */}
        <AnimatePresence>
        {showBackToTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-11 right-4 z-30 w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg flex items-center justify-center hover:from-emerald-600 hover:to-teal-700 transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
        </AnimatePresence>

        {/* Notification Bell + Keyboard Shortcuts Hint */}
        <div className="fixed bottom-9 left-4 z-20 flex items-center gap-2">
          <Popover open={showNotifPanel} onOpenChange={setShowNotifPanel}>
            <PopoverTrigger asChild>
              <button className="relative w-7 h-7 rounded-md bg-background/80 border border-border/60 backdrop-blur-sm flex items-center justify-center hover:bg-muted transition-colors">
                <Bell className="w-3.5 h-3.5 text-slate-400" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[8px] font-bold flex items-center justify-center">{notifications.length}</span>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-0" align="start">
              <div className="px-3 py-2 border-b border-border/60 text-xs font-semibold text-foreground">通知记录</div>
              <div className="max-h-48 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-slate-400">暂无通知</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="px-3 py-2 border-b border-border/30 last:border-0">
                      <div className="flex items-start gap-2">
                        <div className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${n.type === 'success' ? 'bg-emerald-500' : n.type === 'error' ? 'bg-red-500' : 'bg-blue-500'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-foreground leading-relaxed">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 font-mono">{n.time}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>
          {!showShortcuts && (
            <div className="text-[10px] text-slate-300 dark:text-slate-600 select-none">按 ? 查看快捷键</div>
          )}
        </div>
        <AnimatePresence>
        {showShortcuts && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-9 left-4 z-30"
          >
            <Card className="w-64 border-border/80 shadow-xl bg-background/95 backdrop-blur-sm">
              <CardContent className="p-4 space-y-2">
                <p className="text-xs font-semibold text-foreground mb-2">键盘快捷键</p>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">开始/下一步</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono border border-border">Space</kbd>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">重置演示</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono border border-border">R</kbd>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">快捷键帮助</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono border border-border">?</kbd>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">关闭面板</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono border border-border">Esc</kbd>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">打开知识库</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono border border-border">K</kbd>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">填表历史</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono border border-border">H</kbd>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">变更对比</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono border border-border">D</kbd>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
        </AnimatePresence>

        {/* Success Confetti - Enhanced */}
        <AnimatePresence>
        {showConfetti && (
          <div className="fixed inset-0 pointer-events-none z-[55]">
            {Array.from({ length: 20 }).map((_, i) => {
              const angle = (i / 20) * Math.PI * 2;
              const distance = 50 + Math.random() * 60;
              const colors = ['bg-emerald-400', 'bg-teal-400', 'bg-cyan-400', 'bg-amber-400', 'bg-violet-400'];
              const shapes = i % 3 === 0 ? 'rounded-full' : i % 3 === 1 ? 'rounded-sm' : 'rounded-none';
              return (
                <motion.div
                  key={i}
                  initial={{
                    x: store.ballPosition.x + 24,
                    y: store.ballPosition.y + 24,
                    scale: 1,
                    opacity: 1,
                    rotate: 0,
                  }}
                  animate={{
                    x: store.ballPosition.x + 24 + Math.cos(angle) * distance,
                    y: store.ballPosition.y + 24 + Math.sin(angle) * distance - 30,
                    scale: 0,
                    opacity: 0,
                    rotate: Math.random() * 360,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8 + Math.random() * 0.6, ease: 'easeOut' }}
                  className={`absolute w-${i % 2 === 0 ? '2' : '3'} h-${i % 2 === 0 ? '2' : '1.5'} ${shapes} ${colors[i % colors.length]}`}
                />
              );
            })}
          </div>
        )}
        </AnimatePresence>

        {/* Onboarding Tour Overlay */}
        <AnimatePresence>
        {showOnboarding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center"
          >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={dismissOnboarding} />
            {/* Card */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="relative z-10 w-[90vw] max-w-md"
            >
              <Card className="shadow-2xl border-border/80 bg-background/95 backdrop-blur-xl">
                <CardContent className="p-6">
                  {/* Step indicator */}
                  <div className="flex items-center gap-2 mb-4">
                    {ONBOARDING_STEPS.map((_, i) => (
                      <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= onboardingStep ? 'bg-emerald-500' : 'bg-muted'}`} />
                    ))}
                  </div>
                  <h4 className="text-base font-bold text-foreground mb-2">{ONBOARDING_STEPS[onboardingStep].title}</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">{ONBOARDING_STEPS[onboardingStep].desc}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {onboardingStep > 0 && (
                        <Button variant="ghost" size="sm" className="text-xs" onClick={() => setOnboardingStep((s) => s - 1)}>
                          <ChevronLeft className="w-3 h-3 mr-1" />上一步
                        </Button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" className="text-xs text-slate-400" onClick={dismissOnboarding}>
                        <SkipForward className="w-3 h-3 mr-1" />跳过
                      </Button>
                      {onboardingStep < ONBOARDING_STEPS.length - 1 ? (
                        <Button size="sm" className="text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => setOnboardingStep((s) => s + 1)}>
                          下一步
                        </Button>
                      ) : (
                        <Button size="sm" className="text-xs bg-emerald-600 hover:bg-emerald-700" onClick={dismissOnboarding}>
                          开始体验
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
}
