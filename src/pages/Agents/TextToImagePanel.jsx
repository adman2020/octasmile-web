/*
Copyright (C) 2026 Freetoken
*/
import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, TextArea, Select, Card, Tag, Switch, Slider, RadioGroup, Radio } from '@douyinfe/semi-ui';
import { IconRefresh, IconDownload, IconCopy, IconStar } from '@douyinfe/semi-icons';
import { API, showError, showSuccess } from '../../helpers';

const stylePresets = [
  { key: 'realistic', label: '写实照片', icon: '📷' },
  { key: 'anime', label: '动漫插画', icon: '🎨' },
  { key: 'oil-painting', label: '油画风格', icon: '🖼️' },
  { key: '3d-render', label: '3D 渲染', icon: '💎' },
  { key: 'watercolor', label: '水彩画', icon: '🖌️' },
  { key: 'pixel-art', label: '像素风格', icon: '👾' },
  { key: 'cyberpunk', label: '赛博朋克', icon: '🌆' },
  { key: 'minimalist', label: '极简风格', icon: '◻️' },
];

const models = [
  { value: 'z-image', label: 'z-image' },
  { value: 'qwen-image', label: 'qwen-image' },
  { value: 'wan2.6', label: 'wan2.6' },
  { value: 'wan2.7', label: 'wan2.7' },
  { value: 'qwen-image-edit', label: 'qwen-image-edit' },
  { value: 'qwen-image-edit-max', label: 'qwen-image-edit-max' },
  { value: 'qwen-image-edit-max-2026-01-16', label: 'qwen-image-edit-max-2026-01-16' },
  { value: 'qwen-image-edit-plus', label: 'qwen-image-edit-plus' },
  { value: 'qwen-image-edit-plus-2025-12-15', label: 'qwen-image-edit-plus-2025-12-15' },
  { value: 'qwen-image-edit-plus-2025-10-30', label: 'qwen-image-edit-plus-2025-10-30' },
];

const aspectRatios = [
  { value: '1:1', label: '1:1', desc: '正方形' },
  { value: '16:9', label: '16:9', desc: '宽屏' },
  { value: '9:16', label: '9:16', desc: '手机竖屏' },
  { value: '4:3', label: '4:3', desc: '标准横版' },
  { value: '3:4', label: '3:4', desc: '标准竖版' },
  { value: '3:2', label: '3:2', desc: '照片横版' },
  { value: '2:3', label: '2:3', desc: '照片竖版' },
];

const TextToImagePanel = ({ category }) => {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [model, setModel] = useState('wan2.6');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [stylePreset, setStylePreset] = useState('');
  const [batchCount, setBatchCount] = useState(1);
  const [quality, setQuality] = useState('standard');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [tasks, setTasks] = useState([]);

  const handleSubmit = useCallback(async () => {
    if (!prompt.trim()) {
      showError(t('请输入图片描述'));
      return;
    }
    setLoading(true);
    try {
      let enhancedPrompt = prompt.trim();
      if (stylePreset) {
        const preset = stylePresets.find(s => s.key === stylePreset);
        if (preset) enhancedPrompt += `, ${preset.label} style`;
      }
      if (quality === 'hd') {
        enhancedPrompt += ', high quality, detailed, 8k';
      }

      const res = await API.post('/api/agent/' + category, {
        prompt: enhancedPrompt,
        model_name: model,
        params: JSON.stringify({
          size: aspectRatio,
          negative_prompt: negativePrompt,
          style: stylePreset,
          quality,
          batch_count: batchCount,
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
  }, [prompt, negativePrompt, model, aspectRatio, stylePreset, quality, batchCount, category, t]);

  const pollTask = async (taskId) => {
    let attempts = 0;
    const maxAttempts = 120;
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
    }, 3000);
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(prompt);
    showSuccess(t('已复制'));
  };

  const statusLabel = (status) => {
    const map = { pending: t('排队中'), processing: t('生成中'), completed: t('已完成'), failed: t('失败') };
    return map[status] || status;
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 24, height: 'calc(100vh - 160px)' }}>
      {/* Left: Controls */}
      <div style={{ overflowY: 'auto', paddingRight: 4 }}>
        <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(14,165,233,0.2)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Prompt */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('图片描述')}</label>
                <Button size='small' theme='borderless' icon={<IconCopy size={14} />} onClick={handleCopyPrompt} />
              </div>
              <TextArea
                value={prompt}
                onChange={setPrompt}
                placeholder={t('一只戴着墨镜的猫在沙滩上喝椰汁，夕阳西下，温暖色调...')}
                rows={4}
                style={{ borderRadius: 10 }}
                maxLength={4000}
                showClear
              />
            </div>

            {/* Negative Prompt */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
                {t('反向描述')} <span style={{ fontWeight: 400, fontSize: 12, color: '#94a3b8' }}>({t('不想出现的内容')})</span>
              </label>
              <TextArea
                value={negativePrompt}
                onChange={setNegativePrompt}
                placeholder={t('模糊, 变形, 低质量, 水印...')}
                rows={2}
                style={{ borderRadius: 10 }}
                maxLength={1000}
                showClear
              />
            </div>

            {/* Style Presets */}
            <div>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('风格预设')}</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {stylePresets.map(s => (
                  <div
                    key={s.key}
                    onClick={() => setStylePreset(stylePreset === s.key ? '' : s.key)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 13,
                      border: stylePreset === s.key ? '2px solid #0ea5e9' : '1px solid #e2e8f0',
                      background: stylePreset === s.key ? '#0ea5e910' : '#fff',
                      color: stylePreset === s.key ? '#0ea5e9' : '#475569',
                      fontWeight: stylePreset === s.key ? 700 : 500,
                      transition: 'all 0.15s',
                    }}
                  >
                    {s.icon} {t(s.label)}
                  </div>
                ))}
              </div>
            </div>

            {/* Model */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('选择模型')}</label>
              <Select value={model} onChange={setModel} optionList={models} style={{ width: '100%', borderRadius: 10 }} />
            </div>

            {/* Aspect Ratio */}
            <div>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('画面比例')}</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                {aspectRatios.map(r => (
                  <div
                    key={r.value}
                    onClick={() => setAspectRatio(r.value)}
                    style={{
                      textAlign: 'center',
                      padding: '8px 4px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      border: aspectRatio === r.value ? '2px solid #0ea5e9' : '1px solid #e2e8f0',
                      background: aspectRatio === r.value ? '#0ea5e910' : '#fff',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13, color: aspectRatio === r.value ? '#0ea5e9' : '#334155' }}>{r.label}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{t(r.desc)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quality */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('画质')}</label>
              <RadioGroup type='button' value={quality} onChange={v => setQuality(v)} style={{ width: '100%' }}>
                <Radio value='standard' style={{ flex: 1, textAlign: 'center', borderRadius: '10px 0 0 10px' }}>{t('标准')}</Radio>
                <Radio value='hd' style={{ flex: 1, textAlign: 'center', borderRadius: '0 10px 10px 0' }}>{t('高清')}</Radio>
              </RadioGroup>
            </div>

            {/* Batch Count */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
                {t('生成数量')}: {batchCount}
              </label>
              <Slider min={1} max={4} step={1} value={batchCount} onChange={v => setBatchCount(v)} />
            </div>

            {/* Submit */}
            <Button
              theme='solid'
              size='large'
              loading={loading}
              onClick={handleSubmit}
              style={{
                background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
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
        <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(14,165,233,0.2)', minHeight: 400 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontWeight: 700, color: '#334155' }}>{t('生成结果')}</h4>
            {results.length > 0 && (
              <span style={{ fontSize: 13, color: '#94a3b8' }}>{t('共')} {results.length} {t('张')}</span>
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
              <div style={{ fontSize: 48, marginBottom: 16 }}>🖼️</div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{t('图片将在此显示')}</div>
              <div style={{ fontSize: 13, marginTop: 8 }}>{t('输入描述后点击生成，AI 将为您创作图片')}</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
              {results.map((url, i) => (
                <div
                  key={i}
                  style={{
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: '1px solid #e2e8f0',
                    position: 'relative',
                    group: true,
                    cursor: 'pointer',
                  }}
                  onClick={() => window.open(url, '_blank')}
                >
                  <img src={url} alt={`result-${i}`} style={{ width: '100%', display: 'block', aspectRatio: 'auto' }} />
                  <div style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0,
                    background: 'linear-gradient(transparent, rgba(0,0,0,0.6))',
                    padding: '8px 12px',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 8,
                  }}>
                    <Button size='small' theme='borderless' icon={<IconDownload size={14} />}
                      style={{ color: '#fff' }}
                      onClick={(e) => { e.stopPropagation(); window.open(url, '_blank'); }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Task History */}
        {tasks.length > 0 && (
          <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(14,165,233,0.2)', marginTop: 16 }}>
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

export default TextToImagePanel;
