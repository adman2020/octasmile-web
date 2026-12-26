/*
Copyright (C) 2026 Freetoken
AI Video Assistant - based on user's API key and URL
*/
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, TextArea, Select, Slider, Card, Spin, Tag } from '@douyinfe/semi-ui';
import { IconPlay, IconRefresh } from '@douyinfe/semi-icons';
import { API, showError, showSuccess } from '../../helpers';

const AIVideoAssistant = () => {
  const { t } = useTranslation();
  const [tokens, setTokens] = useState([]);
  const [selectedToken, setSelectedToken] = useState(null);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState(5);
  const [loading, setLoading] = useState(false);
  const [taskStatus, setTaskStatus] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [taskId, setTaskId] = useState(null);
  const pollRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [tokenKeys, setTokenKeys] = useState({});

  // Fetch user's tokens
  useEffect(() => {
    const fetchTokens = async () => {
      try {
        const res = await API.get('/api/token/?p=1&size=100');
        const { success, data } = res.data;
        if (success && data) {
          const items = Array.isArray(data) ? data : (data.items || []);
          setTokens(items);
          if (items.length > 0) {
            // Fetch full keys for all tokens
            const ids = items.map(t => t.id);
            try {
              const keyRes = await API.post('/api/token/batch/keys', { ids });
              if (keyRes.data.success && keyRes.data.data && keyRes.data.data.keys) {
                setTokenKeys(keyRes.data.data.keys);
              }
            } catch (e) {
              console.warn('Failed to fetch token keys:', e);
            }
            setSelectedToken(items[0]);
            loadModelsFromToken(items[0]);
          }
        }
      } catch (e) {
        console.error('Failed to fetch tokens:', e);
      }
    };
    fetchTokens();
  }, []);

  // Extract models from token's model_limits
  const loadModelsFromToken = (token) => {
    if (token && token.model_limits && token.model_limits.length > 0) {
      const modelList = token.model_limits.split(',').map(m => m.trim()).filter(Boolean);
      setModels(modelList);
      if (modelList.length > 0) setSelectedModel(modelList[0]);
    } else {
      loadAllModels();
    }
  };

  // Load all models if token has no restrictions
  const loadAllModels = async () => {
    try {
      const res = await API.get('/api/models');
      const { success, data } = res.data;
      if (success && data) {
        const allModels = [];
        Object.values(data).forEach(arr => {
          if (Array.isArray(arr)) allModels.push(...arr);
        });
        setModels([...new Set(allModels)]);
        if (allModels.length > 0) setSelectedModel(allModels[0]);
      }
    } catch (e) {
      console.error('Failed to load models:', e);
    }
  };

  // Get the full (unmasked) key for a token
  const getFullKey = (token) => {
    if (!token) return '';
    // tokenKeys keys may be string IDs or number IDs
    return tokenKeys[token.id] || tokenKeys[String(token.id)] || token.key;
  };

  // Handle token selection change
  const handleTokenChange = (tokenKey) => {
    const token = tokens.find(t => t.key === tokenKey);
    if (token) {
      setSelectedToken(token);
      loadModelsFromToken(token);
    }
  };

  // Submit video generation task
  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      showError(t('请输入视频描述'));
      return;
    }
    if (!selectedToken) {
      showError(t('请选择密钥'));
      return;
    }
    if (!selectedModel) {
      showError(t('请选择模型'));
      return;
    }

    setLoading(true);
    setTaskStatus('submitting');
    setVideoUrl(null);
    setProgress(0);

    try {
      const baseUrl = window.location.origin;
      const res = await fetch(baseUrl + '/v1/video/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + getFullKey(selectedToken),
        },
        body: JSON.stringify({
          model: selectedModel,
          prompt: prompt.trim(),
          ratio: '16:9',
          duration: duration,
        }),
      });

      const data = await res.json();

      if (data.task_id || data.id) {
        const tid = data.task_id || data.id;
        setTaskId(tid);
        setTaskStatus('processing');
        showSuccess(t('任务已创建，正在生成中...'));
        startPolling(tid);
      } else {
        showError(data.error?.message || data.message || t('任务创建失败'));
        setTaskStatus(null);
      }
    } catch (err) {
      showError(t('请求失败') + ': ' + (err.message || ''));
      setTaskStatus(null);
    } finally {
      setLoading(false);
    }
  }, [prompt, selectedToken, selectedModel, duration, t]);

  // Poll task status
  const startPolling = (tid) => {
    if (pollRef.current) clearInterval(pollRef.current);

    pollRef.current = setInterval(async () => {
      try {
        const baseUrl = window.location.origin;
        const res = await fetch(baseUrl + '/v1/video/generations/' + tid, {
          headers: { 'Authorization': 'Bearer ' + getFullKey(selectedToken) },
        });
        const data = await res.json();
        const taskData = data.data || data;

        if (taskData.progress) {
          setProgress(taskData.progress);
        }

        if (taskData.status === 'SUCCESS' || taskData.status === 'completed') {
          clearInterval(pollRef.current);
          setTaskStatus('completed');
          setProgress(100);
          if (taskData.result_url || taskData.video_url) {
            setVideoUrl(taskData.result_url || taskData.video_url);
          } else if (taskData.data && taskData.data.video_url) {
            setVideoUrl(taskData.data.video_url);
          }
          showSuccess(t('视频生成完成！'));
        } else if (taskData.status === 'FAILED' || taskData.status === 'failed') {
          clearInterval(pollRef.current);
          setTaskStatus('failed');
          showError(taskData.fail_reason || t('视频生成失败'));
        }
      } catch (e) {
        console.error('Poll error:', e);
      }
    }, 3000);
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const tokenOptions = tokens.map(tk => ({
    value: tk.key,
    label: (tk.name && !tk.name.startsWith('agent-auto-')) ? tk.name : ('密钥 ' + (tk.key ? tk.key.slice(0, 16) : '未知')),
  }));

  const modelOptions = models.map(m => ({ value: m, label: m }));

  return (
    <div style={{ padding: '24px', maxWidth: 900, margin: '60px auto 0' }}>
      <Card style={{ borderRadius: 16, border: '1px solid rgba(139,92,246,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', borderRadius: 12, padding: 10 }}>
            <IconPlay size={24} style={{ color: '#fff' }} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a' }}>AI 视频助手</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>基于您的 API Key 生成 AI 视频</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* API Key Selector */}
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              API Key
            </label>
            <Select
              value={selectedToken?.key}
              onChange={handleTokenChange}
              optionList={tokenOptions}
              placeholder="选择您的密钥"
              style={{ width: '100%', borderRadius: 10 }}
              emptyContent="暂无密钥，请先在「令牌」页面创建"
            />
          </div>

          {/* Model Selector */}
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              选择模型
            </label>
            <Select
              value={selectedModel}
              onChange={(v) => setSelectedModel(v)}
              optionList={modelOptions}
              placeholder="选择视频生成模型"
              style={{ width: '100%', borderRadius: 10 }}
              emptyContent="无可用的模型"
            />
          </div>

          {/* Prompt Input */}
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              视频描述
            </label>
            <TextArea
              value={prompt}
              onChange={setPrompt}
              placeholder="描述您想生成的视频内容，例如：中国足球小将1:0绝杀西班牙，夺得世界杯冠军，足球小将疯狂庆祝..."
              rows={5}
              style={{ borderRadius: 10 }}
              showClear
            />
          </div>

          {/* Duration Slider */}
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              视频时长: <span style={{ color: '#8b5cf6', fontWeight: 700 }}>{duration} 秒</span>
            </label>
            <Slider
              min={1}
              max={15}
              value={duration}
              onChange={setDuration}
              marks={{ 1: '1s', 5: '5s', 10: '10s', 15: '15s' }}
              style={{ padding: '0 8px' }}
            />
          </div>

          {/* Generate Button */}
          <Button
            theme="solid"
            size="large"
            loading={loading}
            disabled={!selectedToken || !selectedModel || !prompt.trim()}
            onClick={handleGenerate}
            icon={<IconPlay size={18} />}
            style={{
              background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
              border: 'none',
              borderRadius: 12,
              fontWeight: 700,
              height: 52,
              fontSize: 16,
            }}
            block
          >
            {loading ? t('生成中...') : t('开始生成视频')}
          </Button>
        </div>
      </Card>

      {/* Result Area */}
      {(taskStatus || videoUrl) && (
        <Card style={{ marginTop: 20, borderRadius: 16, border: '1px solid rgba(139,92,246,0.2)' }}>
          <h4 style={{ margin: '0 0 16px 0', fontWeight: 700, color: '#334155' }}>
            {t('生成结果')}
            {taskId && <Tag size="small" style={{ marginLeft: 8 }}>{taskId.substring(0, 20)}...</Tag>}
          </h4>

          {taskStatus === 'processing' && (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <Spin size="large" />
              <div style={{ marginTop: 16, color: '#64748b', fontSize: 14 }}>
                {t('AI 正在生成视频...')} {progress > 0 && <span style={{ color: '#8b5cf6', fontWeight: 600 }}>{progress}%</span>}
              </div>
              {progress > 0 && (
                <div style={{ marginTop: 12, background: '#f1f5f9', borderRadius: 8, height: 8, overflow: 'hidden' }}>
                  <div style={{
                    width: progress + '%',
                    height: '100%',
                    background: 'linear-gradient(90deg, #8b5cf6, #7c3aed)',
                    borderRadius: 8,
                    transition: 'width 0.3s ease',
                  }} />
                </div>
              )}
            </div>
          )}

          {taskStatus === 'completed' && videoUrl && (
            <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              <video
                src={videoUrl}
                controls
                autoPlay
                style={{ width: '100%', display: 'block', borderRadius: 12, maxHeight: 500 }}
              />
              <div style={{ padding: '12px 16px', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Tag color="green" size="large">{t('生成完成')}</Tag>
                <Button size="small" onClick={() => window.open(videoUrl, '_blank')}>
                  {t('下载视频')}
                </Button>
              </div>
            </div>
          )}

          {taskStatus === 'completed' && !videoUrl && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
              <p>{t('任务已完成，但未获取到视频链接')}</p>
              <p style={{ fontSize: 12 }}>Task ID: {taskId}</p>
            </div>
          )}

          {taskStatus === 'failed' && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#ef4444' }}>
              <p style={{ fontWeight: 600 }}>{t('视频生成失败')}</p>
              <Button icon={<IconRefresh size={14} />} onClick={handleGenerate} style={{ marginTop: 8 }}>
                {t('重试')}
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default AIVideoAssistant;
