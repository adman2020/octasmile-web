/*
Copyright (C) 2026 Freetoken
*/
import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, TextArea, Select, Card, Tag, RadioGroup, Radio, Slider } from '@douyinfe/semi-ui';
import { IconDownload } from '@douyinfe/semi-icons';
import { API, showError, showSuccess } from '../../helpers';

const videoModels = [
  { value: 'deepseek-r1', label: 'deepseek-r1' },
  { value: 'deepseek-r1-0528', label: 'deepseek-r1-0528' },
  { value: 'deepseek-r1-distill-llama-8B', label: 'deepseek-r1-distill-llama-8B' },
  { value: 'deepseek-r1-distill-llama-70b', label: 'deepseek-r1-distill-llama-70b' },
  { value: 'deepseek-r1-distill-qwen-14b', label: 'deepseek-r1-distill-qwen-14b' },
  { value: 'deepseek-r1-distill-qwen-32b', label: 'deepseek-r1-distill-qwen-32b' },
  { value: 'deepseek-v3', label: 'deepseek-v3' },
  { value: 'deepseek-v3.1', label: 'deepseek-v3.1' },
  { value: 'deepseek-v3-0324', label: 'deepseek-v3-0324' },
  { value: 'deepseek-v2-lite-chat', label: 'deepseek-v2-lite-chat' },
  { value: 'deepseek-v3.2-exp', label: 'deepseek-v3.2-exp' },
  { value: 'qwq-32b', label: 'qwq-32b' },
  { value: 'qwen3-32b', label: 'qwen3-32b' },
  { value: 'qwen3-235b-a22b', label: 'qwen3-235b-a22b' },
  { value: 'qwen2.5-72b-instruct-64k', label: 'qwen2.5-72b-instruct-64k' },
  { value: 'qwen2.5-72b-instruct', label: 'qwen2.5-72b-instruct' },
  { value: 'qwen2.5-32b-instruct', label: 'qwen2.5-32b-instruct' },
  { value: 'qwen2.5-14b-instruct', label: 'qwen2.5-14b-instruct' },
  { value: 'qwen2.5-14b-instruct-1m', label: 'qwen2.5-14b-instruct-1m' },
  { value: 'qwen2.5-7b-instruct', label: 'qwen2.5-7b-instruct' },
  { value: 'minimax-m2.5', label: 'minimax-m2.5' },
  { value: 'deepseek-v4-flash', label: 'deepseek-v4-flash' },
  { value: 'Qwen2.5-VL-7B-Instruct', label: 'Qwen2.5-VL-7B-Instruct' },
  { value: 'Qwen2.5-VL-32B-Instruct', label: 'Qwen2.5-VL-32B-Instruct' },
  { value: 'Qwen2.5-VL-72B-Instruct', label: 'Qwen2.5-VL-72B-Instruct' },
  { value: 'bge-m3', label: 'bge-m3' },
  { value: 'bge-base-zh-v1.5', label: 'bge-base-zh-v1.5' },
  { value: 'bge-reranker-v2-m3', label: 'bge-reranker-v2-m3' },
  { value: 'Sensevoice', label: 'Sensevoice' },
  { value: 'CosyVoice', label: 'CosyVoice' },
];

const durations = [
  { value: '5', label: '5 秒' },
  { value: '10', label: '10 秒' },
];

const fpsOptions = [
  { value: '24', label: '24 fps' },
  { value: '30', label: '30 fps' },
];

const resolutions = [
  { value: '720p', label: '720p (1280×720)' },
  { value: '1080p', label: '1080p (1920×1080)' },
];

const motionModes = [
  { value: 'auto', label: '自动' },
  { value: 'smooth', label: '平滑' },
  { value: 'dynamic', label: '动感' },
];

const TextToVideoPanel = ({ category }) => {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [model, setModel] = useState('deepseek-v3');
  const [duration, setDuration] = useState('5');
  const [fps, setFps] = useState('24');
  const [resolution, setResolution] = useState('720p');
  const [motionMode, setMotionMode] = useState('auto');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [tasks, setTasks] = useState([]);

  const handleSubmit = useCallback(async () => {
    if (!prompt.trim()) {
      showError(t('请输入视频描述'));
      return;
    }
    setLoading(true);
    try {
      const res = await API.post('/api/agent/' + category, {
        prompt: prompt.trim(),
        model_name: model,
        input_url: referenceUrl,
        params: JSON.stringify({
          duration,
          fps,
          resolution,
          motion_mode: motionMode,
          negative_prompt: negativePrompt,
        }),
      });
      const { success, data, message } = res.data;
      if (success) {
        showSuccess(t('任务已创建'));
        setTasks(prev => [data, ...prev]);
        pollTask(data.id);
      } else {
        showError(message || t('任务创建失败'));
      }
    } catch (err) {
      showError(t('请求失败') + '：' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  }, [prompt, negativePrompt, model, duration, fps, resolution, motionMode, referenceUrl, category, t]);

  const pollTask = async (taskId) => {
    let attempts = 0;
    const maxAttempts = 200;
    const interval = setInterval(async () => {
      attempts++;
      try {
        const res = await API.get(`/api/agent/tasks/${taskId}`);
        const { success, data } = res.data;
        if (success && (data.status === 'completed' || data.status === 'failed')) {
          clearInterval(interval);
          setTasks(prev => prev.map(t => (t.id === taskId ? data : t)));
          if (data.status === 'completed' && data.result_urls) {
            try {
              const urls = JSON.parse(data.result_urls);
              setResults(prev => [...urls, ...prev]);
            } catch (e) { /* ignore */ }
          }
          if (data.status === 'failed') {
            showError(data.error_message || t('任务失败'));
          }
        }
      } catch (e) { /* ignore */ }
      if (attempts >= maxAttempts) clearInterval(interval);
    }, 5000);
  };

  const statusLabel = (status) => {
    const map = { pending: t('排队中'), processing: t('生成中'), completed: t('已完成'), failed: t('失败') };
    return map[status] || status;
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 24, height: 'calc(100vh - 160px)' }}>
      {/* Left: Controls */}
      <div style={{ overflowY: 'auto', paddingRight: 4 }}>
        <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(139,92,246,0.2)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Prompt */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('视频描述')}</label>
              <TextArea
                value={prompt}
                onChange={setPrompt}
                placeholder='夕阳下海浪拍打沙滩的慢镜头，金色阳光洒在水面上...'
                rows={4}
                style={{ borderRadius: 10 }}
                maxLength={2000}
                showClear
              />
            </div>

            {/* Negative Prompt */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
                {t('反向描述')}
              </label>
              <Input
                value={negativePrompt}
                onChange={setNegativePrompt}
                placeholder='模糊, 静态, 低质量...'
                style={{ borderRadius: 10 }}
              />
            </div>

            {/* Model */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('选择模型')}</label>
              <Select value={model} onChange={setModel} optionList={videoModels} style={{ width: '100%', borderRadius: 10 }} />
            </div>

            {/* Reference Image */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
                {t('参考图片')} <span style={{ fontWeight: 400, fontSize: 12, color: '#94a3b8' }}>({t('可选')})</span>
              </label>
              <Input
                value={referenceUrl}
                onChange={setReferenceUrl}
                placeholder={t('粘贴参考图片链接（图生视频）')}
                style={{ borderRadius: 10 }}
              />
            </div>

            {/* Duration */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('视频时长')}</label>
              <RadioGroup type='button' value={duration} onChange={v => setDuration(v)} style={{ width: '100%' }}>
                {durations.map(d => (
                  <Radio key={d.value} value={d.value} style={{ flex: 1, textAlign: 'center' }}>{d.label}</Radio>
                ))}
              </RadioGroup>
            </div>

            {/* Resolution */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('分辨率')}</label>
              <Select value={resolution} onChange={setResolution} optionList={resolutions} style={{ width: '100%', borderRadius: 10 }} />
            </div>

            {/* FPS */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('帧率')}</label>
              <RadioGroup type='button' value={fps} onChange={v => setFps(v)} style={{ width: '100%' }}>
                {fpsOptions.map(f => (
                  <Radio key={f.value} value={f.value} style={{ flex: 1, textAlign: 'center' }}>{f.label}</Radio>
                ))}
              </RadioGroup>
            </div>

            {/* Motion Mode */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('运动模式')}</label>
              <RadioGroup type='button' value={motionMode} onChange={v => setMotionMode(v)} style={{ width: '100%' }}>
                {motionModes.map(m => (
                  <Radio key={m.value} value={m.value} style={{ flex: 1, textAlign: 'center' }}>{m.label}</Radio>
                ))}
              </RadioGroup>
            </div>

            {/* Submit */}
            <Button
              theme='solid'
              size='large'
              loading={loading}
              onClick={handleSubmit}
              style={{
                background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
                border: 'none',
                borderRadius: 10,
                fontWeight: 700,
                height: 48,
                fontSize: 16,
              }}
              block
            >
              {loading ? t('生成中...') : t('开始生成')}
            </Button>
          </div>
        </Card>
      </div>

      {/* Right: Results */}
      <div style={{ overflowY: 'auto' }}>
        <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(139,92,246,0.2)', minHeight: 400 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontWeight: 700, color: '#334155' }}>{t('生成结果')}</h4>
            {results.length > 0 && (
              <span style={{ fontSize: 13, color: '#94a3b8' }}>{t('共')} {results.length} {t('个视频')}</span>
            )}
          </div>
          {results.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '80px 20px',
              color: '#94a3b8',
              border: '2px dashed #e2e8f0',
              borderRadius: 16,
            }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🎬</div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{t('视频将在此显示')}</div>
              <div style={{ fontSize: 13, marginTop: 8 }}>{t('输入描述后点击生成，AI 将为您创作视频')}</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {results.map((url, i) => (
                <div key={i} style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0',
                  position: 'relative',
                }}>
                  {url.endsWith('.mp4') || url.endsWith('.webm') ? (
                    <video src={url} controls style={{ width: '100%', display: 'block', borderRadius: 12 }} />
                  ) : (
                    <img src={url} alt={`result-${i}`} style={{ width: '100%', display: 'block', borderRadius: 12 }} />
                  )}
                  <Button
                    size='small'
                    theme='borderless'
                    icon={<IconDownload size={14} />}
                    style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.5)', color: '#fff', borderRadius: 8 }}
                    onClick={() => window.open(url, '_blank')}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Task History */}
        {tasks.length > 0 && (
          <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(139,92,246,0.2)', marginTop: 16 }}>
            <h4 style={{ margin: '0 0 12px 0', fontWeight: 700, color: '#334155' }}>{t('任务历史')}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tasks.map(task => (
                <div key={task.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 14px', borderRadius: 10, background: '#f8fafc',
                }}>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ fontSize: 13, color: '#334155', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {task.prompt}
                    </div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                      {task.model_name} · {task.created_at?.slice(11, 19) || ''}
                    </div>
                  </div>
                  <Tag size='small' style={{
                    background: task.status === 'completed' ? '#dcfce7' : task.status === 'failed' ? '#fee2e2' : '#fef3c7',
                    color: task.status === 'completed' ? '#16a34a' : task.status === 'failed' ? '#dc2626' : '#d97706',
                    borderRadius: 6,
                  }}>
                    {statusLabel(task.status)}
                  </Tag>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default TextToVideoPanel;
