/*
Copyright (C) 2026 Freetoken
*/
import React, { useState, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, TextArea, Select, Card, Tag, Slider, RadioGroup, Radio, Upload } from '@douyinfe/semi-ui';
import { IconDownload, IconUpload, IconUndo } from '@douyinfe/semi-icons';
import { API, showError, showSuccess } from '../../helpers';

const editModels = [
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

const editModes = [
  { value: 'instruct', label: '指令编辑', desc: '用文字描述修改内容' },
  { value: 'inpaint', label: '局部重绘', desc: '遮罩区域重新生成' },
  { value: 'outpaint', label: '外延扩展', desc: '扩展图片边界' },
  { value: 'style-transfer', label: '风格转换', desc: '改变图片艺术风格' },
];

const ImageEditPanel = ({ category }) => {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('wan2.6');
  const [editMode, setEditMode] = useState('instruct');
  const [inputUrl, setInputUrl] = useState('');
  const [maskUrl, setMaskUrl] = useState('');
  const [strength, setStrength] = useState(0.7);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [tasks, setTasks] = useState([]);

  const handleSubmit = useCallback(async () => {
    if (!prompt.trim()) {
      showError(t('请输入编辑指令'));
      return;
    }
    if (!inputUrl.trim() && editMode !== 'style-transfer') {
      showError(t('请输入原始图片链接'));
      return;
    }
    setLoading(true);
    try {
      const res = await API.post('/api/agent/' + category, {
        prompt: prompt.trim(),
        model_name: model,
        input_url: inputUrl,
        params: JSON.stringify({
          edit_mode: editMode,
          mask_url: maskUrl,
          strength,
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
  }, [prompt, model, editMode, inputUrl, maskUrl, strength, category, t]);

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

  const statusLabel = (status) => {
    const map = { pending: t('排队中'), processing: t('处理中'), completed: t('已完成'), failed: t('失败') };
    return map[status] || status;
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 24, height: 'calc(100vh - 160px)' }}>
      {/* Left: Controls */}
      <div style={{ overflowY: 'auto', paddingRight: 4 }}>
        <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(249,115,22,0.2)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Edit Mode */}
            <div>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('编辑模式')}</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {editModes.map(m => (
                  <div
                    key={m.value}
                    onClick={() => setEditMode(m.value)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      border: editMode === m.value ? '2px solid #f97316' : '1px solid #e2e8f0',
                      background: editMode === m.value ? '#f9731610' : '#fff',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13, color: editMode === m.value ? '#f97316' : '#334155' }}>
                      {m.label}
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{m.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Source Image */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
                {t('原始图片')} <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <Input
                value={inputUrl}
                onChange={setInputUrl}
                placeholder={t('粘贴原始图片链接...')}
                style={{ borderRadius: 10 }}
              />
              {inputUrl && (
                <div style={{ marginTop: 8, borderRadius: 10, overflow: 'hidden', border: '1px solid #e2e8f0', maxHeight: 180 }}>
                  <img src={inputUrl} alt='source' style={{ width: '100%', display: 'block', objectFit: 'contain', maxHeight: 180 }} />
                </div>
              )}
            </div>

            {/* Mask Image (for inpaint mode) */}
            {editMode === 'inpaint' && (
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
                  {t('遮罩图片')} <span style={{ fontWeight: 400, fontSize: 12, color: '#94a3b8' }}>({t('白色区域为重绘区域')})</span>
                </label>
                <Input
                  value={maskUrl}
                  onChange={setMaskUrl}
                  placeholder={t('粘贴遮罩图片链接...')}
                  style={{ borderRadius: 10 }}
                />
              </div>
            )}

            {/* Edit Instruction */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('编辑指令')}</label>
              <TextArea
                value={prompt}
                onChange={setPrompt}
                placeholder={editMode === 'instruct'
                  ? '将背景替换为星空，增加暖色调...'
                  : editMode === 'inpaint'
                  ? '在白色区域生成一片森林...'
                  : editMode === 'outpaint'
                  ? '向四周扩展，延续画面风格...'
                  : '转换为梵高印象派风格...'
                }
                rows={3}
                style={{ borderRadius: 10 }}
                maxLength={2000}
                showClear
              />
            </div>

            {/* Model */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>{t('选择模型')}</label>
              <Select value={model} onChange={setModel} optionList={editModels} style={{ width: '100%', borderRadius: 10 }} />
            </div>

            {/* Edit Strength */}
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
                {t('编辑强度')}: {strength.toFixed(1)}
              </label>
              <Slider
                min={0.1}
                max={1.0}
                step={0.1}
                value={strength}
                onChange={v => setStrength(v)}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                <span>{t('微调')}</span>
                <span>{t('大幅修改')}</span>
              </div>
            </div>

            {/* Submit */}
            <Button
              theme='solid'
              size='large'
              loading={loading}
              onClick={handleSubmit}
              style={{
                background: 'linear-gradient(135deg, #f97316, #ea580c)',
                border: 'none',
                borderRadius: 10,
                fontWeight: 700,
                height: 48,
                fontSize: 16,
              }}
              block
            >
              {loading ? t('处理中...') : t('开始编辑')}
            </Button>
          </div>
        </Card>
      </div>

      {/* Right: Results */}
      <div style={{ overflowY: 'auto' }}>
        <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(249,115,22,0.2)', minHeight: 400 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontWeight: 700, color: '#334155' }}>{t('编辑结果')}</h4>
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
              <div style={{ fontSize: 48, marginBottom: 16 }}>✏️</div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{t('编辑结果将在此显示')}</div>
              <div style={{ fontSize: 13, marginTop: 8 }}>{t('上传图片并输入编辑指令，AI 将为您智能修改')}</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
              {results.map((url, i) => (
                <div key={i} style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0',
                  position: 'relative',
                }}>
                  <img src={url} alt={`result-${i}`} style={{ width: '100%', display: 'block' }} />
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
                      onClick={() => window.open(url, '_blank')} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Task History */}
        {tasks.length > 0 && (
          <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(249,115,22,0.2)', marginTop: 16 }}>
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

export default ImageEditPanel;
