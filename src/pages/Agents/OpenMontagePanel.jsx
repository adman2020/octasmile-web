/*
Copyright (C) 2026 Freetoken
*/
import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, TextArea, Card, Tag, Progress } from '@douyinfe/semi-ui';
import { API, showError, showSuccess } from '../../helpers';

const STAGE_MAP = {
  queued:     { label: '排队中',   color: 'grey',   icon: '⏳' },
  planning:   { label: '规划中',   color: 'blue',   icon: '📝' },
  scripting:  { label: '脚本编写', color: 'blue',   icon: '✍️' },
  generating: { label: '素材生成', color: 'violet', icon: '🎨' },
  rendering:  { label: '视频渲染', color: 'purple', icon: '🎞️' },
  reviewing:  { label: '审核中',   color: 'cyan',   icon: '🔍' },
  completed:  { label: '已完成',   color: 'green',  icon: '✅' },
  failed:     { label: '失败',     color: 'red',    icon: '❌' },
};

const OpenMontagePanel = ({ category }) => {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [progressInfo, setProgressInfo] = useState(null); // {stage, progress, message, project_name, project_path}
  const [result, setResult] = useState(null);
  const stopRef = useRef(false);

  useEffect(() => () => { stopRef.current = true; }, []);

  const handleSubmit = async () => {
    if (!prompt.trim()) {
      showError(t('请输入视频制作描述'));
      return;
    }

    setLoading(true);
    setResult(null);
    setProgressInfo({ stage: 'queued', progress: 0, message: t('正在提交任务...') });
    stopRef.current = false;

    try {
      const res = await API.post('/api/agent/' + category, {
        prompt: prompt.trim(),
        model_name: 'openmontage',
        params: JSON.stringify({ pipeline: 'auto' }),
      });

      if (res.data.success) {
        const task = res.data.data;
        pollTask(task.id);
      } else {
        showError(res.data.message || t('任务创建失败'));
        setLoading(false);
      }
    } catch (err) {
      showError(t('请求失败: ') + (err.message || t('未知错误')));
      setLoading(false);
    }
  };

  const pollTask = async (taskId) => {
    // 轮询 2 小时（每 3 秒一次 = 2400 次）
    const maxAttempts = 2400;
    for (let i = 0; i < maxAttempts; i++) {
      if (stopRef.current) return;
      await new Promise((r) => setTimeout(r, 3000));
      try {
        const res = await API.get('/api/agent/tasks/' + taskId);
        if (!res.data.success) continue;
        const task = res.data.data;

        // 解析 result_urls: 后端在 processing 期间也会写入 stage/progress/message
        let info = {};
        if (task.result_urls) {
          try { info = JSON.parse(task.result_urls); } catch (e) {}
        }

        setProgressInfo({
          stage: info.stage || task.status || 'queued',
          progress: info.progress != null ? info.progress : (task.progress || 0),
          message: info.message || '',
          project_name: info.project_name,
          project_path: info.project_path,
        });

        if (task.status === 'completed') {
          setResult(info);
          showSuccess(t('视频制作任务完成'));
          setLoading(false);
          return;
        } else if (task.status === 'failed') {
          showError(t('任务失败: ') + (task.error_message || info.message || t('未知错误')));
          setLoading(false);
          return;
        }
      } catch (e) {}
    }
    showError(t('任务超时（2 小时内未完成）'));
    setLoading(false);
  };

  const quickPrompts = [
    { label: t('产品宣传'), text: t('制作一个30秒的产品宣传视频，现代科技风格，带旁白和字幕') },
    { label: t('纪录片'),   text: t('制作一个60秒的纪录片蒙太奇，主题是城市的雨夜，带背景音乐') },
    { label: t('动画短片'), text: t('制作一个45秒的动画短片，皮克斯风格，关于一只机器猫找到朋友的故事') },
    { label: t('教育讲解'), text: t('制作一个90秒的教育讲解视频，主题是量子计算的基本原理') },
  ];

  const stageInfo = progressInfo ? (STAGE_MAP[progressInfo.stage] || { label: progressInfo.stage, color: 'grey', icon: '•' }) : null;

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <Card style={{ borderRadius: 16, marginBottom: 20 }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: 16, fontWeight: 600 }}>
          {t('🎬 视频制作描述')}
        </h4>
        <p style={{ margin: '0 0 16px 0', color: '#64748b', fontSize: 13 }}>
          {t('描述您想要的视频内容、风格和时长，OpenMontage 将自动选择最佳制作流水线')}
        </p>

        <TextArea
          value={prompt}
          onChange={setPrompt}
          placeholder={t('例：制作一个60秒的科幻短片预告片，关于AI觉醒，电影级画质，史诗配乐')}
          autosize={{ minRows: 3, maxRows: 8 }}
          style={{ marginBottom: 16 }}
          disabled={loading}
        />

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {quickPrompts.map((item) => (
            <Tag key={item.label} color='purple' style={{ cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1 }}
                 onClick={() => !loading && setPrompt(item.text)}>
              {item.label}
            </Tag>
          ))}
        </div>

        <Button
          theme='solid'
          type='primary'
          loading={loading}
          onClick={handleSubmit}
          style={{
            background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
            border: 'none',
            borderRadius: 10,
            fontWeight: 700,
          }}
        >
          {loading ? t('制作中...') : t('▶ 开始制作')}
        </Button>
      </Card>

      {loading && progressInfo && (
        <Card style={{ borderRadius: 16, marginBottom: 20, borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <span style={{ fontSize: 24 }}>{stageInfo?.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 15 }}>{t('当前阶段：')}</span>
                <Tag color={stageInfo?.color || 'grey'} size='large'>{t(stageInfo?.label || '')}</Tag>
                <span style={{ marginLeft: 'auto', color: '#8b5cf6', fontWeight: 700 }}>
                  {progressInfo.progress || 0}%
                </span>
              </div>
              {progressInfo.message && (
                <div style={{ marginTop: 6, color: '#475569', fontSize: 13 }}>
                  {progressInfo.message}
                </div>
              )}
            </div>
          </div>
          <Progress
            percent={progressInfo.progress || 0}
            stroke='linear-gradient(90deg, #ec4899, #8b5cf6)'
            showInfo={false}
            style={{ height: 8 }}
          />
          {progressInfo.project_path && (
            <div style={{ marginTop: 10, fontSize: 12, color: '#64748b', fontFamily: 'monospace' }}>
              📂 {progressInfo.project_path}
            </div>
          )}
          <div style={{ marginTop: 10, fontSize: 12, color: '#94a3b8' }}>
            {t('AI 编码助手（Claude Code / Cursor）会读取项目')}<code>brief.json</code>{t('并写入')}<code>status.json</code>{t('，')}
            {t('后端每 10 秒同步一次进度到此。')}
          </div>
        </Card>
      )}

      {result && (
        <Card style={{ borderRadius: 16, border: '1px solid rgba(16, 185, 129, 0.3)', marginBottom: 20 }}>
          <h4 style={{ margin: '0 0 12px 0', color: '#10b981' }}>{t('✅ 任务完成')}</h4>
          <div style={{ background: '#f8fafc', borderRadius: 8, padding: 12, fontSize: 14, lineHeight: 1.8 }}>
            <div><strong>{t('项目名称：')}</strong>{result.project_name || '-'}</div>
            <div><strong>{t('项目路径：')}</strong><code style={{ fontSize: 12 }}>{result.project_path || '-'}</code></div>
            {result.message && <div><strong>{t('状态：')}</strong>{result.message}</div>}
            {result.artifacts && (
              <div style={{ marginTop: 8 }}>
                <strong>{t('产物：')}</strong>
                <pre style={{ margin: '4px 0 0 0', fontSize: 12, background: '#fff', padding: 8, borderRadius: 4 }}>
{JSON.stringify(result.artifacts, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </Card>
      )}

      <Card style={{ borderRadius: 16 }}>
        <h4 style={{ margin: '0 0 12px 0', fontSize: 16, fontWeight: 600 }}>
          {t('📂 OpenMontage 能力')}
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {[
            { name: t('文字生成视频'), desc: t('AI图像 + 动画合成') },
            { name: t('纪录片蒙太奇'), desc: t('真实素材检索与剪辑') },
            { name: t('动画短片'),     desc: t('Pixar/Ghibli 风格') },
            { name: t('产品广告'),     desc: t('数据可视化 + 运动图形') },
            { name: t('教育讲解'),     desc: t('图表动画 + TTS旁白') },
            { name: t('角色动画'),     desc: t('SVG骨骼 + GSAP动画') },
          ].map((cap) => (
            <div key={cap.name} style={{ padding: 10, background: '#f8fafc', borderRadius: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{cap.name}</div>
              <div style={{ color: '#64748b', fontSize: 12 }}>{cap.desc}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default OpenMontagePanel;
