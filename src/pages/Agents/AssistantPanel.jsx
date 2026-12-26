/*
Copyright (C) 2026 Freetoken
*/
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Input, Select, Card, Tag, TextArea } from '@douyinfe/semi-ui';
import { IconSend, IconDelete, IconCopy, IconRefresh } from '@douyinfe/semi-icons';
import { API, showError, showSuccess } from '../../helpers';

const assistantModels = [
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

const knowledgeModels = [
  { value: 'dify', label: 'Dify' },
  { value: 'fastgpt', label: 'FastGPT' },
  { value: 'ragflow', label: 'RAGFlow' },
];

const systemPresets = [
  { key: 'default', label: '通用助手' },
  { key: 'coder', label: '编程专家' },
  { key: 'writer', label: '文案写手' },
  { key: 'translator', label: '翻译专家' },
  { key: 'analyst', label: '数据分析师' },
];

const systemPromptMap = {
  default: '你是一个智能助手，请用专业、友好的方式回答用户的问题。',
  coder: '你是一个资深编程专家，擅长多种编程语言和技术架构。请提供高质量、可运行的代码，并附上清晰的解释。',
  writer: '你是一个专业文案写手，擅长各类文体的创作。请根据用户需求创作有吸引力、有感染力的内容。',
  translator: '你是一个专业翻译，精通多种语言之间的互译。请提供准确、流畅、地道的翻译，并保留原文的风格和语义。',
  analyst: '你是一个数据分析专家，擅长数据解读、趋势分析和可视化建议。请用清晰的方式呈现分析结果。',
};

const AssistantPanel = ({ category }) => {
  const { t } = useTranslation();
  const [model, setModel] = useState(category === 'knowledge' ? 'dify' : 'deepseek-v3');
  const [systemPreset, setSystemPreset] = useState('default');
  const [systemPrompt, setSystemPrompt] = useState(systemPromptMap.default);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState('');
  const chatEndRef = useRef(null);
  const eventSourceRef = useRef(null);

  const modelOptions = category === 'knowledge' ? knowledgeModels : assistantModels;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamContent]);

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const handleSystemPresetChange = (key) => {
    setSystemPreset(key);
    setSystemPrompt(systemPromptMap[key] || '');
  };

  const handleSend = useCallback(async () => {
    if (!input.trim() || streaming) return;

    const userMsg = { role: 'user', content: input.trim(), timestamp: new Date().toISOString() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setStreaming(true);
    setStreamContent('');

    try {
      // Build OpenAI-compatible messages
      const apiMessages = [];
      if (systemPrompt) {
        apiMessages.push({ role: 'system', content: systemPrompt });
      }
      newMessages.forEach(m => {
        apiMessages.push({ role: m.role, content: m.content });
      });

      // Use SSE streaming via fetch
      const tokenMisUser = localStorage.getItem('user');
      let userId = '';
      try {
        if (tokenMisUser) {
          const parsed = JSON.parse(tokenMisUser);
          userId = String(parsed.id || '');
        }
      } catch (e) { /* ignore */ }

      const response = await fetch('/pg/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'TokenMis-User': userId,
        },
        body: JSON.stringify({
          model: model,
          messages: apiMessages,
          stream: true,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMsg = `HTTP ${response.status}`;
        try {
          const errorJson = JSON.parse(errorText);
          errorMsg = errorJson.error?.message || errorJson.message || errorMsg;
        } catch (e) {
          errorMsg = errorText.slice(0, 200) || errorMsg;
        }
        throw new Error(errorMsg);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6);
          if (data === '[DONE]') continue;

          try {
            const json = JSON.parse(data);
            const delta = json.choices?.[0]?.delta;
            if (delta?.content) {
              fullContent += delta.content;
              setStreamContent(fullContent);
            }
          } catch (e) { /* ignore parse errors */ }
        }
      }

      // Complete the message
      const assistantMsg = {
        role: 'assistant',
        content: fullContent,
        model: model,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, assistantMsg]);
      setStreamContent('');
    } catch (err) {
      showError(t('请求失败') + '：' + (err.message || ''));
      const errorMsg = {
        role: 'assistant',
        content: `⚠️ ${t('请求失败')}: ${err.message || t('未知错误')}`,
        isError: true,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMsg]);
      setStreamContent('');
    } finally {
      setStreaming(false);
    }
  }, [input, messages, model, systemPrompt, streaming, category, t]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setMessages([]);
    setStreamContent('');
  };

  const handleCopy = (content) => {
    navigator.clipboard.writeText(content);
    showSuccess(t('已复制到剪贴板'));
  };

  const isKnowledge = category === 'knowledge';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr', height: 'calc(100vh - 160px)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Top Bar */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '12px 20px', borderBottom: '1px solid #f1f5f9',
          background: '#fff', borderRadius: '16px 16px 0 0',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Select
              value={model}
              onChange={setModel}
              optionList={modelOptions}
              style={{ width: 200, borderRadius: 10 }}
              size='small'
            />
            {!isKnowledge && (
              <Select
                value={systemPreset}
                onChange={handleSystemPresetChange}
                optionList={systemPresets.map(s => ({ value: s.key, label: s.label }))}
                style={{ width: 140, borderRadius: 10 }}
                size='small'
              />
            )}
          </div>
          <Button theme='borderless' icon={<IconDelete size={16} />} onClick={handleClear} size='small'>
            {t('清空对话')}
          </Button>
        </div>

        {/* Chat Area */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 24px',
          background: '#f8fafc',
        }}>
          {messages.length === 0 && !streamContent && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94a3b8' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>{isKnowledge ? '📚' : '🤖'}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
                {isKnowledge ? t('知识库问答') : t('AI 助手')}
              </div>
              <div style={{ fontSize: 14, maxWidth: 400, margin: '0 auto', lineHeight: 1.6 }}>
                {isKnowledge
                  ? t('基于知识库的专业问答，输入您的问题获取精准回答')
                  : t('输入问题开始对话，支持多轮上下文对话')}
              </div>
              {!isKnowledge && (
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20, flexWrap: 'wrap' }}>
                  {systemPresets.slice(1).map(s => {
                    const isSelected = systemPreset === s.key;
                    return (
                      <div
                        key={s.key}
                        onClick={() => handleSystemPresetChange(s.key)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 20,
                          border: '1px solid ' + (isSelected ? '#3b82f6' : '#e2e8f0'),
                          cursor: 'pointer',
                          fontSize: 13,
                          color: isSelected ? '#fff' : '#475569',
                          background: isSelected ? '#3b82f6' : 'transparent',
                          transition: 'all 0.15s',
                        }}
                        onMouseEnter={e => { if (!isSelected) { e.target.style.borderColor = '#10b981'; e.target.style.color = '#10b981'; } }}
                        onMouseLeave={e => { if (!isSelected) { e.target.style.borderColor = '#e2e8f0'; e.target.style.color = '#475569'; } }}
                      >
                        {s.label}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: 16,
            }}>
              <div style={{
                maxWidth: '75%',
                padding: '12px 16px',
                borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, #10b981, #059669)'
                  : msg.isError ? '#fef2f2'
                  : '#fff',
                color: msg.role === 'user' ? '#fff' : '#1e293b',
                border: msg.role === 'user' ? 'none' : '1px solid #e2e8f0',
                fontSize: 14,
                lineHeight: 1.7,
                position: 'relative',
                wordBreak: 'break-word',
              }}>
                <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                {msg.role === 'assistant' && !msg.isError && (
                  <div style={{
                    display: 'flex', justifyContent: 'flex-end', gap: 4,
                    marginTop: 8, opacity: 0.6,
                  }}>
                    <Button size='small' theme='borderless' icon={<IconCopy size={12} />}
                      style={{ color: msg.role === 'user' ? 'rgba(255,255,255,0.7)' : '#94a3b8', padding: '2px 4px', minHeight: 'auto' }}
                      onClick={() => handleCopy(msg.content)} />
                  </div>
                )}
                {msg.model && (
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>{msg.model}</div>
                )}
              </div>
            </div>
          ))}

          {/* Streaming content */}
          {streamContent && (
            <div style={{
              display: 'flex', justifyContent: 'flex-start', marginBottom: 16,
            }}>
              <div style={{
                maxWidth: '75%',
                padding: '12px 16px',
                borderRadius: '16px 16px 16px 4px',
                background: '#fff',
                color: '#1e293b',
                border: '1px solid #e2e8f0',
                fontSize: 14,
                lineHeight: 1.7,
                wordBreak: 'break-word',
              }}>
                <div style={{ whiteSpace: 'pre-wrap' }}>{streamContent}</div>
                <span style={{
                  display: 'inline-block',
                  width: 6, height: 16,
                  background: '#10b981',
                  borderRadius: 3,
                  marginLeft: 2,
                  animation: 'blink 1s infinite',
                  verticalAlign: 'text-bottom',
                }} />
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Area */}
        <div style={{
          padding: '16px 20px',
          background: '#fff',
          borderTop: '1px solid #f1f5f9',
          borderRadius: '0 0 16px 16px',
        }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
            <TextArea
              value={input}
              onChange={setInput}
              onKeyDown={handleKeyDown}
              placeholder={isKnowledge ? t('输入问题，基于知识库为您解答...') : t('输入消息，Enter 发送，Shift+Enter 换行...')}
              rows={2}
              style={{ flex: 1, borderRadius: 12, resize: 'none' }}
              maxLength={8000}
              disabled={streaming}
            />
            <Button
              theme='solid'
              icon={<IconSend size={18} />}
              loading={streaming}
              onClick={handleSend}
              disabled={!input.trim() || streaming}
              style={{
                background: 'linear-gradient(135deg, #10b981, #059669)',
                border: 'none',
                borderRadius: 12,
                minWidth: 52,
                height: 52,
              }}
            />
          </div>
        </div>
      </div>

      <style>{`
        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default AssistantPanel;
